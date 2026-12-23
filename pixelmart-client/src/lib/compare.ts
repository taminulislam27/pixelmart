const KEY = "pm-compare";
const EVENT = "pm-compare-changed";
export const MAX_COMPARE = 3;

export function getCompareIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function save(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX_COMPARE)));
  window.dispatchEvent(new Event(EVENT));
}

export const compareEvent = EVENT;

export function toggleCompare(id: string): { ok: boolean; message: string } {
  const ids = getCompareIds();
  if (ids.includes(id)) {
    save(ids.filter((x) => x !== id));
    return { ok: true, message: "Removed from comparison" };
  }
  if (ids.length >= MAX_COMPARE) return { ok: false, message: `You can compare up to ${MAX_COMPARE} products` };
  save([...ids, id]);
  return { ok: true, message: "Added to comparison" };
}

export const clearCompare = () => save([]);
