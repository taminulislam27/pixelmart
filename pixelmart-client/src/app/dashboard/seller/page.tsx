"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { StatCard } from "@/components/dashboard/shared";

interface SellerStats {
  totalProducts: number;
  approvedProducts: number;
  pendingProducts: number;
  rejectedProducts: number;
  totalSales: number;
  grossSales: number;
  commission: number;
  netEarnings: number;
  avgRating: number;
  monthly: { month: string; gross: number; commission: number; net: number }[];
  bestSelling: { _id: string; name: string; totalSales: number; ratingAvg: number; status: string }[];
}

export default function SellerOverview() {
  const [stats, setStats] = useState<SellerStats | null>(null);

  useEffect(() => {
    apiFetch<{ data: SellerStats }>("/api/seller/stats")
      .then((r) => setStats(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load dashboard"));
  }, []);

  if (!stats) return <p className="text-ink-muted">Loading your dashboard…</p>;

  return (
    <div>
      <h1 className="section-title">Seller dashboard</h1>
      <p className="section-sub mt-2">Your catalogue, sales and earnings — calculated from real paid orders.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total products" value={stats.totalProducts} hint={`${stats.approvedProducts} approved · ${stats.pendingProducts} pending · ${stats.rejectedProducts} rejected`} />
        <StatCard label="Total sales" value={stats.totalSales} hint="Paid order items" />
        <StatCard label="Net earnings (90%)" value={formatPrice(stats.netEarnings)} hint={`${formatPrice(stats.commission)} platform commission`} />
        <StatCard label="Average rating" value={stats.avgRating || "—"} />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">Monthly sales &amp; earnings</h2>
      <div className="mt-4 h-72 rounded-[var(--radius-card)] border border-line bg-card p-4">
        {stats.monthly.length === 0 ? (
          <p className="text-sm text-ink-muted">No paid sales yet — your monthly chart will appear here.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.monthly}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="gross" name="Gross sales (৳)" fill="#b8470a" />
              <Bar dataKey="net" name="Your earnings (৳)" fill="#f26b1d" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">Best-selling products</h2>
      {stats.bestSelling.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">No products yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-card">
          {stats.bestSelling.map((p) => (
            <li key={p._id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="flex-1 font-medium">{p.name}</span>
              <span className="text-ink-muted">{p.totalSales} sales</span>
              <span className="text-ink-muted">★ {p.ratingAvg}</span>
              <span className="capitalize text-ink-muted">{p.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
