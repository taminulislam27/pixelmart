import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("admin");
  return (
    <DashboardShell role="admin" user={{ name: session.user.name, email: session.user.email, image: session.user.image }}>
      {children}
    </DashboardShell>
  );
}
