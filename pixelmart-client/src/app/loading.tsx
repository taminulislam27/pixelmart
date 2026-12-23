export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} className="h-3 w-3 animate-pulse rounded-[3px] bg-ink" style={{ animationDelay: `${i * 90}ms`, opacity: i === 5 ? 1 : 0.8 }} />
        ))}
      </div>
    </div>
  );
}
