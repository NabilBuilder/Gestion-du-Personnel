import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { hash } from "bcryptjs";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user: actor } = await getServerUserSession(request);
    if (actor.role !== "admin") return new Response(superjson.stringify({ message: "Accès réservé à l'administrateur." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { displayName?: string; email?: string; password?: string; siteId?: number };
    const displayName = body.displayName?.trim(); const email = body.email?.trim().toLowerCase(); const password = body.password || ""; const siteId = Number(body.siteId);
    if (!displayName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 128 || !Number.isSafeInteger(siteId) || siteId <= 0) {
      return new Response(superjson.stringify({ message: "Nom, email, mot de passe (10 caractères minimum) et site sont obligatoires." }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
    const site = await db.selectFrom("workSites").select("id").where("id", "=", String(siteId)).where("active", "=", true).executeTakeFirst();
    if (!site) return new Response(superjson.stringify({ message: "Site introuvable ou désactivé." }), { status: 404, headers: { "Content-Type": "application/json" } });
    const passwordHash = await hash(password, 12);
    const created = await db.transaction().execute(async trx => {
      const newUser = await trx.insertInto("users").values({ email, displayName, avatarUrl: null, role: "user" }).returning(["id", "email", "displayName", "role"]).executeTakeFirstOrThrow();
      await trx.insertInto("userPasswords").values({ userId: newUser.id, passwordHash }).execute();
      await trx.insertInto("userSites").values({ userId: String(newUser.id), siteId: String(siteId), active: true }).execute();
      await trx.insertInto("auditLogs").values({ actorId: String(actor.id), siteId: String(siteId), action: "Création du compte responsable", entityType: "user", entityId: String(newUser.id), beforeData: null, afterData: { email, displayName, siteId: String(siteId), role: "user" } }).execute();
      return newUser;
    });
    return new Response(superjson.stringify({ user: created }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Staff account creation failed", error);
    return new Response(superjson.stringify({ message: "Impossible de créer ce compte. Vérifiez que l'email n'est pas déjà utilisé." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}