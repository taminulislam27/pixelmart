"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { inputCls, StatusBadge, EmptyState } from "@/components/dashboard/shared";
import VerifiedBadge from "@/components/common/VerifiedBadge";

interface Application {
  _id: string;
  userId: string;
  email: string;
  storeName: string;
  storeDescription: string;
  phone?: string;
  portfolioUrl?: string;
  status: string;
  rejectionReason?: string | null;
  createdAt: string;
  u?: { name: string; image?: string | null; role: string; status: string };
}

interface Verification {
  _id: string;
  name: string;
  email: string;
  storeName?: string;
  verificationInfo?: { portfolioUrl?: string; phone?: string; notes?: string };
  verificationAppliedAt?: string;
}

export default function AdminSellersPage() {
  const [applications, setApplications] = useState<Application[] | null>(null);
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [status, setStatus] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});

  async function loadApps() {
    const r = await apiFetch<{ data: Application[] }>(`/api/admin/seller-applications${status ? `?status=${status}` : ""}`);
    setApplications(r.data);
  }

  useEffect(() => {
    apiFetch<{ data: Application[] }>(`/api/admin/seller-applications${status ? `?status=${status}` : ""}`)
      .then((r) => setApplications(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load applications"));
  }, [status]);

  useEffect(() => {
    apiFetch<{ data: Verification[] }>("/api/admin/verifications")
      .then((r) => setVerifications(r.data))
      .catch(() => undefined);
  }, []);

  async function decide(id: string, decision: "approve" | "reject") {
    try {
      await apiFetch(`/api/admin/seller-applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ decision, reason: reasons[id] || undefined }),
      });
      toast.success(`Application ${decision === "approve" ? "approved — user is now a Seller" : "rejected"}`);
      loadApps();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    }
  }

  async function decideVerification(userId: string, decision: "approve" | "reject") {
    try {
      await apiFetch(`/api/admin/users/${userId}/verification`, {
        method: "PATCH",
        body: JSON.stringify({ decision }),
      });
      toast.success(decision === "approve" ? "Seller verified" : "Verification rejected");
      setVerifications((prev) => prev.filter((v) => v._id !== userId));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">Seller Applications</h1>
      <p className="section-sub mt-2">Approving automatically changes the user&apos;s role to Seller.</p>

      <div className="mt-5">
        <label className="text-sm font-medium">
          Status{" "}
          <select className={`${inputCls} ml-2 inline-block w-44`} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
      </div>

      <div className="mt-6 space-y-4">
        {!applications ? (
          <p className="text-ink-muted">Loading applications…</p>
        ) : applications.length === 0 ? (
          <EmptyState>No applications found.</EmptyState>
        ) : (
          applications.map((a) => (
            <article key={a._id} className="rounded-[var(--radius-card)] border border-line bg-card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-lg font-semibold">{a.storeName}</h2>
                <StatusBadge status={a.status} />
                <span className="text-xs text-ink-muted">{a.email} · {formatDate(a.createdAt)}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{a.storeDescription}</p>
              <p className="mt-1 text-sm text-ink-muted">
                Applicant: {a.u?.name ?? "—"} · Phone: {a.phone || "—"}
                {a.portfolioUrl && (
                  <> · <a href={a.portfolioUrl} target="_blank" rel="noreferrer" className="font-semibold text-accent-strong hover:underline">Portfolio</a></>
                )}
              </p>
              {a.status === "rejected" && a.rejectionReason && (
                <p className="mt-2 text-sm text-red-700">Rejection reason: {a.rejectionReason}</p>
              )}
              {a.status === "pending" && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <input
                    className={`${inputCls} max-w-72`}
                    placeholder="Rejection reason (optional)"
                    value={reasons[a._id] ?? ""}
                    onChange={(e) => setReasons((p) => ({ ...p, [a._id]: e.target.value }))}
                  />
                  <button onClick={() => decide(a._id, "approve")} className="btn-primary px-3 py-1.5 text-xs">Approve</button>
                  <button onClick={() => decide(a._id, "reject")} className="btn-outline px-3 py-1.5 text-xs">Reject</button>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      <h2 className="mt-12 flex items-center gap-2 font-display text-xl font-semibold">
        Seller verification requests <VerifiedBadge />
      </h2>
      <div className="mt-4 space-y-4">
        {verifications.length === 0 ? (
          <EmptyState>No pending verification requests.</EmptyState>
        ) : (
          verifications.map((v) => (
            <article key={v._id} className="rounded-[var(--radius-card)] border border-line bg-card p-5">
              <p className="font-semibold">{v.storeName || v.name} <span className="text-sm font-normal text-ink-muted">({v.email})</span></p>
              <p className="mt-1 text-sm text-ink-muted">
                {v.verificationInfo?.portfolioUrl && (
                  <>Portfolio: <a href={v.verificationInfo.portfolioUrl} target="_blank" rel="noreferrer" className="font-semibold text-accent-strong hover:underline">{v.verificationInfo.portfolioUrl}</a> · </>
                )}
                Applied {v.verificationAppliedAt ? formatDate(v.verificationAppliedAt) : "—"}
                {v.verificationInfo?.notes ? ` · “${v.verificationInfo.notes}”` : ""}
              </p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => decideVerification(v._id, "approve")} className="btn-primary px-3 py-1.5 text-xs">Approve &amp; verify</button>
                <button onClick={() => decideVerification(v._id, "reject")} className="btn-outline px-3 py-1.5 text-xs">Reject</button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
