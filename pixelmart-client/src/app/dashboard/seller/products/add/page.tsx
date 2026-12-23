"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import ProductForm, { type ProductFormValues } from "@/components/seller/ProductForm";

export default function AddProductPage() {
  const router = useRouter();

  async function submit(values: ProductFormValues) {
    await apiFetch("/api/seller/products", { method: "POST", body: JSON.stringify(values) });
    toast.success("Product submitted for admin approval");
    router.push("/dashboard/seller/products");
  }

  return (
    <div>
      <h1 className="section-title">Add Product</h1>
      <p className="section-sub mt-2">New products start as Pending until an admin approves them.</p>
      <div className="mt-6">
        <ProductForm submitLabel="Submit for approval" onSubmit={submit} />
      </div>
    </div>
  );
}
