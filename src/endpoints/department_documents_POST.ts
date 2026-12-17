import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Seul l'administrateur peut modifier la liste des documents." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { department?: string; documentType?: string; quantity?: number; required?: boolean; conditionKey?: string | null; active?: boolean; action?: string };
    const department = body.department;
    const documentType = body.documentType?.trim();
    const quantity = Number(body.quantity ?? 1);
    if ((department !== "Gardiennage" && department !== "Nettoyage") || !documentType || documentType.length > 120 || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return new Response(superjson.stringify({ message: "Vérifiez le département, le nom et le nombre d'exemplaires (1 à 50)." }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
    const result = await db.transaction().execute(async trx => {
      const existing = await trx.selectFrom("departmentDocumentSettings").selectAll().where("department", "=", department).where("documentType", "=", documentType).executeTakeFirst();
      const values = { quantity, required: body.required !== false, conditionKey: body.conditionKey?.trim() || null, active: body.action !== "remove" && body.active !== false, updatedAt: new Date() };
      let row;
      if (existing) {
        row = await trx.updateTable("departmentDocumentSettings").set(values).where("id", "=", String(existing.id)).returningAll().executeTakeFirstOrThrow();
      } else {
        if (body.action === "remove") return null;
        row = await trx.insertInto("departmentDocumentSettings").values({ department, documentType, ...values }).returningAll().executeTakeFirstOrThrow();
      }
      await trx.insertInto("auditLogs").values({ actorId: String(user.id), siteId: null, action: body.action === "remove" ? "Désactivation d'un document requis" : existing ? "Modification d'un document requis" : "Ajout d'un document requis", entityType: "department_document_setting", entityId: String(row.id), beforeData: existing ? { department: existing.department, documentType: existing.documentType, quantity: existing.quantity, required: existing.required, conditionKey: existing.conditionKey, active: existing.active } : null, afterData: { department: row.department, documentType: row.documentType, quantity: row.quantity, required: row.required, conditionKey: row.conditionKey, active: row.active } }).execute();
      return row;
    });
    if (!result) return new Response(superjson.stringify({ message: "Document introuvable." }), { status: 404, headers: { "Content-Type": "application/json" } });
    return new Response(superjson.stringify({ document: result, message: result.active ? "Document enregistré." : "Document retiré de la liste active. Les anciens fichiers sont conservés." }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Department document settings failed", error);
    return new Response(superjson.stringify({ message: "Impossible d'enregistrer ce paramètre." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}