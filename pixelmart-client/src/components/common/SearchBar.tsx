"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

/**
 * Reusable search. Submits to /products?search=...
 * With `keepFilters`, existing filters/sort stay in the URL and the page resets to 1.
 */
export default function SearchBar({
  defaultValue = "",
  placeholder = "Search templates, UI kits, creators, tools...",
  keepFilters = false,
}: {
  defaultValue?: string;
  placeholder?: string;
  keepFilters?: boolean;
}) {
  const router = useRouter();
  const current = useSearchParams();
  const [value, setValue] = useState(defaultValue);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(keepFilters ? current.toString() : "");
    params.delete("page");
    const q = value.trim();
    if (q) params.set("search", q);
    else params.delete("search");
    router.push(`/products${params.size ? `?${params}` : ""}`);
  }

  return (
    <form onSubmit={onSubmit} role="search" className="flex w-full overflow-hidden rounded-[var(--radius-btn)] border border-ink bg-card">
      <label htmlFor="site-search" className="sr-only">Search products</label>
      <div className="flex flex-1 items-center gap-2 px-3">
        <Search size={18} className="text-ink-muted" aria-hidden />
        <input
          id="site-search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent py-3 text-sm outline-none"
        />
      </div>
      <button className="border-l border-ink bg-accent px-5 text-sm font-semibold hover:brightness-95">Search</button>
    </form>
  );
}
