"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { StatCard } from "@/components/dashboard/shared";

interface AdminStats {
  totalUsers: number;
  totalSellers: number;
  totalBuyers: number;
  totalAdmins: number;
  totalProducts: number;
  pendingProducts: number;
  approvedProducts: number;
  rejectedProducts: number;
  totalOrders: number;
  grossRevenue: number;
  monthlySales: { month: string; revenue: number; orders: number }[];
  monthlyUsers: { month: string; count: number }[];
  categoryDistribution: { category: string; count: number }[];
}

const COLORS = ["#f26b1d", "#16130f", "#b8470a", "#5c554b", "#fde6d4", "#2f7d4f", "#e4dacb"];

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    apiFetch<{ data: AdminStats }>("/api/admin/stats")
      .then((r) => setStats(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load admin stats"));
  }, []);

  if (!stats) return <p className="text-ink-muted">Loading admin overview…</p>;

  return (
    <div>
      <h1 className="section-title">Admin dashboard</h1>
      <p className="section-sub mt-2">Platform totals calculated live from the database.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total users" value={stats.totalUsers} hint={`${stats.totalSellers} sellers · ${stats.totalBuyers} buyers · ${stats.totalAdmins} admins`} />
        <StatCard label="Products" value={stats.totalProducts} hint={`${stats.approvedProducts} approved · ${stats.rejectedProducts} rejected`} />
        <StatCard label="Pending approvals" value={stats.pendingProducts} hint={<Link href="/dashboard/admin/products" className="font-semibold text-accent-strong hover:underline">Review products</Link>} />
        <StatCard label="Gross revenue" value={formatPrice(stats.grossRevenue)} hint={`${stats.totalOrders} orders`} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section>
          <h2 className="font-display text-xl font-semibold">Monthly sales &amp; revenue</h2>
          <div className="mt-3 h-64 rounded-[var(--radius-card)] border border-line bg-card p-4">
            {stats.monthlySales.length === 0 ? (
              <p className="text-sm text-ink-muted">No paid orders yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlySales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="revenue" name="Revenue (৳)" fill="#f26b1d" />
                  <Bar dataKey="orders" name="Orders" fill="#16130f" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold">New registrations</h2>
          <div className="mt-3 h-64 rounded-[var(--radius-card)] border border-line bg-card p-4">
            {stats.monthlyUsers.length === 0 ? (
              <p className="text-sm text-ink-muted">No registrations with dates yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyUsers}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Users" fill="#b8470a" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <h2 className="mt-8 font-display text-xl font-semibold">Product category distribution</h2>
      <div className="mt-3 h-72 rounded-[var(--radius-card)] border border-line bg-card p-4">
        {stats.categoryDistribution.length === 0 ? (
          <p className="text-sm text-ink-muted">No products yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={stats.categoryDistribution} dataKey="count" nameKey="category" outerRadius={90} label>
                {stats.categoryDistribution.map((c, i) => (
                  <Cell key={c.category} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
