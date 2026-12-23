import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireSession } from "@/lib/session";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("seller");
  return (
    <DashboardShell role="seller" user={{ name: session.user.name, email: session.user.email, image: session.user.image }}>
      {children}
    </DashboardShell>
  );
}
