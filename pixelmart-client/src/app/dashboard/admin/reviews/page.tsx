"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Review } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { TableWrap, thCls, tdCls, EmptyState } from "@/components/dashboard/shared";
import Rating from "@/components/common/Rating";

interface AdminReview extends Review { moderated?: boolean; moderationReason?: string }
interface Paged { data: AdminReview[]; pagination: { total: number; page: number; totalPages: number } }

export default function AdminReviewsPage() {
  const [result, setResult] = useState<Paged | null>(null);
  const [page, setPage] = useState(1);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  useEffect(() => {
    apiFetch<Paged>(`/api/admin/reviews?page=${page}&limit=20`)
      .then(setResult)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load reviews"));
  }, [page]);

  async function remove(id: string) {
    const reason = reasons[id]?.trim();
    if (!reason) {
      toast.error("Enter a moderation reason first");
      return;
    }
    try {
      await apiFetch(`/api/admin/reviews/${id}`, { method: "DELETE", body: JSON.stringify({ reason }) });
      toast.success("Review removed");
      setResult(await apiFetch<Paged>(`/api/admin/reviews?page=${page}&limit=20`));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Remove failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">Review Management</h1>
      <p className="section-sub mt-2">Remove reviews that break platform rules — a reason is required and recorded.</p>

      <div className="mt-6">
        {!result ? (
          <p className="text-ink-muted">Loading reviews…</p>
        ) : result.data.length === 0 ? (
          <EmptyState>No reviews yet.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Reviewer</th>
                <th className={thCls}>Product</th>
                <th className={thCls}>Rating</th>
                <th className={thCls}>Comment</th>
                <th className={thCls}>Date</th>
                <th className={thCls}>Action</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((r) => (
                <tr key={r._id} className={`border-b border-line last:border-0 ${r.moderated ? "opacity-60" : ""}`}>
                  <td className={tdCls}>{r.userName}</td>
                  <td className={tdCls}>{r.productName}</td>
                  <td className={tdCls}><Rating value={r.rating} /></td>
                  <td className={tdCls}>
                    {r.comment}
                    {r.moderated && <span className="block text-xs text-red-700">Removed: {r.moderationReason}</span>}
                  </td>
                  <td className={tdCls}>{formatDate(r.createdAt)}</td>
                  <td className={tdCls}>
                    {!r.moderated && (
                      <div className="flex gap-1.5">
                        <input
                          className="w-36 rounded-lg border border-line bg-card px-2 py-1 text-xs outline-none focus:border-ink"
                          placeholder="Moderation reason"
                          value={reasons[r._id] ?? ""}
                          onChange={(e) => setReasons((p) => ({ ...p, [r._id]: e.target.value }))}
                        />
                        <button onClick={() => remove(r._id)} className="btn-outline px-2.5 py-1 text-xs">Remove</button>
                      </div>
                    )}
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
