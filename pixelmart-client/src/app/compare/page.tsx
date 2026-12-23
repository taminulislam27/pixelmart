"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { X } from "lucide-react";
import { toast } from "sonner";
import { getCompareIds, toggleCompare } from "@/lib/compare";
import { formatFileSize, formatPrice, formatDate } from "@/lib/format";
import type { Product } from "@/lib/types";
import Rating from "@/components/common/Rating";
import { EmptyState } from "@/components/dashboard/shared";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function ComparePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const ids = getCompareIds();
    Promise.all(
      ids.map((id) =>
        fetch(`${API}/api/products/${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((r) => r?.data as Product | undefined)
          .catch(() => undefined)
      )
    ).then((results) => {
      if (!alive) return;
      setProducts(results.filter(Boolean) as Product[]);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (loading) return <p className="mx-auto max-w-5xl px-4 py-16 text-ink-muted sm:px-6">Loading comparison…</p>;

  if (products.length === 0) {
    return (
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState>
          Nothing to compare yet. Use the <strong>Compare</strong> button on product cards (up to 3 products), then come back here.
        </EmptyState>
      </article>
    );
  }

  const rows: { label: string; render: (p: Product) => React.ReactNode }[] = [
    { label: "Price", render: (p) => <span className="font-semibold">{formatPrice(p.finalPrice)}</span> },
    { label: "Regular price", render: (p) => formatPrice(p.price) },
    { label: "Discount", render: (p) => (p.discountPrice !== null && p.discountPrice < p.price ? `Save ${formatPrice(p.price - p.finalPrice)}` : "—") },
    { label: "Category", render: (p) => p.category },
    { label: "Seller", render: (p) => p.sellerName },
    { label: "Rating", render: (p) => <Rating value={p.ratingAvg} count={p.ratingCount} /> },
    { label: "Sales", render: (p) => p.totalSales },
    { label: "File type", render: (p) => p.fileType },
    { label: "File size", render: (p) => formatFileSize(p.fileSize) },
    { label: "Last updated", render: (p) => formatDate(p.updatedAt) },
    { label: "Tags", render: (p) => p.tags.join(", ") || "—" },
  ];

  return (
    <article className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="section-title">Compare products</h1>
      <p className="section-sub mt-2">Side-by-side price, category, file type, ratings and more.</p>

      <div className="mt-8 overflow-x-auto rounded-[var(--radius-card)] border border-line bg-card">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr className="border-b border-line">
              <th className="w-40 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted"></th>
              {products.map((p) => (
                <th key={p._id} className="px-4 py-4 text-left align-top">
                  <div className="relative">
                    <button
                      aria-label={`Remove ${p.name}`}
                      onClick={() => {
                        const r = toggleCompare(p._id);
                        if (!r.ok) {
                          toast.error(r.message);
                          return;
                        }
                        setProducts((prev) => prev.filter((x) => x._id !== p._id));
                      }}
                      className="absolute right-0 top-0 rounded-full border border-line bg-card p-1 hover:bg-paper-2"
                    >
                      <X size={13} />
                    </button>
                    <Image src={p.thumbnail} alt="" width={160} height={96} unoptimized className="h-24 w-40 rounded-lg border border-line object-cover" />
                    <Link href={`/products/${p._id}`} className="mt-2 block font-display text-base font-semibold leading-snug hover:text-accent-strong">
                      {p.name}
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-line last:border-0">
                <td className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">{row.label}</td>
                {products.map((p) => (
                  <td key={p._id} className="px-4 py-3 text-sm">{row.render(p)}</td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="px-4 py-3"></td>
              {products.map((p) => (
                <td key={p._id} className="px-4 py-3">
                  <Link href={`/products/${p._id}`} className="btn-primary inline-block px-4 py-2 text-xs">View details</Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  );
}
