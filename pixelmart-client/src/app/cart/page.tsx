"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getCartIds, removeFromCart, setCart, cartEvent } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { EmptyState } from "@/components/dashboard/shared";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function CartPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const ids = getCartIds();
    if (!ids.length) {
      setItems([]);
      setLoading(false);
      return;
    }
    const results = await Promise.all(
      ids.map((id) =>
        fetch(`${API}/api/products/${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((r) => r?.data as Product | undefined)
          .catch(() => undefined)
      )
    );
    const found = results.filter(Boolean) as Product[];
    // Prune items that disappeared (deleted/unapproved/blocked seller) so checkout can't deadlock on them.
    if (found.length !== ids.length) {
      setCart(found.map((p) => p._id));
      toast.warning("Some cart items are no longer available and were removed.");
    }
    setItems(found);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    const ids = getCartIds();
    Promise.all(
      ids.map((id) =>
        fetch(`${API}/api/products/${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((r) => r?.data as Product | undefined)
          .catch(() => undefined)
      )
    ).then((results) => {
      if (!alive) return;
      setItems(results.filter(Boolean) as Product[]);
      setLoading(false);
    });
    const rerun = () => load();
    window.addEventListener(cartEvent, rerun);
    return () => {
      alive = false;
      window.removeEventListener(cartEvent, rerun);
    };
  }, [load]);

  const subtotal = items.reduce((s, p) => s + p.finalPrice, 0);

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="section-title">Your cart</h1>
      <p className="section-sub mt-2">Digital products unlock instantly after verified payment.</p>

      <div className="mt-8">
        {loading ? (
          <p className="text-ink-muted">Loading cart…</p>
        ) : items.length === 0 ? (
          <EmptyState>
            Your cart is empty. <Link href="/products" className="font-semibold text-accent-strong hover:underline">Explore products</Link>
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-card">
              {items.map((p) => (
                <li key={p._id} className="flex items-center gap-4 p-4">
                  <Image src={p.thumbnail} alt="" width={80} height={60} unoptimized className="h-[60px] w-20 rounded-lg border border-line object-cover" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/products/${p._id}`} className="truncate font-display font-semibold hover:text-accent-strong">
                      {p.name}
                    </Link>
                    <p className="text-sm text-ink-muted">
                      {formatPrice(p.finalPrice)}
                      {p.discountPrice !== null && p.discountPrice < p.price && (
                        <span className="ml-2 line-through">{formatPrice(p.price)}</span>
                      )}
                    </p>
                  </div>
                  <button
                    aria-label={`Remove ${p.name}`}
                    onClick={() => {
                      removeFromCart(p._id);
                      toast.success("Removed from cart");
                    }}
                    className="rounded-lg border border-line p-2 hover:bg-paper-2"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <p className="text-lg">
                Subtotal: <span className="font-display text-2xl font-semibold">{formatPrice(subtotal)}</span>
              </p>
              <Link href="/checkout" className="btn-primary ml-auto">Proceed to checkout</Link>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
