import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";

/** Shared /profile route → the role's dashboard profile page. */
export default async function ProfileRedirect() {
  const { role } = await requireSession();
  redirect(`/dashboard/${role}/profile`);
}
