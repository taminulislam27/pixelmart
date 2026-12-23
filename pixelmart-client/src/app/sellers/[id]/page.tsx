import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { NotFoundError, getSeller } from "@/lib/public-api";
import ProductGrid from "@/components/products/ProductGrid";
import VerifiedBadge from "@/components/common/VerifiedBadge";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Creator profile" };

export default async function SellerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const seller = await getSeller(id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="flex flex-wrap items-center gap-5 rounded-[var(--radius-card)] border border-line bg-card p-6">
        {seller.image && <Image src={seller.image} alt="" width={88} height={88} unoptimized className="h-22 w-22 rounded-full object-cover" />}
        <div>
          <h1 className="section-title !text-3xl flex flex-wrap items-center gap-3">{seller.name} {seller.verified && <VerifiedBadge />}</h1>
          {seller.bio && <p className="section-sub mt-2">{seller.bio}</p>}
          <p className="mt-2 text-sm text-ink-muted">{seller.products.length} published products</p>
        </div>
      </header>
      <h2 className="mb-6 mt-12 font-display text-2xl font-semibold">Products</h2>
      {seller.products.length ? <ProductGrid products={seller.products} /> : <p className="text-ink-muted">No published products yet.</p>}
    </section>
  );
}
