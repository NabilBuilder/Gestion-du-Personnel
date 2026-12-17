import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Accès réservé à l'administrateur." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const staff = await db.selectFrom("users").innerJoin("userSites", "userSites.userId", "users.id")
      .innerJoin("workSites", "workSites.id", "userSites.siteId").innerJoin("clients", "clients.id", "workSites.clientId")
      .select(["users.id", "users.displayName", "users.email", "users.isActive", "workSites.name as siteName", "clients.name as clientName"])
      .where("users.role", "=", "user").orderBy("users.displayName").execute();
    return new Response(superjson.stringify({ staff }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}