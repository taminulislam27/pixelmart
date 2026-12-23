"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type { Category } from "@/lib/types";
import { FILE_TYPES, SORT_OPTIONS } from "@/lib/format";

export default function FilterPanel({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(params.get("minPrice") ?? "");
  const [max, setMax] = useState(params.get("maxPrice") ?? "");

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    next.delete("page"); // any filter change returns to page 1
    router.push(`/products${next.size ? `?${next}` : ""}`);
  }

  const hasFilters = ["category", "minPrice", "maxPrice", "rating", "fileType"].some((k) => params.get(k));
  const sel = "w-full rounded-[var(--radius-btn)] border border-line bg-card px-3 py-2.5 text-sm outline-none focus:border-ink";
  const label = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted";

  const panel = (
    <div className="space-y-5">
      <div>
        <label className={label} htmlFor="f-sort">Sort by</label>
        <select id="f-sort" className={sel} value={params.get("sort") ?? "newest"} onChange={(e) => update({ sort: e.target.value })}>
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="f-cat">Category</label>
        <select id="f-cat" className={sel} value={params.get("category") ?? ""} onChange={(e) => update({ category: e.target.value || null })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="f-type">File type</label>
        <select id="f-type" className={sel} value={params.get("fileType") ?? ""} onChange={(e) => update({ fileType: e.target.value || null })}>
          <option value="">Any file type</option>
          {FILE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="f-rating">Minimum rating</label>
        <select id="f-rating" className={sel} value={params.get("rating") ?? ""} onChange={(e) => update({ rating: e.target.value || null })}>
          <option value="">Any rating</option>
          {[4.5, 4, 3].map((r) => <option key={r} value={r}>{r}+ stars</option>)}
        </select>
      </div>
      <div>
        <span className={label}>Price (৳)</span>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); update({ minPrice: min || null, maxPrice: max || null }); }}
        >
          <input aria-label="Minimum price" inputMode="numeric" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} className={sel} />
          <span className="text-ink-muted">–</span>
          <input aria-label="Maximum price" inputMode="numeric" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} className={sel} />
          <button className="btn-primary px-3 py-2.5 text-sm">Go</button>
        </form>
      </div>
      {hasFilters && (
        <button
          onClick={() => {
            setMin(""); setMax("");
            update({ category: null, minPrice: null, maxPrice: null, rating: null, fileType: null });
          }}
          className="flex items-center gap-1.5 text-sm font-semibold text-accent-strong hover:underline"
        >
          <X size={14} /> Clear filters
        </button>
      )}
    </div>
  );

  return (
    <aside>
      <button onClick={() => setOpen((v) => !v)} className="btn-outline mb-4 flex w-full items-center justify-center gap-2 text-sm lg:hidden" aria-expanded={open}>
        <SlidersHorizontal size={16} /> {open ? "Hide filters" : "Filters & sorting"}
      </button>
      <div className={`${open ? "block" : "hidden"} rounded-[var(--radius-card)] border border-line bg-card p-5 lg:sticky lg:top-24 lg:block`}>{panel}</div>
    </aside>
  );
}
