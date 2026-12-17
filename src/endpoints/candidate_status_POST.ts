import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

const allowed = ["Nouveau", "Complet", "Incomplet", "Validé", "Refusé"] as const;

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Seul l'administrateur peut modifier le statut du dossier." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { candidateId?: string; status?: string };
    if (!body.candidateId || !allowed.includes(body.status as typeof allowed[number])) return new Response(superjson.stringify({ message: "Statut invalide." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const result = await db.transaction().execute(async trx => {
      const before = await trx.selectFrom("candidates").select(["id", "siteId", "status"]).where("id", "=", body.candidateId!).executeTakeFirst();
      if (!before) return null;
      const after = await trx.updateTable("candidates").set({ status: body.status!, updatedAt: new Date() }).where("id", "=", body.candidateId!).returningAll().executeTakeFirstOrThrow();
      await trx.insertInto("auditLogs").values({ actorId: String(user.id), siteId: String(before.siteId), action: "Modification du statut", entityType: "candidate", entityId: String(before.id), beforeData: { status: before.status }, afterData: { status: after.status } }).execute();
      return after;
    });
    if (!result) return new Response(superjson.stringify({ message: "Dossier introuvable." }), { status: 404, headers: { "Content-Type": "application/json" } });
    return new Response(superjson.stringify({ candidate: result }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Candidate status update failed", error);
    return new Response(superjson.stringify({ message: "Modification impossible." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}