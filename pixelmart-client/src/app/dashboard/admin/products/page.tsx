"use client";

import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Product } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";
import { inputCls, TableWrap, thCls, tdCls, StatusBadge, EmptyState } from "@/components/dashboard/shared";

interface AdminProduct extends Product { status: string; rejectionReason?: string | null }
interface Paged { data: AdminProduct[]; pagination: { total: number; page: number; totalPages: number } }

export default function AdminProductsPage() {
  const [result, setResult] = useState<Paged | null>(null);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), limit: "20" });
    if (status) qs.set("status", status);
    if (query) qs.set("search", query);
    apiFetch<Paged>(`/api/admin/products?${qs}`)
      .then(setResult)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load products"));
  }, [status, query, page]);

  async function reload() {
    const qs = new URLSearchParams({ page: String(page), limit: "20" });
    if (status) qs.set("status", status);
    if (query) qs.set("search", query);
    setResult(await apiFetch<Paged>(`/api/admin/products?${qs}`));
  }

  async function act(id: string, action: "approve" | "reject" | "archive") {
    if (action === "reject" && !reasons[id]?.trim()) {
      toast.error("Enter a rejection reason first");
      return;
    }
    try {
      await apiFetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ action, reason: reasons[id] || undefined }),
      });
      toast.success(`Product ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "archived"}`);
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this product permanently?")) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: "DELETE" });
      toast.success("Product deleted");
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">Product Management</h1>
      <p className="section-sub mt-2">Approve, reject (reason required), archive or delete any product.</p>

      <form className="mt-6 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search); }}>
        <select className={`${inputCls} w-44`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </select>
        <input className={`${inputCls} w-64`} placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn-primary text-sm" type="submit">Search</button>
      </form>

      <div className="mt-4">
        {!result ? (
          <p className="text-ink-muted">Loading products…</p>
        ) : result.data.length === 0 ? (
          <EmptyState>No products found.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Product</th>
                <th className={thCls}>Seller</th>
                <th className={thCls}>Price</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Submitted</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((p) => (
                <Fragment key={p._id}>
                  <tr key={p._id} className="border-b border-line last:border-0">
                    <td className={tdCls}>
                      <span className="font-medium">{p.name}</span>
                      <span className="block text-xs text-ink-muted">{p.category}</span>
                      {p.status === "rejected" && p.rejectionReason && (
                        <span className="block text-xs text-red-700">{p.rejectionReason}</span>
                      )}
                    </td>
                    <td className={tdCls}>{p.sellerName}</td>
                    <td className={tdCls}>{formatPrice(p.finalPrice)}</td>
                    <td className={tdCls}><StatusBadge status={p.status} /></td>
                    <td className={tdCls}>{formatDate(p.createdAt)}</td>
                    <td className={tdCls}>
                      <div className="flex flex-wrap gap-1.5">
                        <button onClick={() => setOpenId(openId === p._id ? null : p._id)} className="btn-outline px-2.5 py-1 text-xs">View</button>
                        <button onClick={() => act(p._id, "approve")} className="btn-primary px-2.5 py-1 text-xs">Approve</button>
                        <input
                          className="w-36 rounded-lg border border-line bg-card px-2 py-1 text-xs outline-none focus:border-ink"
                          placeholder="Rejection reason"
                          value={reasons[p._id] ?? ""}
                          onChange={(e) => setReasons((r) => ({ ...r, [p._id]: e.target.value }))}
                        />
                        <button onClick={() => act(p._id, "reject")} className="btn-outline px-2.5 py-1 text-xs">Reject</button>
                        <button onClick={() => act(p._id, "archive")} className="btn-outline px-2.5 py-1 text-xs">Archive</button>
                        <button onClick={() => remove(p._id)} className="btn-outline px-2.5 py-1 text-xs">Delete</button>
                      </div>
                    </td>
                  </tr>
                  {openId === p._id && (
                    <tr key={`${p._id}-detail`} className="border-b border-line bg-paper-2/60">
                      <td colSpan={6} className="px-4 py-3 text-sm text-ink-muted">
                        {p.shortDescription} · {p.description.slice(0, 220)} · File: {p.fileType}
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
          <span>Page {result.pagination.page} of {result.pagination.totalPages}</span>
          <button className="btn-outline px-3 py-1.5 text-xs" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
