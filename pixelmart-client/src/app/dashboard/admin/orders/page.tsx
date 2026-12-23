"use client";

import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Order } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";
import { inputCls, TableWrap, thCls, tdCls, StatusBadge, EmptyState } from "@/components/dashboard/shared";

interface Paged { data: Order[]; pagination: { total: number; page: number; totalPages: number } }

export default function AdminOrdersPage() {
  const [result, setResult] = useState<Paged | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), limit: "20" });
    if (query) qs.set("search", query);
    if (status) qs.set("status", status);
    apiFetch<Paged>(`/api/admin/orders?${qs}`)
      .then(setResult)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load orders"));
  }, [query, status, page]);

  return (
    <div>
      <h1 className="section-title">Order Management</h1>
      <p className="section-sub mt-2">All orders across the marketplace. Orders are only marked paid by verified gateway callbacks — never manually.</p>

      <form className="mt-6 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search); }}>
        <input className={`${inputCls} w-72`} placeholder="Search Order ID, transaction or buyer email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputCls} w-44`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <button className="btn-primary text-sm" type="submit">Search</button>
      </form>

      <div className="mt-4">
        {!result ? (
          <p className="text-ink-muted">Loading orders…</p>
        ) : result.data.length === 0 ? (
          <EmptyState>No orders found.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Order</th>
                <th className={thCls}>Buyer</th>
                <th className={thCls}>Products</th>
                <th className={thCls}>Total</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Date</th>
                <th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((o) => (
                <Fragment key={o._id}>
                  <tr key={o._id} className="border-b border-line last:border-0">
                    <td className={tdCls}>
                      <span className="font-mono text-xs">{o._id.slice(-8)}</span>
                      <span className="block font-mono text-[11px] text-ink-muted">{o.transactionId}</span>
                    </td>
                    <td className={tdCls}>{o.buyerEmail}</td>
                    <td className={tdCls}>{o.items.map((i) => i.productName).join(", ")}</td>
                    <td className={tdCls}>{formatPrice(o.total)}</td>
                    <td className={tdCls}>
                      <StatusBadge status={o.status} /> <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td className={tdCls}>{formatDate(o.createdAt)}</td>
                    <td className={tdCls}>
                      <button onClick={() => setOpenId(openId === o._id ? null : o._id)} className="btn-outline px-2.5 py-1 text-xs">
                        {openId === o._id ? "Hide" : "Details"}
                      </button>
                    </td>
                  </tr>
                  {openId === o._id && (
                    <tr key={`${o._id}-detail`} className="border-b border-line bg-paper-2/60">
                      <td colSpan={7} className="px-4 py-3 text-sm text-ink-muted">
                        Subtotal {formatPrice(o.subtotal)} · Discount {formatPrice(o.discountAmount)}
                        {o.couponCode ? ` (${o.couponCode})` : ""} · Gateway {o.gateway}
                        {o.paidAt ? ` · Paid ${formatDate(o.paidAt)}` : ""}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>

      {result && result.pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button className="btn-outline px-3 py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {result.pagination.page} of {result.pagination.totalPages} ({result.pagination.total} orders)</span>
          <button className="btn-outline px-3 py-1.5 text-xs" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
