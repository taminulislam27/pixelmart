"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import ProductForm, { type ProductFormValues } from "@/components/seller/ProductForm";
import type { Product } from "@/lib/types";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [initial, setInitial] = useState<Product | null>(null);

  useEffect(() => {
    apiFetch<{ data: Product[] }>("/api/seller/products")
      .then((r) => {
        const found = r.data.find((p) => p._id === params.id);
        if (!found) toast.error("Product not found");
        else setInitial(found);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load product"));
  }, [params.id]);

  async function submit(values: ProductFormValues) {
    await apiFetch(`/api/seller/products/${params.id}`, { method: "PUT", body: JSON.stringify(values) });
    toast.success("Product updated — sent back for admin approval");
    router.push("/dashboard/seller/products");
  }

  return (
    <div>
      <h1 className="section-title">Edit Product</h1>
      <p className="section-sub mt-2">Saving sends the product back to Pending for re-approval.</p>
      <div className="mt-6">
        {!initial ? (
          <p className="text-ink-muted">Loading product…</p>
        ) : (
          <ProductForm initial={initial} submitLabel="Save changes" onSubmit={submit} />
        )}
      </div>
    </div>
  );
}
