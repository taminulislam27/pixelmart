"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { inputCls, TableWrap, thCls, tdCls, StatusBadge, EmptyState } from "@/components/dashboard/shared";

interface Payment {
  _id: string;
  orderId: string;
  buyerId: string;
  buyerEmail?: string | null;
  transactionId: string;
  amount: number;
  currency: string;
  gateway: string;
  status: string;
  bankTranId?: string | null;
  cardType?: string | null;
  validatedAt?: string | null;
  createdAt: string;
}
interface Paged { data: Payment[]; pagination: { total: number; page: number; totalPages: number } }

export default function AdminPaymentsPage() {
  const [result, setResult] = useState<Paged | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), limit: "20" });
    if (query) qs.set("search", query);
    if (status) qs.set("status", status);
    apiFetch<Paged>(`/api/admin/payments?${qs}`)
      .then(setResult)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load payments"));
  }, [query, status, page]);

  return (
    <div>
      <h1 className="section-title">Payment Management</h1>
      <p className="section-sub mt-2">Gateway transactions for support and auditing. Sensitive payment data is never stored or shown.</p>

      <form className="mt-6 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search); }}>
        <input className={`${inputCls} w-72`} placeholder="Search Transaction ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputCls} w-44`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <button className="btn-primary text-sm" type="submit">Search</button>
      </form>

      <div className="mt-4">
        {!result ? (
          <p className="text-ink-muted">Loading payments…</p>
        ) : result.data.length === 0 ? (
          <EmptyState>No payments found.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Transaction ID</th>
                <th className={thCls}>Buyer</th>
                <th className={thCls}>Order</th>
                <th className={thCls}>Gateway</th>
                <th className={thCls}>Amount</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Validated</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((p) => (
                <tr key={p._id} className="border-b border-line last:border-0">
                  <td className={tdCls}><span className="font-mono text-xs">{p.transactionId}</span></td>
                  <td className={tdCls}>{p.buyerEmail ?? <span className="font-mono text-xs">{String(p.buyerId).slice(-8)}</span>}</td>
                  <td className={tdCls}><span className="font-mono text-xs">{String(p.orderId).slice(-8)}</span></td>
                  <td className={tdCls}>
                    <span className="capitalize">{p.gateway}</span>
                    {p.cardType && <span className="block text-xs text-ink-muted">{p.cardType}</span>}
                  </td>
                  <td className={tdCls}>{formatPrice(p.amount)} {p.currency}</td>
                  <td className={tdCls}><StatusBadge status={p.status} /></td>
                  <td className={tdCls}>
                    {p.validatedAt ? formatDate(p.validatedAt) : "—"}
                    {p.bankTranId && <span className="block font-mono text-[11px] text-ink-muted">Bank: {p.bankTranId}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>

      {result && result.pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button className="btn-outline px-3 py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {result.pagination.page} of {result.pagination.totalPages}</span>
          <button className="btn-outline px-3 py-1.5 text-xs" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
