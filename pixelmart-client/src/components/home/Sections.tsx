import Link from "next/link";
import Image from "next/image";
import { Lock, Zap, Wallet, Eye, Search, CreditCard, Download, Upload, ArrowRight } from "lucide-react";
import type { Category, Creator, Product, Review } from "@/lib/types";
import SectionHeader from "@/components/common/SectionHeader";
import Reveal from "@/components/common/Reveal";
import Rating from "@/components/common/Rating";
import VerifiedBadge from "@/components/common/VerifiedBadge";
import ProductGrid from "@/components/products/ProductGrid";
import { formatDate } from "@/lib/format";

const wrap = "mx-auto max-w-7xl px-4 py-16 sm:px-6";

export function ProductSection({ eyebrow, title, subtitle, products, href }: { eyebrow: string; title: string; subtitle?: string; products: Product[]; href?: string }) {
  if (!products.length) return null;
  return (
    <section className={wrap}>
      <Reveal><SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} href={href ?? "/products"} /></Reveal>
      <ProductGrid products={products} />
    </section>
  );
}

export function CategoryStrip({ categories }: { categories: Category[] }) {
  return (
    <section className={`${wrap} !py-10`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="mr-2 text-sm font-semibold text-ink-muted">Browse by category</span>
        {categories.map((c) => (
          <Link key={c.slug} href={`/products?category=${c.slug}`} className="rounded-full border border-ink bg-card px-4 py-1.5 text-sm font-medium transition hover:-translate-y-0.5 hover:bg-accent">
            {c.name}
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Creators({ creators }: { creators: Creator[] }) {
  if (!creators.length) return null;
  return (
    <section className="border-y border-line bg-paper-2">
      <div className={wrap}>
        <Reveal><SectionHeader eyebrow="Meet the makers" title="Featured creators" subtitle="Independent designers and developers behind the best-loved products." /></Reveal>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-6">
          {creators.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.05} className="h-full">
              <Link href={`/sellers/${c.id}`} className="flex h-full flex-col items-center rounded-[var(--radius-card)] border border-line bg-card p-5 text-center transition hover:-translate-y-1 hover:border-ink">
                {c.image ? (
                  <Image src={c.image} alt="" width={72} height={72} unoptimized className="h-[72px] w-[72px] rounded-full border border-line object-cover" />
                ) : <span className="h-[72px] w-[72px] rounded-full bg-paper-2" />}
                <p className="mt-3 line-clamp-1 font-display text-base font-semibold">{c.name}</p>
                <div className="mt-1 h-5">{c.verified && <VerifiedBadge />}</div>
                <p className="mt-1 text-xs text-ink-muted">{c.productCount} {c.productCount === 1 ? "product" : "products"}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const reasons = [
  { icon: Lock, title: "Secure purchases", body: "Payments are initiated and verified on our server, and files never touch a public link." },
  { icon: Zap, title: "Instant downloads", body: "Pay once and download straight from your dashboard with short-lived, private links." },
  { icon: Wallet, title: "Creator-friendly", body: "Sellers keep 90% of every sale and get clear sales and earnings reports." },
  { icon: Eye, title: "Transparent details", body: "File type, size, update dates and verified buyer reviews are shown before you buy." },
];

export function WhyChoose() {
  return (
    <section className={wrap}>
      <Reveal><SectionHeader eyebrow="Why PixelMart" title="Built for buyers and creators" /></Reveal>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {reasons.map(({ icon: Icon, title, body }, i) => (
          <Reveal key={title} delay={i * 0.06} className="h-full">
            <div className="h-full rounded-[var(--radius-card)] border border-line bg-card p-6">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft"><Icon size={20} className="text-accent-strong" /></span>
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function CustomerReviews({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) return null;
  return (
    <section className="border-y border-line bg-paper-2">
      <div className={wrap}>
        <Reveal><SectionHeader eyebrow="Loved by buyers" title="What customers say" /></Reveal>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {reviews.map((r, i) => (
            <Reveal key={r._id} delay={i * 0.06} className="h-full">
              <figure className="flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-card p-5">
                <Rating value={r.rating} size={16} />
                <blockquote className="mt-3 line-clamp-4 flex-1 text-sm leading-relaxed">&ldquo;{r.comment}&rdquo;</blockquote>
                <figcaption className="mt-4 border-t border-line pt-3 text-sm">
                  <span className="font-semibold">{r.userName}</span>
                  <Link href={`/products/${r.productId}`} className="mt-0.5 block line-clamp-1 text-xs text-accent-strong hover:underline">{r.productName}</Link>
                  <span className="text-xs text-ink-muted">{formatDate(r.createdAt)}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  { icon: Search, title: "Discover", body: "Search or filter by category, price, rating and file type." },
  { icon: CreditCard, title: "Purchase", body: "Check out securely. We verify every payment server-side." },
  { icon: Download, title: "Download", body: "Get your files instantly from your buyer dashboard." },
  { icon: Upload, title: "Or sell your own", body: "Apply as a seller, upload products and track your earnings." },
];

export function HowItWorks() {
  return (
    <section className={wrap}>
      <Reveal><SectionHeader eyebrow="How it works" title="From idea to download in minutes" /></Reveal>
      <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, body }, i) => (
          <Reveal key={title} delay={i * 0.06} className="h-full">
            <li className="relative h-full rounded-[var(--radius-card)] border border-line bg-card p-6">
              <span className="absolute right-5 top-4 font-display text-4xl font-semibold text-line">{i + 1}</span>
              <Icon size={22} className="text-accent-strong" />
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

export function SellerCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <Reveal>
        <div className="flex flex-col items-start justify-between gap-6 rounded-[var(--radius-card)] border border-ink bg-ink p-8 text-paper md:flex-row md:items-center md:p-12">
          <div>
            <h2 className="font-display text-3xl font-semibold">Turn your skills into income</h2>
            <p className="mt-2 max-w-xl text-paper/70">Apply to become a seller, upload your work and keep 90% of every sale.</p>
          </div>
          <Link href="/become-a-seller" className="inline-flex items-center gap-2 rounded-[var(--radius-btn)] border border-paper bg-accent px-6 py-3 font-semibold text-ink transition hover:-translate-y-0.5">
            Become a Seller <ArrowRight size={16} />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
