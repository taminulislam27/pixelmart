import { apiFetch } from "./api";
import type { Product } from "./types";

let cache: Promise<string[]> | null = null;

/**
 * Shared wishlist lookup so every product card does not fetch the whole
 * wishlist separately. Invalidate after any toggle.
 */
export function getWishlistIds(): Promise<string[]> {
  if (!cache) {
    cache = apiFetch<{ data: Product[] }>("/api/me/wishlist")
      .then((r) => r.data.map((p) => p._id))
      .catch(() => {
        cache = null;
        return [];
      });
  }
  return cache;
}

export function invalidateWishlist() {
  cache = null;
}
