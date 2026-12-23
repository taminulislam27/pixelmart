import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";

// Sends each user to their own dashboard. Real dashboards come in later phases.
export default async function DashboardIndex() {
  const { role } = await requireSession();
  redirect(`/dashboard/${role}`);
}
