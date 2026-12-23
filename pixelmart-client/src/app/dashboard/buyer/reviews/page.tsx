"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Review } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { inputCls, EmptyState } from "@/components/dashboard/shared";
import Rating from "@/components/common/Rating";
import StarRatingInput from "@/components/common/StarRatingInput";

interface MyReview extends Review {
  moderated?: boolean;
}

export default function BuyerReviewsPage() {
  const [reviews, setReviews] = useState<MyReview[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState(5);
  const [draftComment, setDraftComment] = useState("");

  async function load() {
    try {
      const r = await apiFetch<{ data: MyReview[] }>("/api/reviews/mine");
      setReviews(r.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load reviews");
    }
  }

  useEffect(() => {
    apiFetch<{ data: MyReview[] }>("/api/reviews/mine")
      .then((r) => setReviews(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load reviews"));
  }, []);

  async function save(id: string) {
    try {
      await apiFetch(`/api/reviews/${id}`, {
        method: "PUT",
        body: JSON.stringify({ rating: draftRating, comment: draftComment }),
      });
      toast.success("Review updated");
      setEditing(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this review?")) return;
    try {
      await apiFetch(`/api/reviews/${id}`, { method: "DELETE" });
      toast.success("Review deleted");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">My Reviews</h1>
      <p className="section-sub mt-2">Reviews you have written for products you purchased.</p>

      <div className="mt-6">
        {!reviews ? (
          <p className="text-ink-muted">Loading reviews…</p>
        ) : reviews.length === 0 ? (
          <EmptyState>
            No reviews yet. Buy a product and share your experience from its product page.
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {reviews.map((r) => (
              <li key={r._id} className="rounded-[var(--radius-card)] border border-line bg-card p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Link href={`/products/${r.productId}`} className="font-display text-lg font-semibold hover:text-accent-strong">
                    {r.productName}
                  </Link>
                  <span className="text-xs text-ink-muted">{formatDate(r.createdAt)}</span>
                  {r.moderated && (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Removed by admin</span>
                  )}
                </div>

                {editing === r._id ? (
                  <div className="mt-3 space-y-3">
                    <div>
                      <span className="mb-1 block text-sm font-medium">Rating</span>
                      <StarRatingInput value={draftRating} onChange={setDraftRating} />
                    </div>
                    <textarea className={inputCls} rows={3} value={draftComment} onChange={(e) => setDraftComment(e.target.value)} />
                    <div className="flex gap-2">
                      <button onClick={() => save(r._id)} className="btn-primary px-3 py-1.5 text-xs">Save</button>
                      <button onClick={() => setEditing(null)} className="btn-outline px-3 py-1.5 text-xs">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-2"><Rating value={r.rating} /></div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{r.comment}</p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => {
                          setEditing(r._id);
                          setDraftRating(r.rating);
                          setDraftComment(r.comment);
                        }}
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        Edit
                      </button>
                      <button onClick={() => remove(r._id)} className="btn-outline px-3 py-1.5 text-xs">
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
