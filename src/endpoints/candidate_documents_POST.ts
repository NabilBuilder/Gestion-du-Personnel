import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { getGoogleAccessToken } from "@floot/google-integrations";
import superjson from "superjson";

const MAX_BYTES = 15 * 1024 * 1024;

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const form = await request.formData();
    const candidateId = String(form.get("candidateId") || "");
    const documentType = String(form.get("documentType") || "Autre").trim().slice(0, 100);
    const upload = form.get("file");
    if (!(upload instanceof File) || !candidateId || upload.size < 1 || upload.size > MAX_BYTES) {
      return new Response(superjson.stringify({ message: "Fichier invalide. Taille maximale : 15 Mo." }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
    const candidate = await db.selectFrom("candidates").select(["id", "siteId", "fullName", "department"])
      .where("id", "=", candidateId).where("archivedAt", "is", null).executeTakeFirst();
    if (!candidate) return new Response(superjson.stringify({ message: "Dossier introuvable." }), { status: 404, headers: { "Content-Type": "application/json" } });
    const configuredDocument = await db.selectFrom("departmentDocumentSettings").select(["id"]).where("department", "=", candidate.department).where("documentType", "=", documentType).where("active", "=", true).executeTakeFirst();
    if (!configuredDocument) return new Response(superjson.stringify({ message: "Ce type de document n'est pas activé pour le département de ce dossier. Vérifiez les paramètres des documents." }), { status: 409, headers: { "Content-Type": "application/json" } });
    if (user.role !== "admin") {
      const allowed = await db.selectFrom("userSites").select("id").where("userId", "=", String(user.id))
        .where("siteId", "=", candidate.siteId).where("active", "=", true).executeTakeFirst();
      if (!allowed) return new Response(superjson.stringify({ message: "Accès refusé à ce dossier." }), { status: 403, headers: { "Content-Type": "application/json" } });
    }
    const google = await db.selectFrom("userGoogleConnections").innerJoin("users", "users.id", "userGoogleConnections.userId")
      .select("userGoogleConnections.googleEmail").where("users.role", "=", "admin").orderBy("users.id").executeTakeFirst();
    if (!google) return new Response(superjson.stringify({ message: "Connectez d'abord Google Drive." }), { status: 409, headers: { "Content-Type": "application/json" } });
    const { access_token } = await getGoogleAccessToken(db, google.googleEmail);
    const bytes = await upload.arrayBuffer();
    const boundary = "floot_drive_" + crypto.randomUUID().replace(/-/g, "");
    const metadata = { name: upload.name.replace(/[\\/]/g, "_").slice(0, 180), description: `Dossier ${candidate.fullName} · ${documentType}` };
    const prefix = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${upload.type || "application/octet-stream"}\r\n\r\n`;
    const suffix = `\r\n--${boundary}--`;
    const body = new Blob([prefix, bytes, suffix]);
    const driveResponse = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size", {
      method: "POST", headers: { Authorization: `Bearer ${access_token}`, "Content-Type": `multipart/related; boundary=${boundary}` }, body,
    });
    if (!driveResponse.ok) {
      const detail = await driveResponse.text();
      console.error("Google Drive upload failed", driveResponse.status, detail.slice(0, 500));
      return new Response(superjson.stringify({ message: "Échec de l'envoi vers Google Drive. Reconnectez votre compte si nécessaire." }), { status: 502, headers: { "Content-Type": "application/json" } });
    }
    const driveFile = await driveResponse.json() as { id: string; name: string; mimeType: string; size?: string };
    const saved = await db.transaction().execute(async trx => {
      const doc = await trx.insertInto("candidateDocuments").values({
        candidateId: String(candidate.id), documentType, driveFileId: driveFile.id,
        originalName: driveFile.name || upload.name, mimeType: driveFile.mimeType || upload.type || "application/octet-stream",
        fileSize: String(upload.size), uploadedBy: String(user.id),
      }).returningAll().executeTakeFirstOrThrow();
      await trx.insertInto("auditLogs").values({ actorId: String(user.id), siteId: String(candidate.siteId), action: "Ajout d'un document", entityType: "candidate_document", entityId: String(doc.id), beforeData: null, afterData: { candidateId: String(candidate.id), documentType, originalName: doc.originalName, driveFileId: driveFile.id } }).execute();
      return doc;
    });
    return new Response(superjson.stringify({ document: saved }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Document upload failed", error);
    return new Response(superjson.stringify({ message: "Impossible d'ajouter le document. Vérifiez votre connexion Google Drive." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}