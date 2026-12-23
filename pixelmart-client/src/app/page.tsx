import Link from "next/link";

export default function HomePage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-accent-strong">
        Digital product marketplace
      </p>
      <h1 className="section-title mt-3 max-w-3xl">
        Templates, UI kits and source code from creators you can trust.
      </h1>
      <p className="section-sub mt-4">
        Phase 0 scaffold is running. The real hero, search and sections land in Phase 2.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/products" className="btn-primary">
          Explore Products
        </Link>
        <Link href="/become-a-seller" className="btn-outline">
          Become a Seller
        </Link>
      </div>
    </section>
  );
}
