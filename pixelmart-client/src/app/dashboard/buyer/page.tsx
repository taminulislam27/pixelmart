"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { downloadProduct } from "@/lib/download";
import type { Order } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";
import { StatCard, StatusBadge } from "@/components/dashboard/shared";

interface Stats {
  totalPurchases: number;
  totalSpent: number;
  downloadableProducts: number;
  totalReviews: number;
  recentOrders: Order[];
}

export default function BuyerOverview() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    apiFetch<{ data: Stats }>("/api/me/buyer-stats")
      .then((r) => setStats(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load dashboard"));
  }, []);

  if (!stats) return <p className="text-ink-muted">Loading your dashboard…</p>;

  return (
    <div>
      <h1 className="section-title">Buyer dashboard</h1>
      <p className="section-sub mt-2">Your purchases, spending and downloads at a glance.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total purchases" value={stats.totalPurchases} />
        <StatCard label="Total spent" value={formatPrice(stats.totalSpent)} />
        <StatCard label="Downloads available" value={stats.downloadableProducts} hint="Across all paid orders" />
        <StatCard label="Reviews written" value={stats.totalReviews} />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">Recent purchases</h2>
      {stats.recentOrders.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">
          No purchases yet. <Link href="/products" className="font-semibold text-accent-strong hover:underline">Explore products</Link>
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {stats.recentOrders.map((o) => (
            <li key={o._id} className="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-line bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{o.items.map((i) => i.productName).join(", ")}</p>
                <p className="text-xs text-ink-muted">{formatDate(o.createdAt)} · {formatPrice(o.total)}</p>
              </div>
              <StatusBadge status={o.paymentStatus} />
              {o.paymentStatus === "paid" &&
                o.items.map((i) => (
                  <button
                    key={i.productId}
                    onClick={() => downloadProduct(i.productId)}
                    className="btn-outline px-3 py-1.5 text-xs"
                    title={`Download ${i.productName}`}
                  >
                    ↓ {i.productName.slice(0, 18)}
                  </button>
                ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
