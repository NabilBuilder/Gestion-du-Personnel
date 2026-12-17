import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { getGoogleAccessToken } from "@floot/google-integrations";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const id = new URL(request.url).searchParams.get("documentId");
    if (!id) return new Response("Identifiant manquant.", { status: 400 });
    const row = await db.selectFrom("candidateDocuments").innerJoin("candidates", "candidates.id", "candidateDocuments.candidateId")
      .select(["candidateDocuments.driveFileId", "candidateDocuments.originalName", "candidateDocuments.mimeType", "candidates.siteId"])
      .where("candidateDocuments.id", "=", id).executeTakeFirst();
    if (!row) return new Response("Document introuvable.", { status: 404 });
    if (user.role !== "admin") {
      const allowed = await db.selectFrom("userSites").select("id").where("userId", "=", String(user.id)).where("siteId", "=", row.siteId).where("active", "=", true).executeTakeFirst();
      if (!allowed) return new Response("Accès refusé.", { status: 403 });
    }
    const google = await db.selectFrom("userGoogleConnections").innerJoin("users", "users.id", "userGoogleConnections.userId")
      .select("userGoogleConnections.googleEmail").where("users.role", "=", "admin").orderBy("users.id").executeTakeFirst();
    if (!google) return new Response("Google Drive non connecté.", { status: 409 });
    const { access_token } = await getGoogleAccessToken(db, google.googleEmail);
    const drive = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(row.driveFileId)}?alt=media`, { headers: { Authorization: `Bearer ${access_token}` } });
    if (!drive.ok || !drive.body) return new Response("Lecture du fichier impossible.", { status: 502 });
    const safeName = row.originalName.replace(/[\r\n"\\]/g, "_");
    return new Response(drive.body, { headers: { "Content-Type": row.mimeType || "application/octet-stream", "Content-Disposition": `attachment; filename="${safeName}"`, "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Document download failed", error);
    return new Response("Authentification requise ou téléchargement impossible.", { status: 401 });
  }
}