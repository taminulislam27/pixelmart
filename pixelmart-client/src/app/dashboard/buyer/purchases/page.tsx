"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { downloadProduct } from "@/lib/download";
import type { Order } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";
import { StatusBadge, TableWrap, thCls, tdCls, EmptyState } from "@/components/dashboard/shared";

export default function BuyerPurchasesPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ data: Order[] }>("/api/orders/mine")
      .then((r) => setOrders(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load purchases"));
  }, []);

  return (
    <div>
      <h1 className="section-title">My Purchases</h1>
      <p className="section-sub mt-2">All your orders. Downloads unlock as soon as payment is verified.</p>

      <div className="mt-6">
        {!orders ? (
          <p className="text-ink-muted">Loading purchases…</p>
        ) : orders.length === 0 ? (
          <EmptyState>
            No purchases yet — <Link href="/products" className="font-semibold text-accent-strong hover:underline">find something to buy</Link>.
          </EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Order ID</th>
                <th className={thCls}>Date</th>
                <th className={thCls}>Products</th>
                <th className={thCls}>Total</th>
                <th className={thCls}>Payment</th>
                <th className={thCls}>Status</th>
                <th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <Fragment key={o._id}>
                  <tr key={o._id} className="border-b border-line last:border-0">
                    <td className={tdCls}>
                      <span className="font-mono text-xs">{o._id.slice(-8)}</span>
                      <span className="block text-xs text-ink-muted">{o.transactionId}</span>
                    </td>
                    <td className={tdCls}>{formatDate(o.createdAt)}</td>
                    <td className={tdCls}>{o.items.length} item{o.items.length > 1 ? "s" : ""}</td>
                    <td className={tdCls}>{formatPrice(o.total)}</td>
                    <td className={tdCls}><StatusBadge status={o.paymentStatus} /></td>
                    <td className={tdCls}><StatusBadge status={o.status} /></td>
                    <td className={tdCls}>
                      <button
                        onClick={() => setOpenId(openId === o._id ? null : o._id)}
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        {openId === o._id ? "Hide" : "Details"}
                      </button>
                    </td>
                  </tr>
                  {openId === o._id && (
                    <tr key={`${o._id}-detail`} className="border-b border-line bg-paper-2/60">
                      <td colSpan={7} className="px-4 py-4">
                        <ul className="space-y-2">
                          {o.items.map((i) => (
                            <li key={i.productId} className="flex flex-wrap items-center gap-3 text-sm">
                              <span className="font-medium">{i.productName}</span>
                              <span className="text-ink-muted">{formatPrice(i.price)} · {i.fileType}</span>
                              {i.hasUpdate && (
                                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold">
                                  Updated since purchase
                                </span>
                              )}
                              {o.paymentStatus === "paid" && (
                                <button
                                  onClick={() => downloadProduct(i.productId)}
                                  className="btn-primary ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                                >
                                  <Download size={13} /> Download
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-3 text-xs text-ink-muted">
                          Transaction: {o.transactionId} · Gateway: {o.gateway}
                          {o.couponCode ? ` · Coupon: ${o.couponCode} (−${formatPrice(o.discountAmount)})` : ""}
                        </p>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
