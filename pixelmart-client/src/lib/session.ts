import { auth } from "./auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "./db";

export type Role = "admin" | "seller" | "buyer";

/** Server-side: get the session or redirect to login. Optionally require a role. */
export async function requireSession(role?: Role) {
  // getSession can throw (e.g. cold-start DB connect timeout on Vercel) instead of
  // returning null. Retry once — the first attempt usually warms the connection —
  // then treat any remaining failure as "no session" and send the user to login
  // rather than crashing into the error boundary.
  const hdrs = await headers();
  let session: Awaited<ReturnType<typeof auth.api.getSession>>;
  try {
    session = await auth.api.getSession({ headers: hdrs });
  } catch (err) {
    console.error("requireSession: getSession failed, retrying once:", err);
    session = await auth.api.getSession({ headers: hdrs }).catch((retryErr) => {
      console.error("requireSession: getSession retry failed, treating as logged out:", retryErr);
      return null;
    });
  }
  if (!session) redirect("/login");
  // Blocked accounts lose dashboard access even with a still-valid session cookie.
  // If this lookup fails, fall through: the API re-checks status on every request.
  const userId = String((session.user as { id?: string }).id ?? "");
  if (ObjectId.isValid(userId)) {
    let status: string | undefined;
    try {
      const fresh = await db
        .collection("user")
        .findOne({ _id: new ObjectId(userId) }, { projection: { status: 1 } });
      status = fresh?.status;
    } catch (err) {
      console.error("requireSession: blocked-status check failed, continuing:", err);
    }
    if (status === "blocked") redirect("/login?blocked=1");
  }
  const userRole = (session.user as { role?: Role }).role ?? "buyer";
  if (role && userRole !== role) redirect("/unauthorized");
  return { ...session, role: userRole };
}
