"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { inputCls } from "@/components/dashboard/shared";
import StarRatingInput from "@/components/common/StarRatingInput";

/** Buyers who purchased this product can submit one review (enforced server-side). */
export default function ReviewForm({ productId }: { productId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session) {
    return (
      <p className="mt-4 text-sm text-ink-muted">
        <Link href={`/login?next=${encodeURIComponent(`/products/${productId}`)}`} className="font-semibold text-accent-strong hover:underline">
          Log in as a buyer
        </Link>{" "}
        who purchased this product to write a review.
      </p>
    );
  }
  if (role !== "buyer") {
    return <p className="mt-4 text-sm text-ink-muted">Only buyers can submit reviews.</p>;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ productId, rating, comment }),
      });
      toast.success("Review published — thanks!");
      setComment("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-3 rounded-[var(--radius-card)] border border-line bg-card p-4">
      <h3 className="font-display text-lg font-semibold">Write a review</h3>
      <div>
        <span className="mb-1 block text-sm font-medium">Rating</span>
        <StarRatingInput value={rating} onChange={setRating} />
      </div>
      <label className="block text-sm font-medium">
        Comment
        <textarea
          className={inputCls}
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What did you like? Was the file as described?"
          required
        />
      </label>
      <button type="submit" disabled={submitting} className="btn-primary text-sm disabled:opacity-60">
        {submitting ? "Publishing…" : "Publish review"}
      </button>
    </form>
  );
}
