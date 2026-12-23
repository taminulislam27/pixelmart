"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { uploadImage } from "@/lib/upload";
import { FILE_TYPES } from "@/lib/format";
import { inputCls } from "@/components/dashboard/shared";
import type { Category } from "@/lib/types";

export interface ProductFormValues {
  name: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  thumbnail: string;
  previews: string[];
  price: number;
  discountPrice: number | null;
  tags: string[];
  fileType: string;
  fileSize: number;
  fileKey: string;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function ProductForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<ProductFormValues> & { _id?: string };
  submitLabel: string;
  onSubmit: (values: ProductFormValues) => Promise<void>;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [values, setValues] = useState<ProductFormValues>({
    name: initial?.name ?? "",
    categorySlug: initial?.categorySlug ?? "",
    shortDescription: initial?.shortDescription ?? "",
    description: initial?.description ?? "",
    thumbnail: initial?.thumbnail ?? "",
    previews: initial?.previews ?? [],
    price: initial?.price ?? 0,
    discountPrice: initial?.discountPrice ?? null,
    tags: initial?.tags ?? [],
    fileType: initial?.fileType ?? "ZIP",
    fileSize: initial?.fileSize ?? 0,
    fileKey: initial?.fileKey ?? "",
  });
  const [previewsText, setPreviewsText] = useState((initial?.previews ?? []).join("\n"));
  const [tagsText, setTagsText] = useState((initial?.tags ?? []).join(", "));
  const [fileName, setFileName] = useState("");
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/categories`)
      .then((r) => r.json())
      .then((r) => setCategories(r.data ?? []))
      .catch(() => toast.error("Could not load categories"));
  }, []);

  const set = <K extends keyof ProductFormValues>(key: K, v: ProductFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: v }));

  async function onThumb(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    try {
      set("thumbnail", await uploadImage(file));
      toast.success("Thumbnail uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingThumb(false);
    }
  }

  async function onProductFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name); // show the selection immediately, even while uploading
    const ext = (file.name.split(".").pop() ?? "").toUpperCase();
    if (!FILE_TYPES.includes(ext)) {
      toast.error(`Unsupported file type “${ext || "?"}”. Allowed: ${FILE_TYPES.join(", ")}`);
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File exceeds the 50 MB limit");
      return;
    }
    setUploadingFile(true);
    try {
      const signed = await apiFetch<{ data: { key: string; signedUrl: string } }>(
        "/api/seller/uploads/sign",
        { method: "POST", body: JSON.stringify({ fileName: file.name }) }
      );
      const put = await fetch(signed.data.signedUrl, { method: "PUT", body: file });
      if (!put.ok) throw new Error("Private storage upload failed");
      const ext = (file.name.split(".").pop() ?? "ZIP").toUpperCase();
      setValues((prev) => ({
        ...prev,
        fileKey: signed.data.key,
        fileSize: file.size,
        fileType: FILE_TYPES.includes(ext) ? ext : prev.fileType,
      }));
      setFileName(file.name);
      toast.success("Product file uploaded to private storage");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "File upload failed");
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    const previews = previewsText.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
    const tags = tagsText.split(",").map((s) => s.trim()).filter(Boolean);
    const payload: ProductFormValues = {
      ...values,
      previews,
      tags,
      price: Number(values.price),
      discountPrice: values.discountPrice ? Number(values.discountPrice) : null,
    };
    if (payload.discountPrice !== null && payload.discountPrice >= payload.price) {
      toast.error("Discount price must be lower than the regular price");
      return;
    }
    if (!payload.fileKey && !initial?._id) {
      toast.error("Please upload the digital product file");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-4 rounded-[var(--radius-card)] border border-line bg-card p-6">
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="p-name">Product Name *</label>
        <input id="p-name" className={inputCls} value={values.name} onChange={(e) => set("name", e.target.value)} required />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="p-category">Category *</label>
          <select id="p-category" className={inputCls} value={values.categorySlug} onChange={(e) => set("categorySlug", e.target.value)} required>
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="p-filetype">File Type *</label>
          <select id="p-filetype" className={inputCls} value={values.fileType} onChange={(e) => set("fileType", e.target.value)}>
            {FILE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="p-short">Short Description *</label>
        <textarea id="p-short" rows={2} className={inputCls} value={values.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} required />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="p-desc">Full Description *</label>
        <textarea id="p-desc" rows={6} className={inputCls} value={values.description} onChange={(e) => set("description", e.target.value)} required />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Thumbnail Image *</label>
        <div className="flex flex-wrap items-center gap-3">
          {values.thumbnail && (
            <Image src={values.thumbnail} alt="" width={96} height={72} unoptimized className="h-[72px] w-24 rounded-lg border border-line object-cover" />
          )}
          <label className="btn-outline cursor-pointer px-3 py-1.5 text-xs" htmlFor="thumb-upload">
            {uploadingThumb ? "Uploading…" : "Upload to imgbb"}
          </label>
          <input id="thumb-upload" type="file" accept="image/*" className="hidden" onChange={onThumb} />
        </div>
        <input className={`${inputCls} mt-2`} value={values.thumbnail} onChange={(e) => set("thumbnail", e.target.value)} placeholder="…or paste image URL" required />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="p-previews">Preview Image URLs (one per line)</label>
        <textarea id="p-previews" rows={3} className={inputCls} value={previewsText} onChange={(e) => setPreviewsText(e.target.value)} />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Digital Product File *</label>
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn-outline cursor-pointer px-3 py-1.5 text-xs" htmlFor="product-file">
            {uploadingFile ? "Uploading to private storage…" : "Choose file (private storage)"}
          </label>
          <input id="product-file" type="file" className="hidden" onChange={onProductFile} />
          <span className="text-sm text-ink-muted">
            {fileName || (values.fileKey ? `Stored: ${values.fileKey.split("/").pop()}` : "No file uploaded yet")}
          </span>
        </div>
        <p className="mt-1 text-xs text-ink-muted">Files are stored privately; buyers only get a short-lived download link after payment.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="p-price">Regular Price (৳) *</label>
          <input id="p-price" type="number" min="1" step="1" className={inputCls} value={values.price || ""} onChange={(e) => set("price", Number(e.target.value))} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="p-discount">Discount Price (optional)</label>
          <input id="p-discount" type="number" min="0" step="1" className={inputCls} value={values.discountPrice ?? ""} onChange={(e) => set("discountPrice", e.target.value ? Number(e.target.value) : null)} />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="p-tags">Tags (comma separated)</label>
        <input id="p-tags" className={inputCls} value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="dashboard, figma, admin" />
      </div>

      <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
        {submitting ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
