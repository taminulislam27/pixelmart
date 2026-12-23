import { Star } from "lucide-react";

export default function Rating({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`Rated ${value} out of 5`}>
      <Star size={size} className="fill-accent text-accent" aria-hidden />
      <span className="font-semibold">{value ? value.toFixed(1) : "New"}</span>
      {count !== undefined && <span className="text-ink-muted">({count})</span>}
    </span>
  );
}
