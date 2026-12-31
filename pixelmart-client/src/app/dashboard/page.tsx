"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import type { Role } from "@/lib/session";

export default function DashboardIndex() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/login?next=/dashboard");
      return;
    }
    const role = (session.user as { role?: Role }).role ?? "buyer";
    router.replace(`/dashboard/${role}`);
  }, [isPending, session, router]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 text-ink-muted">
      Loading your dashboard…
    </div>
  );
}
