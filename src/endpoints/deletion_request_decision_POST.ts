import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Seul l'administrateur peut traiter une demande." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { requestId?: string; decision?: string };
    if (!body.requestId || !["approved", "rejected"].includes(body.decision || "")) return new Response(superjson.stringify({ message: "Décision invalide." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const result = await db.transaction().execute(async trx => {
      const req = await trx.selectFrom("deletionRequests").selectAll().where("id", "=", body.requestId!).where("status", "=", "pending").executeTakeFirst();
      if (!req) return null;
      const now = new Date();
      const purgeAfter = body.decision === "approved" ? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) : null;
      await trx.updateTable("deletionRequests").set({ status: body.decision!, decidedAt: now, decidedBy: String(user.id), purgeAfter }).where("id", "=", String(req.id)).execute();
      const candidate = await trx.selectFrom("candidates").select(["id", "siteId", "fullName", "archivedAt"]).where("id", "=", String(req.candidateId)).executeTakeFirst();
      if (body.decision === "approved" && candidate && !candidate.archivedAt) {
        await trx.updateTable("candidates").set({ archivedAt: now, updatedAt: now }).where("id", "=", String(candidate.id)).execute();
      }
      await trx.insertInto("auditLogs").values({ actorId: String(user.id), siteId: candidate ? String(candidate.siteId) : null, action: body.decision === "approved" ? "Approbation de suppression (archivage 30 jours)" : "Refus de suppression", entityType: "candidate", entityId: String(req.candidateId), beforeData: { requestId: req.id, status: "pending" }, afterData: { requestId: req.id, status: body.decision, purgeAfter: purgeAfter?.toISOString() || null } }).execute();
      return { purgeAfter };
    });
    if (!result) return new Response(superjson.stringify({ message: "Demande introuvable ou déjà traitée." }), { status: 404, headers: { "Content-Type": "application/json" } });
    return new Response(superjson.stringify({ message: body.decision === "approved" ? "Dossier archivé pour 30 jours. Les fichiers Drive sont conservés." : "Demande refusée." , purgeAfter: result.purgeAfter }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Deletion decision failed", error);
    return new Response(superjson.stringify({ message: "Traitement impossible." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}