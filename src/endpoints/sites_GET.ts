import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    let query = db.selectFrom("workSites").innerJoin("clients", "clients.id", "workSites.clientId")
      .select(["workSites.id", "workSites.name", "workSites.address", "workSites.city", "workSites.department", "workSites.active", "clients.name as clientName"])
      .where("workSites.active", "=", true);
    if (user.role !== "admin") {
      const assigned = await db.selectFrom("userSites").select("siteId").where("userId", "=", String(user.id)).where("active", "=", true).execute();
      const ids = assigned.map(x => x.siteId);
      if (!ids.length) return Response.json({ sites: [] });
      query = query.where("workSites.id", "in", ids);
    }
    const sites = await query.orderBy("clients.name").orderBy("workSites.name").execute();
    return new Response(superjson.stringify({ sites }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}