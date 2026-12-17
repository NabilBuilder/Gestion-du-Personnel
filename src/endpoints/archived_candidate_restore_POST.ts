import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Seul l'administrateur peut restaurer un dossier." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { candidateId?: string; requestId?: string };
    if (!body.candidateId || !body.requestId) return new Response(superjson.stringify({ message: "Dossier invalide." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const restored = await db.transaction().execute(async trx => {
      const candidate = await trx.selectFrom("candidates").select(["id", "siteId", "archivedAt"]).where("id", "=", body.candidateId!).executeTakeFirst();
      const deletion = await trx.selectFrom("deletionRequests").select(["id", "purgeAfter", "status"]).where("id", "=", body.requestId!).where("candidateId", "=", body.candidateId!).executeTakeFirst();
      if (!candidate || !candidate.archivedAt || !deletion || deletion.status !== "approved" || !deletion.purgeAfter || new Date(deletion.purgeAfter) <= new Date()) return null;
      await trx.updateTable("candidates").set({ archivedAt: null, updatedAt: new Date() }).where("id", "=", String(candidate.id)).execute();
      await trx.updateTable("deletionRequests").set({ status: "restored" }).where("id", "=", String(deletion.id)).execute();
      await trx.insertInto("auditLogs").values({ actorId: String(user.id), siteId: String(candidate.siteId), action: "Restauration du dossier", entityType: "candidate", entityId: String(candidate.id), beforeData: { archivedAt: candidate.archivedAt.toISOString() }, afterData: { archivedAt: null, requestId: String(deletion.id) } }).execute();
      return candidate.id;
    });
    if (!restored) return new Response(superjson.stringify({ message: "Délai de restauration dépassé ou dossier introuvable." }), { status: 404, headers: { "Content-Type": "application/json" } });
    return new Response(superjson.stringify({ message: "Dossier restauré dans l'archive active." }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Candidate restore failed", error);
    return new Response(superjson.stringify({ message: "Restauration impossible." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}