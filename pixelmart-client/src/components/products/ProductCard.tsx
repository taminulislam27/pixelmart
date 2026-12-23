"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeftRight, Heart } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import Rating from "@/components/common/Rating";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { getWishlistIds, invalidateWishlist } from "@/lib/wishlist";
import { getCompareIds, toggleCompare, compareEvent } from "@/lib/compare";

export default function ProductCard({ product: p }: { product: Product }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [saved, setSaved] = useState(false);
  const [comparing, setComparing] = useState(false);
  const hasDiscount = p.discountPrice !== null && p.discountPrice < p.price;

  const role = (session?.user as { role?: string } | undefined)?.role;

  useEffect(() => {
    let alive = true;
    if (role === "buyer") {
      getWishlistIds()
        .then((ids) => {
          if (alive) setSaved(ids.includes(p._id));
        })
        .catch(() => undefined);
    }
    const onCompare = () => setComparing(getCompareIds().includes(p._id));
    onCompare();
    window.addEventListener(compareEvent, onCompare);
    const onWishlist = () => {
      if (role === "buyer") {
        getWishlistIds().then((ids) => {
          if (alive) setSaved(ids.includes(p._id));
        });
      }
    };
    window.addEventListener("pm-wishlist-changed", onWishlist);
    return () => {
      alive = false;
      window.removeEventListener(compareEvent, onCompare);
      window.removeEventListener("pm-wishlist-changed", onWishlist);
    };
  }, [role, p._id]);

  async function toggleWishlist() {
    if (!session) {
      router.push(`/login?next=${encodeURIComponent(`/products/${p._id}`)}`);
      return;
    }
    if (role !== "buyer") {
      toast.info("Wishlists are available for buyer accounts.");
      return;
    }
    try {
      if (saved) {
        await apiFetch(`/api/me/wishlist/${p._id}`, { method: "DELETE" });
        setSaved(false);
        toast.success("Removed from wishlist");
      } else {
        await apiFetch("/api/me/wishlist", { method: "POST", body: JSON.stringify({ productId: p._id }) });
        setSaved(true);
        toast.success("Saved to wishlist");
      }
      invalidateWishlist();
      window.dispatchEvent(new Event("pm-wishlist-changed"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Wishlist update failed");
    }
  }

  function toggleCompareAction() {
    const r = toggleCompare(p._id);
    if (!r.ok) return toast.error(r.message);
    setComparing(getCompareIds().includes(p._id));
    toast.success(r.message);
  }
  return (
    <motion.article whileHover={{ y: -4 }} transition={{ duration: 0.2 }} className="product-card overflow-hidden">
      <Link href={`/products/${p._id}`} className="relative block aspect-[4/3] overflow-hidden bg-paper-2">
        <Image
          src={p.thumbnail}
          alt={p.name}
          fill
          unoptimized
          sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full border border-ink bg-card px-2.5 py-0.5 text-xs font-semibold">
          {p.fileType}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-accent-strong">{p.category}</p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.75rem] font-display text-lg font-semibold leading-snug">{p.name}</h3>
        <p className="mt-1 text-sm text-ink-muted">by {p.sellerName}</p>

        <div className="mt-3 flex items-center justify-between">
          <Rating value={p.ratingAvg} count={p.ratingCount} />
          <div className="text-right">
            <span className="text-lg font-bold">{formatPrice(p.finalPrice)}</span>
            {hasDiscount && <span className="ml-2 text-sm text-ink-muted line-through">{formatPrice(p.price)}</span>}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={toggleWishlist}
            className={`btn-outline inline-flex flex-1 items-center justify-center gap-1.5 px-2 py-1.5 text-xs ${saved ? "bg-accent-soft" : ""}`}
            aria-pressed={saved}
          >
            <Heart size={13} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : "Wishlist"}
          </button>
          <button
            onClick={toggleCompareAction}
            className={`btn-outline inline-flex flex-1 items-center justify-center gap-1.5 px-2 py-1.5 text-xs ${comparing ? "bg-accent-soft" : ""}`}
            aria-pressed={comparing}
          >
            <ArrowLeftRight size={13} /> {comparing ? "Comparing" : "Compare"}
          </button>
        </div>

        <Link href={`/products/${p._id}`} className="btn-outline mt-2 text-center text-sm">
          View Details
        </Link>
      </div>
    </motion.article>
  );
}
