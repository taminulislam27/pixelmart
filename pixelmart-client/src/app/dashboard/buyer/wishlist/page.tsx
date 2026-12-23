"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Product } from "@/lib/types";
import { EmptyState } from "@/components/dashboard/shared";
import ProductCard from "@/components/products/ProductCard";
import { invalidateWishlist } from "@/lib/wishlist";

export default function WishlistPage() {
  const [items, setItems] = useState<Product[] | null>(null);

  useEffect(() => {
    apiFetch<{ data: Product[] }>("/api/me/wishlist")
      .then((r) => setItems(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load wishlist"));
  }, []);

  async function remove(id: string) {
    try {
      await apiFetch(`/api/me/wishlist/${id}`, { method: "DELETE" });
      setItems((prev) => (prev ?? []).filter((p) => p._id !== id));
      invalidateWishlist();
      window.dispatchEvent(new Event("pm-wishlist-changed"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Remove failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">Wishlist</h1>
      <p className="section-sub mt-2">Products you saved for later.</p>
      <div className="mt-6">
        {!items ? (
          <p className="text-ink-muted">Loading wishlist…</p>
        ) : items.length === 0 ? (
          <EmptyState>
            Nothing saved yet. Tap the heart on any product card to save it here.
          </EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((p) => (
              <div key={p._id} className="relative">
                <ProductCard product={p} />
                <button
                  onClick={() => remove(p._id)}
                  aria-label={`Remove ${p.name} from wishlist`}
                  className="absolute right-3 top-3 z-10 rounded-full border border-ink bg-card p-1.5 hover:bg-paper-2"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="mt-6 text-sm text-ink-muted">
          <Link href="/products" className="font-semibold text-accent-strong hover:underline">Browse more products</Link>
        </p>
      </div>
    </div>
  );
}
