"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";

interface Application {
  storeName: string;
  storeDescription: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string | null;
  createdAt: string;
}

const inputCls =
  "w-full rounded-[var(--radius-btn)] border border-line bg-card px-3 py-2.5 text-sm outline-none focus:border-ink";

export default function BecomeSellerForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState<Application | null>(null);
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch<{ data: Application | null }>("/api/seller-applications/mine")
      .then((r) => {
        setApplication(r.data);
        if (r.data) {
          setStoreName(r.data.storeName);
          setStoreDescription(r.data.storeDescription);
        }
      })
      .catch(() => toast.error("Could not load your application"))
      .finally(() => setLoading(false));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/api/seller-applications", {
        method: "POST",
        body: JSON.stringify({ storeName, storeDescription, phone, portfolioUrl }),
      });
      toast.success("Application submitted! An admin will review it.");
      router.refresh();
      const r = await apiFetch<{ data: Application | null }>("/api/seller-applications/mine");
      setApplication(r.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-ink-muted">Loading your application…</p>;

  if (application?.status === "pending") {
    return (
      <div className="rounded-[var(--radius-card)] border border-line bg-card p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Application pending</p>
        <h2 className="mt-2 font-display text-xl font-semibold">{application.storeName}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{application.storeDescription}</p>
        <p className="mt-4 text-sm text-ink-muted">
          Submitted — an admin is reviewing your application. You will get access to the Seller
          Dashboard as soon as it is approved.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-[var(--radius-card)] border border-line bg-card p-6">
      {application?.status === "rejected" && (
        <p className="rounded-lg bg-paper-2 px-3 py-2 text-sm">
          Your previous application was rejected{application.rejectionReason ? `: ${application.rejectionReason}` : ""}.
          You can submit a new one below.
        </p>
      )}
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="store-name">Store Name *</label>
        <input id="store-name" className={inputCls} value={storeName} onChange={(e) => setStoreName(e.target.value)} required />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="store-desc">Store Description *</label>
        <textarea
          id="store-desc"
          rows={5}
          className={inputCls}
          value={storeDescription}
          onChange={(e) => setStoreDescription(e.target.value)}
          placeholder="What do you sell, who is it for, and what makes it good?"
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="phone">Phone</label>
          <input id="phone" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="portfolio">Portfolio URL</label>
          <input id="portfolio" className={inputCls} value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://…" />
        </div>
      </div>
      <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-60 sm:w-auto">
        {submitting ? "Submitting…" : "Submit application"}
      </button>
    </form>
  );
}
