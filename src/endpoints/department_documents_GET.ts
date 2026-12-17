import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const url = new URL(request.url);
    const department = url.searchParams.get("department");
    if (department !== "Gardiennage" && department !== "Nettoyage") {
      return new Response(superjson.stringify({ message: "Département invalide." }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
    let query = db.selectFrom("departmentDocumentSettings").selectAll().where("department", "=", department);
    if (user.role !== "admin") query = query.where("active", "=", true);
    const documents = await query.orderBy("sortOrder").orderBy("documentType").execute();
    return new Response(superjson.stringify({ documents }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}