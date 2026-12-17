import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Accès réservé à l'administrateur." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const rows = await db.selectFrom("candidates")
      .innerJoin("deletionRequests", "deletionRequests.candidateId", "candidates.id")
      .innerJoin("workSites", "workSites.id", "candidates.siteId")
      .select(["candidates.id", "candidates.fullName", "candidates.cin", "candidates.archivedAt", "workSites.name as siteName", "deletionRequests.id as requestId", "deletionRequests.purgeAfter"])
      .where("candidates.archivedAt", "is not", null).where("deletionRequests.status", "=", "approved")
      .where("deletionRequests.purgeAfter", ">", new Date()).orderBy("deletionRequests.purgeAfter", "asc").limit(100).execute();
    return new Response(superjson.stringify({ candidates: rows }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}