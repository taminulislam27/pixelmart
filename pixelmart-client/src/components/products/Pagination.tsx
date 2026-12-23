import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

function pagesToShow(page: number, total: number) {
  const set = new Set([1, total, page - 1, page, page + 1]);
  const list = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  list.forEach((n, i) => {
    if (i && n - list[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

export default function Pagination({
  page,
  totalPages,
  searchParams,
  basePath = "/products",
}: {
  page: number;
  totalPages: number;
  searchParams: Record<string, string | undefined>;
  basePath?: string;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const qs = new URLSearchParams();
    Object.entries(searchParams).forEach(([k, v]) => v && k !== "page" && qs.set(k, v));
    if (p > 1) qs.set("page", String(p));
    return `${basePath}${qs.size ? `?${qs}` : ""}`;
  };
  const base = "inline-flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm font-medium";

  return (
    <nav aria-label="Pagination" className="mt-12 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${base} border-line hover:bg-paper-2`} aria-label="Previous page">
          <ChevronLeft size={16} />
        </Link>
      ) : (
        <span className={`${base} border-line opacity-40`}><ChevronLeft size={16} /></span>
      )}
      {pagesToShow(page, totalPages).map((n, i) =>
        n === "gap" ? (
          <span key={`g${i}`} className="px-1 text-ink-muted">…</span>
        ) : (
          <Link
            key={n}
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
            className={`${base} ${n === page ? "border-ink bg-accent font-bold" : "border-line hover:bg-paper-2"}`}
          >
            {n}
          </Link>
        )
      )}
      {page < totalPages ? (
        <Link href={href(page + 1)} className={`${base} border-line hover:bg-paper-2`} aria-label="Next page">
          <ChevronRight size={16} />
        </Link>
      ) : (
        <span className={`${base} border-line opacity-40`}><ChevronRight size={16} /></span>
      )}
    </nav>
  );
}
