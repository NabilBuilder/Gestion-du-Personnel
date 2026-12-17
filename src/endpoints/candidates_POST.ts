import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const body = await request.json() as { fullName?: string; cin?: string; siteId?: number; department?: string; phone?: string; email?: string };
    const fullName = body.fullName?.trim();
    const cin = body.cin?.trim().toUpperCase();
    const siteId = Number(body.siteId);
    const department = body.department === "Nettoyage" ? "Nettoyage" : "Gardiennage";
    if (!fullName || fullName.length > 160 || !cin || cin.length > 32 || !Number.isSafeInteger(siteId) || siteId <= 0) {
      return new Response(superjson.stringify({ message: "Veuillez vérifier le nom, le CIN et le site." }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
    const site = await db.selectFrom("workSites").select(["id", "active", "department"]).where("id", "=", String(siteId)).executeTakeFirst();
    if (!site || !site.active) return new Response(superjson.stringify({ message: "Site introuvable ou désactivé." }), { status: 404, headers: { "Content-Type": "application/json" } });
    if (site.department !== department) return new Response(superjson.stringify({ message: "Le département du candidat doit correspondre au département du site." }), { status: 409, headers: { "Content-Type": "application/json" } });
    if (user.role !== "admin") {
      const assignment = await db.selectFrom("userSites").select("id").where("userId", "=", String(user.id)).where("siteId", "=", String(siteId)).where("active", "=", true).executeTakeFirst();
      if (!assignment) return new Response(superjson.stringify({ message: "Accès refusé à ce site." }), { status: 403, headers: { "Content-Type": "application/json" } });
    }
    const duplicate = await db.selectFrom("candidates").select(["id", "fullName", "siteId", "status"]).where("cin", "=", cin).executeTakeFirst();
    if (duplicate) return new Response(superjson.stringify({ message: "Un dossier existe déjà avec ce CIN.", duplicate }), { status: 409, headers: { "Content-Type": "application/json" } });
    const created = await db.transaction().execute(async trx => {
      const row = await trx.insertInto("candidates").values({
        fullName, cin, siteId: String(siteId), department, phone: body.phone?.trim() || null,
        email: body.email?.trim() || null, createdBy: String(user.id),
      }).returningAll().executeTakeFirstOrThrow();
      await trx.insertInto("auditLogs").values({
        actorId: String(user.id), siteId: String(siteId), action: "Création du dossier", entityType: "candidate",
        entityId: row.id, beforeData: null, afterData: { fullName, cin, department, status: row.status },
      }).execute();
      return row;
    });
    return new Response(superjson.stringify({ candidate: created }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Candidate creation failed", error);
    return new Response(superjson.stringify({ message: "Impossible de créer le dossier pour le moment." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}