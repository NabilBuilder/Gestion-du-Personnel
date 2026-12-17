import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ message: "Accès réservé à l'administrateur." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const body = await request.json() as { clientName?: string; siteName?: string; address?: string; city?: string; department?: string };
    const clientName = body.clientName?.trim(); const siteName = body.siteName?.trim();
    if (!clientName || !siteName || clientName.length > 120 || siteName.length > 120) return new Response(superjson.stringify({ message: "Le client et le site sont obligatoires." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const result = await db.transaction().execute(async trx => {
      let client = await trx.selectFrom("clients").select("id").where("name", "=", clientName).executeTakeFirst();
      if (!client) client = await trx.insertInto("clients").values({ name: clientName, city: body.city?.trim() || "Casablanca" }).returning("id").executeTakeFirstOrThrow();
      const site = await trx.insertInto("workSites").values({ clientId: client.id, name: siteName, address: body.address?.trim() || null, city: body.city?.trim() || "Casablanca", department: body.department === "Nettoyage" ? "Nettoyage" : "Gardiennage" }).returningAll().executeTakeFirstOrThrow();
      await trx.insertInto("auditLogs").values({ actorId: String(user.id), siteId: String(site.id), action: "Création du site", entityType: "work_site", entityId: String(site.id), beforeData: null, afterData: { clientName, siteName, city: site.city, department: site.department } }).execute();
      return site;
    });
    return new Response(superjson.stringify({ site: result }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Site creation failed", error);
    return new Response(superjson.stringify({ message: "Ce site existe peut-être déjà. Vérifiez les informations." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}