export const inputCls =
  "w-full rounded-[var(--radius-btn)] border border-line bg-card px-3 py-2.5 text-sm outline-none focus:border-ink";

export const thCls = "px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted";
export const tdCls = "px-3 py-3 text-sm align-top";

export function StatCard({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "approved" || status === "paid" || status === "active"
      ? "bg-accent-soft text-accent-strong"
      : status === "rejected" || status === "blocked" || status === "failed"
        ? "bg-red-50 text-red-700"
        : "bg-paper-2 text-ink-muted";
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone}`}>
      {status}
    </span>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-line bg-card p-10 text-center text-sm text-ink-muted">
      {children}
    </div>
  );
}

export function TableWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-card">
      <table className="w-full min-w-[640px] border-collapse">{children}</table>
    </div>
  );
}
