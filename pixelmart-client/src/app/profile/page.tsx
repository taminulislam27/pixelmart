import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";

export default async function ProfileRedirect() {
  const { role } = await requireSession();
  redirect(`/dashboard/${role}/profile`);
}
