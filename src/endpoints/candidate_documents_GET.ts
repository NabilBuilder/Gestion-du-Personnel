import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const id = new URL(request.url).searchParams.get("candidateId");
    if (!id) return new Response(superjson.stringify({ message: "Identifiant manquant." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const candidate = await db.selectFrom("candidates").select(["id", "siteId"]).where("id", "=", id).executeTakeFirst();
    if (!candidate) return new Response(superjson.stringify({ message: "Dossier introuvable." }), { status: 404, headers: { "Content-Type": "application/json" } });
    if (user.role !== "admin") {
      const allowed = await db.selectFrom("userSites").select("id").where("userId", "=", String(user.id)).where("siteId", "=", candidate.siteId).where("active", "=", true).executeTakeFirst();
      if (!allowed) return new Response(superjson.stringify({ message: "Accès refusé." }), { status: 403, headers: { "Content-Type": "application/json" } });
    }
    const documents = await db.selectFrom("candidateDocuments").select(["id", "documentType", "originalName", "mimeType", "fileSize", "status", "expiryDate", "uploadedAt"])
      .where("candidateId", "=", id).orderBy("uploadedAt", "desc").execute();
    return new Response(superjson.stringify({ documents }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}