import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Accès réservé à l'administrateur." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const rows = await db.selectFrom("deletionRequests")
      .innerJoin("candidates", "candidates.id", "deletionRequests.candidateId")
      .innerJoin("workSites", "workSites.id", "candidates.siteId")
      .innerJoin("users", "users.id", "deletionRequests.requestedBy")
      .select(["deletionRequests.id", "deletionRequests.candidateId", "deletionRequests.reason", "deletionRequests.status", "deletionRequests.createdAt", "candidates.fullName", "candidates.cin", "workSites.name as siteName", "users.displayName as requesterName"])
      .where("deletionRequests.status", "=", "pending")
      .orderBy("deletionRequests.createdAt", "desc").limit(100).execute();
    return new Response(superjson.stringify({ requests: rows }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}