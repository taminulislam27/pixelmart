import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">About PixelMart</p>
      <h1 className="section-title mt-2">Built for creators, priced for everyone.</h1>
      <p className="section-sub mt-4">
        PixelMart is a multi-vendor marketplace for digital products — website templates, UI kits,
        source-code packages, graphics, illustrations, e-books and presentation templates — made by
        independent creators around the world.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {[
          {
            title: "For buyers",
            text: "Discover approved, reviewed digital assets, pay securely, and download instantly after purchase — no waiting, no watermarked previews.",
          },
          {
            title: "For creators",
            text: "Publish once, sell forever. Sellers keep 90% of every sale, track earnings in a live dashboard, and manage their catalogue without code.",
          },
          {
            title: "For trust",
            text: "Every product is reviewed before it goes on sale, payments are verified server-side, and product files are delivered through private, expiring links.",
          },
        ].map((c) => (
          <div key={c.title} className="rounded-[var(--radius-card)] border border-line bg-card p-6">
            <h2 className="font-display text-lg font-semibold">{c.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{c.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-10 leading-relaxed text-ink-muted">
        Whether you are launching a startup, refreshing a portfolio, or teaching a class, PixelMart
        helps you start from professionally made assets instead of a blank canvas — while paying the
        people who made them fairly.
      </p>
    </article>
  );
}
