import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireSession } from "@/lib/session";

export default async function BuyerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("buyer");
  return (
    <DashboardShell role="buyer" user={{ name: session.user.name, email: session.user.email, image: session.user.image }}>
      {children}
    </DashboardShell>
  );
}
