import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user: actor } = await getServerUserSession(request);
    if (actor.role !== "admin") return new Response(superjson.stringify({ message: "Accès réservé à l'administrateur." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { userId?: number };
    const userId = Number(body.userId);
    if (!Number.isSafeInteger(userId) || userId <= 0 || userId === actor.id) return new Response(superjson.stringify({ message: "Compte invalide." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const target = await db.selectFrom("users").select(["id", "role", "email", "displayName", "isActive"]).where("id", "=", userId).executeTakeFirst();
    if (!target || target.role === "admin") return new Response(superjson.stringify({ message: "Compte introuvable ou protégé." }), { status: 404, headers: { "Content-Type": "application/json" } });
    await db.transaction().execute(async trx => {
      await trx.updateTable("users").set({ isActive: false, updatedAt: new Date() }).where("id", "=", userId).execute();
      await trx.updateTable("userSites").set({ active: false }).where("userId", "=", String(userId)).execute();
      await trx.deleteFrom("sessions").where("userId", "=", userId).execute();
      await trx.insertInto("auditLogs").values({ actorId: String(actor.id), action: "Désactivation du compte responsable", entityType: "user", entityId: String(userId), beforeData: { isActive: target.isActive }, afterData: { isActive: false, email: target.email, displayName: target.displayName } }).execute();
    });
    return new Response(superjson.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Staff account deactivation failed", error);
    return new Response(superjson.stringify({ message: "Désactivation impossible." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}