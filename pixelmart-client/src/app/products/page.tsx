import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { getCategories, getProducts } from "@/lib/public-api";
import ProductGrid from "@/components/products/ProductGrid";
import FilterPanel from "@/components/products/FilterPanel";
import Pagination from "@/components/products/Pagination";
import SearchBar from "@/components/common/SearchBar";

export const metadata: Metadata = { title: "Explore Products" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ExplorePage({ searchParams }: { searchParams: Promise<SP> }) {
  const raw = await searchParams;
  const q = {
    search: first(raw.search), category: first(raw.category), minPrice: first(raw.minPrice), maxPrice: first(raw.maxPrice),
    rating: first(raw.rating), fileType: first(raw.fileType), sort: first(raw.sort), page: first(raw.page),
  };
  const [categories, result] = await Promise.all([getCategories(), getProducts({ ...q, limit: "12" })]);
  const { data: products, pagination } = result;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="section-title">Explore products</h1>
        <p className="section-sub mt-3">
          {pagination.total} {pagination.total === 1 ? "product" : "products"}
          {q.search ? <> matching &ldquo;{q.search}&rdquo;</> : " from independent creators"}
        </p>
        <div className="mt-6 max-w-2xl">
          <SearchBar key={q.search ?? ""} defaultValue={q.search ?? ""} keepFilters />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <FilterPanel categories={categories} />
        <div>
          {products.length === 0 ? (
            <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line px-6 py-20 text-center">
              <PackageSearch className="h-10 w-10 text-accent-strong" />
              <h2 className="mt-4 font-display text-2xl font-semibold">No products match your search</h2>
              <p className="section-sub mt-2">Try a different keyword or loosen a filter.</p>
              <Link href="/products" className="btn-primary mt-6">Reset search</Link>
            </div>
          ) : (
            <>
              <ProductGrid products={products} />
              <Pagination page={pagination.page} totalPages={pagination.totalPages} searchParams={q} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
