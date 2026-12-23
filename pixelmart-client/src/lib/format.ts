export const formatPrice = (n: number) => `৳${n.toLocaleString("en-US")}`;

export function formatFileSize(bytes: number) {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(mb >= 100 ? 0 : 1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const FILE_TYPES = ["ZIP", "PDF", "PSD", "FIG", "AI", "PPTX", "EPUB", "SVG"];

export const SORT_OPTIONS = [
  { value: "newest", label: "Recently added" },
  { value: "popular", label: "Best selling" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];
