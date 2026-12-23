"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { getCartIds } from "@/lib/cart";
import { useSession } from "@/lib/auth-client";
import { formatPrice } from "@/lib/format";
import { inputCls, EmptyState } from "@/components/dashboard/shared";

interface Preview {
  items: { productId: string; name: string; thumbnail: string; price: number; finalPrice: number }[];
  subtotal: number;
  discount: number;
  total: number;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const [preview, setPreview] = useState<Preview | null>(null);
  const [coupon, setCoupon] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [placing, setPlacing] = useState(false);

  async function loadPreview(code?: string) {
    const ids = getCartIds();
    if (!ids.length) {
      setPreview(null);
      setLoaded(true);
      return;
    }
    try {
      const r = await apiFetch<{ data: Preview }>("/api/orders/preview", {
        method: "POST",
        body: JSON.stringify({ productIds: ids, couponCode: code ?? coupon }),
      });
      setPreview(r.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load checkout summary");
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    let alive = true;
    const ids = getCartIds();
    if (!ids.length) {
      Promise.resolve().then(() => {
        if (alive) setLoaded(true);
      });
      return () => {
        alive = false;
      };
    }
    apiFetch<{ data: Preview }>("/api/orders/preview", {
      method: "POST",
      body: JSON.stringify({ productIds: ids, couponCode: "" }),
    })
      .then((r) => {
        if (alive) setPreview(r.data);
      })
      .catch((e) => {
        if (alive) toast.error(e instanceof Error ? e.message : "Could not load checkout summary");
      })
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  async function placeOrder() {
    setPlacing(true);
    try {
      const r = await apiFetch<{ data: { paymentUrl: string | null; orderId: string; tranId: string; free?: boolean } }>(
        "/api/orders/checkout",
        {
          method: "POST",
          body: JSON.stringify({ productIds: getCartIds(), couponCode: coupon }),
        }
      );
      // Cart is only cleared after a *paid* confirmation (payment result page),
      // so failed/cancelled attempts keep the buyer's items.
      if (r.data.free || !r.data.paymentUrl) {
        toast.success("Order completed — downloads unlocked!");
        router.push(`/payment/success?tran_id=${encodeURIComponent(r.data.tranId)}`);
        return;
      }
      toast.success("Order created — redirecting to secure payment…");
      window.location.href = r.data.paymentUrl;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Checkout failed");
      setPlacing(false);
    }
  }

  if (session && role && role !== "buyer") {
    return (
      <article className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="section-title">Checkout is for buyers</h1>
        <p className="section-sub mx-auto mt-3">
          Your account role is <strong>{role}</strong>. Only Buyer accounts can purchase products — sellers can review
          their earnings in the seller dashboard instead.
        </p>
        <Link href={`/dashboard/${role}`} className="btn-primary mt-6 inline-block">Go to your dashboard</Link>
      </article>
    );
  }

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="section-title">Checkout</h1>
      <p className="section-sub mt-2">Review your order. Payment is processed and verified by SSLCommerz on our server.</p>

      <div className="mt-8">
        {!loaded ? (
          <p className="text-ink-muted">Loading checkout…</p>
        ) : !preview || preview.items.length === 0 ? (
          <EmptyState>
            Your cart is empty. <Link href="/products" className="font-semibold text-accent-strong hover:underline">Browse products</Link>
          </EmptyState>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
            <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-card">
              {preview.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-4 p-4">
                  <Image src={i.thumbnail} alt="" width={80} height={60} unoptimized className="h-[60px] w-20 rounded-lg border border-line object-cover" />
                  <span className="flex-1 font-medium">{i.name}</span>
                  <span>
                    {formatPrice(i.finalPrice)}
                    {i.finalPrice < i.price && <span className="ml-2 text-sm text-ink-muted line-through">{formatPrice(i.price)}</span>}
                  </span>
                </li>
              ))}
            </ul>

            <aside className="h-fit rounded-[var(--radius-card)] border border-line bg-card p-6">
              <h2 className="font-display text-xl font-semibold">Order summary</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-ink-muted">Subtotal</dt><dd>{formatPrice(preview.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-muted">Discount</dt><dd>−{formatPrice(preview.discount)}</dd></div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                  <dt>Final amount</dt><dd className="font-display text-2xl">{formatPrice(preview.total)}</dd>
                </div>
              </dl>

              <div className="mt-5 flex gap-2">
                <input className={inputCls} placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
                <button type="button" onClick={() => loadPreview()} className="btn-outline shrink-0 text-sm">Apply</button>
              </div>

              <button onClick={placeOrder} disabled={placing} className="btn-primary mt-6 w-full disabled:opacity-60">
                {placing ? "Redirecting to payment…" : `Pay ${formatPrice(preview.total)} securely`}
              </button>
              <p className="mt-3 text-center text-xs text-ink-muted">
                Card / mobile banking via SSLCommerz. Downloads unlock after payment verification.
              </p>
            </aside>
          </div>
        )}
      </div>
    </article>
  );
}
