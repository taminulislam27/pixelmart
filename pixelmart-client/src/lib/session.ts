import { auth } from "./auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "./db";

export type Role = "admin" | "seller" | "buyer";

/** Server-side: get the session or redirect to login. Optionally require a role. */
export async function requireSession(role?: Role) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  // Blocked accounts lose dashboard access even with a still-valid session cookie.
  const userId = String((session.user as { id?: string }).id ?? "");
  if (ObjectId.isValid(userId)) {
    const fresh = await db
      .collection("user")
      .findOne({ _id: new ObjectId(userId) }, { projection: { status: 1 } });
    if (fresh?.status === "blocked") redirect("/login?blocked=1");
  }
  const userRole = (session.user as { role?: Role }).role ?? "buyer";
  if (role && userRole !== role) redirect("/unauthorized");
  return { ...session, role: userRole };
}
