"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { uploadImage } from "@/lib/upload";
import type { MeUser } from "@/lib/types";
import { inputCls } from "./shared";

export default function ProfileForm({ seller = false }: { seller?: boolean }) {
  const [me, setMe] = useState<MeUser | null>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    apiFetch<{ user: MeUser }>("/api/me")
      .then((r) => {
        setMe(r.user);
        setName(r.user.name);
        setImage(r.user.image ?? "");
        setPhone(r.user.phone ?? "");
        setBio(r.user.bio ?? "");
        setStoreName(r.user.storeName ?? "");
        setStoreDescription(r.user.storeDescription ?? "");
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load profile"));
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      setImage(await uploadImage(file));
      toast.success("Photo uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/me/profile", {
        method: "PATCH",
        body: JSON.stringify({ name, image, phone, bio, ...(seller ? { storeName, storeDescription } : {}) }),
      });
      toast.success("Profile updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  if (!me) return <p className="text-ink-muted">Loading profile…</p>;

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4 rounded-[var(--radius-card)] border border-line bg-card p-6">
      <div className="flex items-center gap-4">
        {image ? (
          <Image src={image} alt="" width={64} height={64} unoptimized className="h-16 w-16 rounded-full border border-line object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent font-display text-2xl font-semibold">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <div>
          <label className="btn-outline cursor-pointer px-3 py-1.5 text-xs" htmlFor="photo-upload">
            {uploading ? "Uploading…" : "Upload photo (imgbb)"}
          </label>
          <input id="photo-upload" type="file" accept="image/*" className="hidden" onChange={onFile} />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="pf-image">Profile Image URL</label>
        <input id="pf-image" className={inputCls} value={image} onChange={(e) => setImage(e.target.value)} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="pf-name">Name</label>
        <input id="pf-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input className={`${inputCls} bg-paper-2`} value={me.email} disabled />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Phone</label>
          <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Role / Status (admin-controlled)</label>
        <input className={`${inputCls} bg-paper-2 capitalize`} value={`${me.role} · ${me.status}`} disabled />
      </div>
      {seller && (
        <>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="pf-store">Store Name</label>
            <input id="pf-store" className={inputCls} value={storeName} onChange={(e) => setStoreName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="pf-store-desc">Store Description</label>
            <textarea id="pf-store-desc" rows={3} className={inputCls} value={storeDescription} onChange={(e) => setStoreDescription(e.target.value)} />
          </div>
        </>
      )}
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="pf-bio">Bio</label>
        <textarea id="pf-bio" rows={3} className={inputCls} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A line about you…" />
      </div>
      <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
        {saving ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
