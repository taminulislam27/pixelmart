// Server-side fetchers for public (no-login) data.
import type { Category, Creator, Pagination, Product, ProductDetails, Review } from "./types";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { cache: "no-store" });
  if (res.status === 404) throw new NotFoundError();
  if (!res.ok) throw new Error(`API ${path} failed (${res.status})`);
  return res.json();
}

export class NotFoundError extends Error {}

export const getCategories = () => get<{ data: Category[] }>("/api/categories").then((r) => r.data);
export const getFeatured = () => get<{ data: Product[] }>("/api/products/featured").then((r) => r.data);
export const getTrending = (limit = 8) => get<{ data: Product[] }>(`/api/products/trending?limit=${limit}`).then((r) => r.data);
export const getRecent = (limit = 8) => get<{ data: Product[] }>(`/api/products/recent?limit=${limit}`).then((r) => r.data);
export const getCreators = () => get<{ data: Creator[] }>("/api/sellers/featured").then((r) => r.data);
export const getLatestReviews = (limit = 4) => get<{ data: Review[] }>(`/api/reviews/latest?limit=${limit}`).then((r) => r.data);
export const getProduct = (id: string) => get<{ data: ProductDetails }>(`/api/products/${id}`).then((r) => r.data);
export const getProductReviews = (id: string, page = 1) =>
  get<{ data: Review[]; pagination: Pagination }>(`/api/products/${id}/reviews?page=${page}&limit=5`);
export const getSeller = (id: string) =>
  get<{ data: { id: string; name: string; image: string | null; bio: string; verified: boolean; products: Product[] } }>(
    `/api/sellers/${id}`
  ).then((r) => r.data);

export function getProducts(params: Record<string, string | undefined>) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
  return get<{ data: Product[]; pagination: Pagination }>(`/api/products?${qs}`);
}
