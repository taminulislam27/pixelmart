"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { uploadImage } from "@/lib/upload";
import type { MeUser } from "@/lib/types";
import { inputCls } from "@/components/dashboard/shared";
import ProfileForm from "@/components/dashboard/ProfileForm";
import VerifiedBadge from "@/components/common/VerifiedBadge";

export default function SellerProfilePage() {
  const [me, setMe] = useState<MeUser | null>(null);
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    apiFetch<{ user: MeUser }>("/api/me").then((r) => setMe(r.user)).catch(() => undefined);
  }, []);

  async function applyVerification(e: React.FormEvent) {
    e.preventDefault();
    if (!photo && !portfolioUrl.trim()) {
      toast.error("Add a portfolio URL or upload a portfolio/store photo first");
      return;
    }
    try {
      let portfolio = portfolioUrl;
      if (photo) portfolio = await uploadImage(photo);
      await apiFetch("/api/me/verification", {
        method: "POST",
        body: JSON.stringify({ portfolioUrl: portfolio, phone, notes }),
      });
      toast.success("Verification submitted for admin review");
      const r = await apiFetch<{ user: MeUser }>("/api/me");
      setMe(r.user);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">Seller Profile</h1>
      <p className="section-sub mt-2">
        Your public store profile and listing information.
        {me && (
          <>
            {" "}<Link href={`/sellers/${me.id}`} className="font-semibold text-accent-strong hover:underline">View public profile</Link>
          </>
        )}
      </p>

      <div className="mt-6">
        <ProfileForm seller />
      </div>

      <section className="mt-8 max-w-xl rounded-[var(--radius-card)] border border-line bg-card p-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          Seller verification {me?.sellerVerified && <VerifiedBadge />}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Status: <span className="font-semibold capitalize text-ink">{me?.verificationStatus ?? "…"}</span>
          {me?.sellerVerified ? " — your verified badge is shown on your public profile." : " — submit your portfolio for a verified badge."}
        </p>
        {me?.verificationStatus !== "pending" && !me?.sellerVerified && (
          <form onSubmit={applyVerification} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="v-portfolio">Portfolio URL</label>
              <input id="v-portfolio" className={inputCls} value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://…" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="v-photo">…or upload a portfolio/store photo</label>
              <input id="v-photo" type="file" accept="image/*" className={inputCls} onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="v-phone">Phone</label>
              <input id="v-phone" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="v-notes">Notes for the reviewer</label>
              <textarea id="v-notes" rows={3} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <button type="submit" className="btn-primary">Submit verification</button>
          </form>
        )}
      </section>
    </div>
  );
}
