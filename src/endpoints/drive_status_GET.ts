import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    await getServerUserSession(request);
    const connection = await db.selectFrom("userGoogleConnections").innerJoin("users", "users.id", "userGoogleConnections.userId")
      .select("userGoogleConnections.googleEmail").where("users.role", "=", "admin").orderBy("users.id").executeTakeFirst();
    return new Response(superjson.stringify({ connected: !!connection, email: connection?.googleEmail || "" }), { headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(superjson.stringify({ message: "Authentification requise." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}