const KEY = "pm-cart";
const EVENT = "pm-cart-changed";

export function getCartIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function save(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify([...new Set(ids)]));
  window.dispatchEvent(new Event(EVENT));
}

export const cartEvent = EVENT;
export const addToCart = (id: string) => save([...getCartIds(), id]);
export const setCart = (ids: string[]) => save(ids);
export const removeFromCart = (id: string) => save(getCartIds().filter((x) => x !== id));
export const clearCart = () => save([]);
