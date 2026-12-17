import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role === "admin") return new Response(superjson.stringify({ message: "L'administrateur n'a pas besoin de demander une suppression." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { candidateId?: string; reason?: string };
    if (!body.candidateId) return new Response(superjson.stringify({ message: "Dossier invalide." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const candidate = await db.selectFrom("candidates").select(["id", "siteId", "fullName", "archivedAt"]).where("id", "=", body.candidateId).executeTakeFirst();
    if (!candidate || candidate.archivedAt) return new Response(superjson.stringify({ message: "Dossier introuvable." }), { status: 404, headers: { "Content-Type": "application/json" } });
    const assignment = await db.selectFrom("userSites").select("id").where("userId", "=", String(user.id)).where("siteId", "=", String(candidate.siteId)).where("active", "=", true).executeTakeFirst();
    if (!assignment) return new Response(superjson.stringify({ message: "Accès refusé à ce dossier." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const pending = await db.selectFrom("deletionRequests").select("id").where("candidateId", "=", String(candidate.id)).where("status", "=", "pending").executeTakeFirst();
    if (pending) return new Response(superjson.stringify({ message: "Une demande est déjà en attente pour ce dossier." }), { status: 409, headers: { "Content-Type": "application/json" } });
    await db.transaction().execute(async trx => {
      const row = await trx.insertInto("deletionRequests").values({ candidateId: String(candidate.id), requestedBy: String(user.id), reason: body.reason?.trim().slice(0, 500) || null }).returningAll().executeTakeFirstOrThrow();
      await trx.insertInto("auditLogs").values({ actorId: String(user.id), siteId: String(candidate.siteId), action: "Demande de suppression", entityType: "candidate", entityId: String(candidate.id), beforeData: null, afterData: { requestId: row.id, reason: row.reason } }).execute();
    });
    return new Response(superjson.stringify({ message: "Demande transmise à l'administrateur." }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Deletion request failed", error);
    return new Response(superjson.stringify({ message: "Impossible d'envoyer la demande." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}