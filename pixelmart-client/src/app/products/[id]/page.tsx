import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { FileText, HardDrive, CalendarClock, Tag, ShieldCheck } from "lucide-react";
import { NotFoundError, getProduct, getProductReviews } from "@/lib/public-api";
import { formatDate, formatFileSize, formatPrice } from "@/lib/format";
import ProductGallery from "@/components/products/ProductGallery";
import BuyBox from "@/components/products/BuyBox";
import ReviewForm from "@/components/products/ReviewForm";
import AiRecommendations from "@/components/ai/AiRecommendations";
import Rating from "@/components/common/Rating";
import VerifiedBadge from "@/components/common/VerifiedBadge";

export const dynamic = "force-dynamic";

async function load(id: string) {
  try {
    return await getProduct(id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const p = await getProduct(id);
    return { title: p.name, description: p.shortDescription };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reviewsPage?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const reviewsPage = Math.max(1, Number.parseInt(sp.reviewsPage ?? "1", 10) || 1);
  const product = await load(id);
  const { data: reviews, pagination } = await getProductReviews(id, reviewsPage);
  const hasDiscount = product.discountPrice !== null && product.discountPrice < product.price;
  const save = hasDiscount ? Math.round(((product.price - product.finalPrice) / product.price) * 100) : 0;

  const facts = [
    { icon: FileText, label: "File type", value: product.fileType },
    { icon: HardDrive, label: "File size", value: formatFileSize(product.fileSize) },
    { icon: CalendarClock, label: "Last updated", value: formatDate(product.updatedAt) },
  ];

  return (
    <article className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-muted">
        <Link href="/products" className="hover:text-ink">Explore</Link> / <Link href={`/products?category=${product.categorySlug}`} className="hover:text-ink">{product.category}</Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery images={[product.thumbnail, ...product.previews]} name={product.name} />

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">{product.category}</p>
          <h1 className="section-title mt-2">{product.name}</h1>
          <p className="section-sub mt-3">{product.shortDescription}</p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Rating value={product.ratingAvg} count={product.ratingCount} size={16} />
            <span className="text-sm text-ink-muted">{product.totalSales} sales</span>
          </div>

          <div className="mt-6 flex items-end gap-3">
            <span className="font-display text-4xl font-semibold">{formatPrice(product.finalPrice)}</span>
            {hasDiscount && (
              <>
                <span className="pb-1 text-lg text-ink-muted line-through">{formatPrice(product.price)}</span>
                <span className="mb-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent-strong">Save {save}%</span>
              </>
            )}
          </div>

          <BuyBox productId={product._id} />

          <p className="mt-4 flex items-center gap-2 text-sm text-ink-muted">
            <ShieldCheck size={16} className="text-success" /> Secure payment. Instant download after purchase.
          </p>

          {product.seller && (
            <Link href={`/sellers/${product.seller.id}`} className="mt-8 flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-card p-4 hover:border-ink">
              {product.seller.image ? (
                <Image src={product.seller.image} alt="" width={44} height={44} unoptimized className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <span className="h-11 w-11 rounded-full bg-paper-2" />
              )}
              <div>
                <p className="text-xs text-ink-muted">Sold by</p>
                <p className="flex items-center gap-2 font-semibold">{product.seller.name} {product.seller.verified && <VerifiedBadge />}</p>
              </div>
              <span className="ml-auto text-sm font-semibold text-accent-strong">View profile</span>
            </Link>
          )}

          <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-line bg-card p-3">
                <dt className="flex items-center gap-1.5 text-xs text-ink-muted"><Icon size={14} /> {label}</dt>
                <dd className="mt-1 text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <section className="mt-14 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-display text-2xl font-semibold">About this product</h2>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-ink-muted">{product.description}</p>
          {product.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Tag size={16} className="text-ink-muted" />
              {product.tags.map((t) => (
                <Link key={t} href={`/products?search=${encodeURIComponent(t)}`} className="rounded-full border border-line bg-card px-3 py-1 text-xs font-medium hover:border-ink">
                  {t}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div id="reviews">
          <h2 className="font-display text-2xl font-semibold">Verified reviews <span className="text-ink-muted">({pagination.total})</span></h2>
          <ReviewForm productId={product._id} />
          {reviews.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">No reviews yet. Buyers who purchase this product can leave the first one.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {reviews.map((r) => (
                <li key={r._id} className="rounded-[var(--radius-card)] border border-line bg-card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {r.userImage && <Image src={r.userImage} alt="" width={32} height={32} unoptimized className="h-8 w-8 rounded-full object-cover" />}
                      <span className="text-sm font-semibold">{r.userName}</span>
                    </div>
                    <Rating value={r.rating} />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{r.comment}</p>
                  <p className="mt-2 text-xs text-ink-muted">{formatDate(r.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
          {pagination.totalPages > 1 && (
            <div className="mt-5 flex items-center gap-3 text-sm">
              {pagination.page > 1 && (
                <Link href={`/products/${product._id}?reviewsPage=${pagination.page - 1}#reviews`} className="btn-outline px-3 py-1.5 text-xs">
                  ← Prev reviews
                </Link>
              )}
              <span className="text-ink-muted">Page {pagination.page} of {pagination.totalPages}</span>
              {pagination.page < pagination.totalPages && (
                <Link href={`/products/${product._id}?reviewsPage=${pagination.page + 1}#reviews`} className="btn-outline px-3 py-1.5 text-xs">
                  Next reviews →
                </Link>
              )}
            </div>
          )}
        </div>
      </section>

      <AiRecommendations productId={product._id} />
    </article>
  );
}
