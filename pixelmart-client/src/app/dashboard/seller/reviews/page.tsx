"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Product, Review } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { inputCls, TableWrap, thCls, tdCls, EmptyState } from "@/components/dashboard/shared";
import Rating from "@/components/common/Rating";

export default function SellerReviewsPage() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("");

  useEffect(() => {
    apiFetch<{ data: Product[] }>("/api/seller/products")
      .then((r) => setProducts(r.data))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const qs = new URLSearchParams();
    if (productId) qs.set("productId", productId);
    if (rating) qs.set("rating", rating);
    apiFetch<{ data: Review[] }>(`/api/seller/reviews${qs.size ? `?${qs}` : ""}`)
      .then((r) => setReviews(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load reviews"));
  }, [productId, rating]);

  return (
    <div>
      <h1 className="section-title">Reviews</h1>
      <p className="section-sub mt-2">What buyers say about your products. Sellers cannot edit or delete reviews.</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <select className={`${inputCls} w-64`} value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>{p.name}</option>
          ))}
        </select>
        <select className={`${inputCls} w-40`} value={rating} onChange={(e) => setRating(e.target.value)}>
          <option value="">Any rating</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{n} stars</option>
          ))}
        </select>
      </div>

      <div className="mt-6">
        {!reviews ? (
          <p className="text-ink-muted">Loading reviews…</p>
        ) : reviews.length === 0 ? (
          <EmptyState>No reviews match yet.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Product</th>
                <th className={thCls}>Reviewer</th>
                <th className={thCls}>Rating</th>
                <th className={thCls}>Comment</th>
                <th className={thCls}>Date</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r._id} className="border-b border-line last:border-0">
                  <td className={tdCls}>{r.productName}</td>
                  <td className={tdCls}>{r.userName}</td>
                  <td className={tdCls}><Rating value={r.rating} /></td>
                  <td className={tdCls}>{r.comment}</td>
                  <td className={tdCls}>{formatDate(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
