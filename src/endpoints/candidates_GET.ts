import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    let query = db.selectFrom("candidates")
      .innerJoin("workSites", "workSites.id", "candidates.siteId")
      .innerJoin("clients", "clients.id", "workSites.clientId")
      .select([
        "candidates.id", "candidates.fullName", "candidates.cin", "candidates.phone",
        "candidates.email", "candidates.department", "candidates.siteId", "candidates.status",
        "candidates.createdAt", "candidates.employmentStart", "workSites.name as siteName",
        "clients.name as clientName"
      ])
      .where("candidates.archivedAt", "is", null);
    if (user.role !== "admin") {
      const siteRows = await db.selectFrom("userSites").select("siteId")
        .where("userId", "=", String(user.id)).where("active", "=", true).execute();
      const ids = siteRows.map(x => x.siteId);
      if (!ids.length) return Response.json({ candidates: [] });
      query = query.where("candidates.siteId", "in", ids);
    }
    const rows = await query.orderBy("candidates.createdAt", "desc").limit(250).execute();
    return new Response(superjson.stringify({ candidates: rows }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}