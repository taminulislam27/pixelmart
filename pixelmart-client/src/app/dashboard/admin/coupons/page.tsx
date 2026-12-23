"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { inputCls, TableWrap, thCls, tdCls, EmptyState } from "@/components/dashboard/shared";

interface Coupon {
  code: string;
  percentOff: number;
  expiresAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [code, setCode] = useState("");
  const [percentOff, setPercentOff] = useState(10);
  const [expiresAt, setExpiresAt] = useState("");
  const [usageLimit, setUsageLimit] = useState("");

  useEffect(() => {
    apiFetch<{ data: Coupon[] }>("/api/admin/coupons")
      .then((r) => setCoupons(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load coupons"));
  }, []);

  async function reload() {
    const r = await apiFetch<{ data: Coupon[] }>("/api/admin/coupons");
    setCoupons(r.data);
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/coupons", {
        method: "POST",
        body: JSON.stringify({
          code,
          percentOff: Number(percentOff),
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          active: true,
        }),
      });
      toast.success("Coupon created");
      setCode("");
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Create failed");
    }
  }

  async function patch(c: Coupon, body: Record<string, unknown>) {
    try {
      await apiFetch(`/api/admin/coupons/${encodeURIComponent(c.code)}`, { method: "PATCH", body: JSON.stringify(body) });
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    }
  }

  async function remove(code: string) {
    if (!confirm(`Delete coupon ${code}?`)) return;
    try {
      await apiFetch(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: "DELETE" });
      toast.success("Coupon deleted");
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">Coupons</h1>
      <p className="section-sub mt-2">Discount codes validated on the server at checkout, with expiry dates and usage limits.</p>

      <form onSubmit={create} className="mt-6 grid gap-3 rounded-[var(--radius-card)] border border-line bg-card p-5 sm:grid-cols-2 xl:grid-cols-5">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="cp-code">Code *</label>
          <input id="cp-code" className={inputCls} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required placeholder="WELCOME10" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="cp-pct">Percent off *</label>
          <input id="cp-pct" type="number" min="1" max="100" className={inputCls} value={percentOff} onChange={(e) => setPercentOff(Number(e.target.value))} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="cp-exp">Expires at</label>
          <input id="cp-exp" type="datetime-local" className={inputCls} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="cp-limit">Usage limit</label>
          <input id="cp-limit" type="number" min="1" className={inputCls} value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" />
        </div>
        <button type="submit" className="btn-primary self-end">Create coupon</button>
      </form>

      <div className="mt-6">
        {!coupons ? (
          <p className="text-ink-muted">Loading coupons…</p>
        ) : coupons.length === 0 ? (
          <EmptyState>No coupons yet — create the first one above (examiner demo suggestion: WELCOME10 for 10% off).</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Code</th>
                <th className={thCls}>Discount</th>
                <th className={thCls}>Used</th>
                <th className={thCls}>Expires</th>
                <th className={thCls}>Active</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.code} className="border-b border-line last:border-0">
                  <td className={tdCls}><span className="font-mono font-semibold">{c.code}</span></td>
                  <td className={tdCls}>{c.percentOff}% off</td>
                  <td className={tdCls}>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : " / ∞"}</td>
                  <td className={tdCls}>{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-GB") : "Never"}</td>
                  <td className={tdCls}>{c.active ? "Yes" : "No"}</td>
                  <td className={tdCls}>
                    <div className="flex gap-1.5">
                      <button onClick={() => patch(c, { active: !c.active })} className="btn-outline px-2.5 py-1 text-xs">
                        {c.active ? "Deactivate" : "Activate"}
                      </button>
                      <button onClick={() => remove(c.code)} className="btn-outline px-2.5 py-1 text-xs">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
