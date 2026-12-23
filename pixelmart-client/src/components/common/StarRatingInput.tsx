"use client";

import { Star } from "lucide-react";

/** Accessible 1–5 star input used by review forms. */
export default function StarRatingInput({
  value,
  onChange,
  label = "Your rating",
}: {
  value: number;
  onChange: (v: number) => void;
  label?: string;
}) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className="rounded p-0.5 transition-transform hover:scale-110"
        >
          <Star
            size={22}
            className={n <= value ? "fill-accent text-accent-strong" : "text-line"}
          />
        </button>
      ))}
      <span className="ml-1 text-sm text-ink-muted">{value}/5</span>
    </div>
  );
}
