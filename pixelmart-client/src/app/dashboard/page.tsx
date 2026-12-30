"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import type { Role } from "@/lib/session";

// Sends each user to their own dashboard. Client-side on purpose: a server
// redirect here surfaced as an error-boundary crash on Vercel when the
// session/DB lookup hiccuped right after login (cold start). The role
// layouts still enforce access server-side via requireSession(role).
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
