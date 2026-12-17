import { getServerUserSession } from "../../helpers/getServerUserSession";
import {
  finalizeGoogleConnection,
  renderConnectionPopup,
} from "@floot/google-integrations";
import { db } from "../../helpers/db";

export async function handle(request: Request): Promise<Response> {
  try {
    var sessionUser = (await getServerUserSession(request)).user;
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("connection_code");
  const error = url.searchParams.get("error");

  if (error) {
    return renderConnectionPopup({ type: "GOOGLE_INTEGRATION_ERROR", error });
  }

  if (!code) {
    return renderConnectionPopup({
      type: "GOOGLE_INTEGRATION_ERROR",
      error: "missing_connection_code",
    });
  }

  let connection: { email: string; scopes: string[] };
  try {
    connection = await finalizeGoogleConnection(db, { code });
    await db.insertInto("userGoogleConnections").values({ userId: String(sessionUser.id), googleEmail: connection.email })
      .onConflict((oc) => oc.column("userId").doUpdateSet({ googleEmail: connection.email, connectedAt: new Date() }))
      .execute();
  } catch (e) {
    return renderConnectionPopup({
      type: "GOOGLE_INTEGRATION_ERROR",
      error: "connection_failed",
      message: e instanceof Error ? e.message : String(e),
    });
  }

  return renderConnectionPopup({
    type: "GOOGLE_INTEGRATION_SUCCESS",
    email: connection.email,
    scopes: connection.scopes,
  });
}