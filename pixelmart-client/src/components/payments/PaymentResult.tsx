"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Ban, Loader2, Download } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { clearCart } from "@/lib/cart";
import { downloadProduct } from "@/lib/download";
import type { Order } from "@/lib/types";
import { formatPrice } from "@/lib/format";

function Result({ variant }: { variant: "success" | "failed" | "cancelled" }) {
  const params = useSearchParams();
  const tranId = params.get("tran_id") ?? params.get("tranId") ?? "";
  const [order, setOrder] = useState<Order | null>(null);
  const [checking, setChecking] = useState(variant === "success" && Boolean(tranId));

  useEffect(() => {
    if (!tranId) return;
    let cancelled = false;
    (async () => {
      if (variant === "success") {
        // Ask the server to verify with the gateway (idempotent if the callback already paid).
        try {
          await apiFetch("/api/payments/verify", { method: "POST", body: JSON.stringify({ tranId }) });
        } catch {
          // Callback may still be landing; the status fetch below is the source of truth.
        }
      }
      try {
        const r = await apiFetch<{ data: Order }>(`/api/orders/by-tran/${encodeURIComponent(tranId)}`);
        if (!cancelled) {
          setOrder(r.data);
          if (r.data.paymentStatus === "paid") clearCart(); // cart is kept until payment is confirmed paid
        }
      } catch {
        if (!cancelled && variant === "success") toast.error("Could not confirm payment status yet");
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tranId, variant]);

  const copy = {
    success: {
      icon: <CheckCircle2 size={44} className="text-success" />,
      title: "Payment successful",
      text: "Your payment was verified by our server. Your downloads are unlocked below and in My Purchases.",
    },
    failed: {
      icon: <XCircle size={44} className="text-danger" />,
      title: "Payment failed",
      text: "The payment did not complete or could not be verified. No charge was confirmed — please try again.",
    },
    cancelled: {
      icon: <Ban size={44} className="text-warning" />,
      title: "Payment cancelled",
      text: "You cancelled before completing payment. Your cart items are still available to buy again.",
    },
  }[variant];

  const paid = order?.paymentStatus === "paid";

  return (
    <article className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <div className="flex justify-center">{copy.icon}</div>
      <h1 className="section-title mt-4">{copy.title}</h1>
      <p className="section-sub mx-auto mt-3">{copy.text}</p>

      {checking ? (
        <p className="mt-8 inline-flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 size={16} className="animate-spin" /> Verifying payment with the gateway…
        </p>
      ) : order ? (
        <div className="mt-8 rounded-[var(--radius-card)] border border-line bg-card p-6 text-left">
          <p className="text-sm">
            <span className="text-ink-muted">Transaction:</span> <span className="font-mono">{order.transactionId}</span>
          </p>
          <p className="mt-1 text-sm">
            <span className="text-ink-muted">Amount:</span> {formatPrice(order.total)} ·{" "}
            <span className="capitalize">{order.paymentStatus}</span>
          </p>
          <ul className="mt-4 divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.productId} className="flex items-center gap-3 py-3 text-sm">
                <span className="flex-1 font-medium">{i.productName}</span>
                <span className="text-ink-muted">{formatPrice(i.price)}</span>
                {paid && (
                  <button onClick={() => downloadProduct(i.productId)} className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
                    <Download size={13} /> Download
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/dashboard/buyer/purchases" className="btn-primary">My Purchases</Link>
        <Link href="/products" className="btn-outline">Continue shopping</Link>
        {variant !== "success" && <Link href="/cart" className="btn-outline">Back to cart</Link>}
      </div>
    </article>
  );
}

export default function PaymentResult({ variant }: { variant: "success" | "failed" | "cancelled" }) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-ink-muted">Loading…</p>}>
      <Result variant={variant} />
    </Suspense>
  );
}
