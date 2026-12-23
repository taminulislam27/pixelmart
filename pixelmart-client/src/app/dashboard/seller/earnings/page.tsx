"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { StatCard, TableWrap, thCls, tdCls } from "@/components/dashboard/shared";

interface Earnings {
  grossSales: number;
  commission: number;
  netEarnings: number;
  totalSales: number;
  history: { month: string; gross: number; commission: number; net: number }[];
}

export default function SellerEarningsPage() {
  const [data, setData] = useState<Earnings | null>(null);

  useEffect(() => {
    apiFetch<{ data: Earnings }>("/api/seller/earnings")
      .then((r) => setData(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load earnings"));
  }, []);

  if (!data) return <p className="text-ink-muted">Loading earnings…</p>;

  return (
    <div>
      <h1 className="section-title">Earnings</h1>
      <p className="section-sub mt-2">Based on verified paid orders. Platform commission is 10%; your income is 90%. Payouts are reported here, not automated.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Gross sales" value={formatPrice(data.grossSales)} />
        <StatCard label="Commission (10%)" value={formatPrice(data.commission)} />
        <StatCard label="Net earnings (90%)" value={formatPrice(data.netEarnings)} />
        <StatCard label="Total sales" value={data.totalSales} hint="Paid items" />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">Earnings history</h2>
      <div className="mt-4 h-72 rounded-[var(--radius-card)] border border-line bg-card p-4">
        {data.history.length === 0 ? (
          <p className="text-sm text-ink-muted">No earnings yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.history}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="gross" name="Gross (৳)" fill="#b8470a" />
              <Bar dataKey="net" name="Net earnings (৳)" fill="#f26b1d" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {data.history.length > 0 && (
        <div className="mt-6">
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr><th className={thCls}>Month</th><th className={thCls}>Gross</th><th className={thCls}>Commission</th><th className={thCls}>Net</th></tr>
            </thead>
            <tbody>
              {data.history.map((h) => (
                <tr key={h.month} className="border-b border-line last:border-0">
                  <td className={tdCls}>{h.month}</td>
                  <td className={tdCls}>{formatPrice(h.gross)}</td>
                  <td className={tdCls}>{formatPrice(h.commission)}</td>
                  <td className={tdCls}>{formatPrice(h.net)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </div>
      )}
    </div>
  );
}
