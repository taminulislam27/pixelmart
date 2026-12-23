"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import type { Product } from "@/lib/types";
import SearchBar from "@/components/common/SearchBar";

const tilt = ["-rotate-3", "rotate-2", "rotate-3", "-rotate-2"];

export default function Hero({ samples, categories }: { samples: Product[]; categories: { name: string; slug: string }[] }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Digital product marketplace</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Find the creative assets your next project is missing.
          </h1>
          <p className="section-sub mt-5 text-lg">
            Templates, UI kits, source code, illustrations and e-books from independent creators. Buy once, download securely, ship faster.
          </p>
          <div className="mt-8 max-w-xl"><SearchBar /></div>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.slice(0, 5).map((c) => (
              <Link key={c.slug} href={`/products?category=${c.slug}`} className="rounded-full border border-line bg-card px-3 py-1 text-xs font-medium hover:border-ink">
                {c.name}
              </Link>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary">Explore Products</Link>
            <Link href="/become-a-seller" className="btn-outline">Become a Seller</Link>
          </div>
        </motion.div>

        {/* Visual preview of different asset types: one real product per category */}
        <div className="relative mx-auto grid w-full max-w-lg grid-cols-2 gap-4" aria-label="Preview of asset types">
          {samples.slice(0, 4).map((p, i) => (
            <motion.div
              key={p._id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: [0, -6, 0] }}
              transition={{ opacity: { delay: 0.2 + i * 0.1 }, y: { duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 } }}
              className={`${tilt[i]} ${i % 2 ? "mt-8" : ""}`}
            >
              <Link href={`/products/${p._id}`} className="block overflow-hidden rounded-[var(--radius-card)] border border-ink bg-card shadow-[4px_4px_0_var(--ink)]">
                <div className="relative aspect-[4/3]">
                  <Image src={p.thumbnail} alt={p.name} fill unoptimized sizes="240px" className="object-cover" />
                </div>
                <div className="flex items-center justify-between px-3 py-2 text-xs font-semibold">
                  <span className="truncate">{p.category}</span>
                  <span className="ml-2 rounded-full bg-accent px-2 py-0.5">{p.fileType}</span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
