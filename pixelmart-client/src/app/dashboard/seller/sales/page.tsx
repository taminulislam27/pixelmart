"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { TableWrap, thCls, tdCls, EmptyState } from "@/components/dashboard/shared";

interface Sale {
  orderId: string;
  transactionId: string;
  buyerEmail: string;
  date: string;
  productName: string;
  quantity: number;
  price: number;
  gross: number;
  commission: number;
  netEarnings: number;
}

export default function SellerSalesPage() {
  const [sales, setSales] = useState<Sale[] | null>(null);

  useEffect(() => {
    apiFetch<{ data: Sale[] }>("/api/seller/sales")
      .then((r) => setSales(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load sales"));
  }, []);

  return (
    <div>
      <h1 className="section-title">Sales</h1>
      <p className="section-sub mt-2">Paid order items for your products. Commission is 10%, you keep 90%.</p>
      <div className="mt-6">
        {!sales ? (
          <p className="text-ink-muted">Loading sales…</p>
        ) : sales.length === 0 ? (
          <EmptyState>No paid sales yet.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Order ID</th>
                <th className={thCls}>Product</th>
                <th className={thCls}>Buyer</th>
                <th className={thCls}>Date</th>
                <th className={thCls}>Qty</th>
                <th className={thCls}>Gross Sale</th>
                <th className={thCls}>Commission (10%)</th>
                <th className={thCls}>Net Earnings</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s, i) => (
                <tr key={`${s.orderId}-${i}`} className="border-b border-line last:border-0">
                  <td className={tdCls}><span className="font-mono text-xs">{s.orderId.slice(-8)}</span></td>
                  <td className={tdCls}>{s.productName}</td>
                  <td className={tdCls}>{s.buyerEmail}</td>
                  <td className={tdCls}>{formatDate(s.date)}</td>
                  <td className={tdCls}>{s.quantity}</td>
                  <td className={tdCls}>{formatPrice(s.gross)}</td>
                  <td className={tdCls}>{formatPrice(s.commission)}</td>
                  <td className={tdCls}>{formatPrice(s.netEarnings)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
