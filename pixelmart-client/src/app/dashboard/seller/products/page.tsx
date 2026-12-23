"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Product } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";
import { StatusBadge, TableWrap, thCls, tdCls, EmptyState } from "@/components/dashboard/shared";

interface SellerProduct extends Product {
  status: string;
  rejectionReason?: string | null;
}

export default function SellerProductsPage() {
  const [products, setProducts] = useState<SellerProduct[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ data: SellerProduct[] }>("/api/seller/products")
      .then((r) => setProducts(r.data))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load products"));
  }, []);

  async function act(id: string, action: "archive" | "delete") {
    if (!confirm(action === "delete" ? "Delete this product permanently?" : "Archive this product?")) return;
    try {
      if (action === "archive") {
        await apiFetch(`/api/seller/products/${id}/archive`, { method: "PATCH" });
      } else {
        await apiFetch(`/api/seller/products/${id}`, { method: "DELETE" });
      }
      toast.success(action === "delete" ? "Product deleted" : "Product archived");
      setProducts((prev) =>
        action === "delete"
          ? (prev ?? []).filter((p) => p._id !== id)
          : (prev ?? []).map((p) => (p._id === id ? { ...p, status: "archived" } : p))
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">My Products</h1>
      <p className="section-sub mt-2">Only your products. Rejected items show the admin&apos;s reason.</p>

      <div className="mt-6">
        {!products ? (
          <p className="text-ink-muted">Loading products…</p>
        ) : products.length === 0 ? (
          <EmptyState>
            No products yet. <Link href="/dashboard/seller/products/add" className="font-semibold text-accent-strong hover:underline">Add your first product</Link>.
          </EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Product</th>
                <th className={thCls}>Category</th>
                <th className={thCls}>Price</th>
                <th className={thCls}>Sales</th>
                <th className={thCls}>Rating</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Created</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <Fragment key={p._id}>
                <tr className="border-b border-line last:border-0">
                  <td className={tdCls}>
                    <span className="font-medium">{p.name}</span>
                    {p.status === "rejected" && p.rejectionReason && (
                      <span className="block text-xs text-red-700">Reason: {p.rejectionReason}</span>
                    )}
                  </td>
                  <td className={tdCls}>{p.category}</td>
                  <td className={tdCls}>{formatPrice(p.finalPrice)}</td>
                  <td className={tdCls}>{p.totalSales}</td>
                  <td className={tdCls}>{p.ratingCount ? `★ ${p.ratingAvg}` : "—"}</td>
                  <td className={tdCls}><StatusBadge status={p.status} /></td>
                  <td className={tdCls}>{formatDate(p.createdAt)}</td>
                  <td className={tdCls}>
                    <div className="flex flex-wrap gap-1.5">
                      <Link href={`/dashboard/seller/products/${p._id}/edit`} className="btn-outline px-2.5 py-1 text-xs">Edit</Link>
                      <button onClick={() => setOpenId(openId === p._id ? null : p._id)} className="btn-outline px-2.5 py-1 text-xs">
                        {openId === p._id ? "Hide" : "View"}
                      </button>
                      <button onClick={() => act(p._id, "archive")} className="btn-outline px-2.5 py-1 text-xs">Archive</button>
                      <button onClick={() => act(p._id, "delete")} className="btn-outline px-2.5 py-1 text-xs">Delete</button>
                    </div>
                  </td>
                </tr>
                {openId === p._id && (
                  <tr className="border-b border-line bg-paper-2/60">
                    <td colSpan={8} className="px-4 py-3 text-sm text-ink-muted">
                      <p><span className="font-semibold text-ink">Short:</span> {p.shortDescription}</p>
                      <p className="mt-1"><span className="font-semibold text-ink">Full:</span> {p.description.slice(0, 400)}</p>
                      <p className="mt-1">
                        File: {p.fileType} · Tags: {p.tags.join(", ") || "—"} · Status: {p.status}
                        {p.status === "rejected" && p.rejectionReason ? ` · Rejection reason: ${p.rejectionReason}` : ""}
                      </p>
                      {p.status === "approved" && (
                        <Link href={`/products/${p._id}`} className="mt-2 inline-block font-semibold text-accent-strong hover:underline">
                          View public page →
                        </Link>
                      )}
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
