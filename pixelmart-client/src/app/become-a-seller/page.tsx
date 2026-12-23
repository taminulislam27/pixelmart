import { redirect } from "next/navigation";
import BecomeSellerForm from "@/components/seller/BecomeSellerForm";
import { requireSession } from "@/lib/session";

export const metadata = { title: "Become a Seller" };

export default async function BecomeSellerPage() {
  const { role } = await requireSession();
  if (role === "seller") redirect("/dashboard/seller");
  if (role === "admin") redirect("/dashboard/admin");

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Become a Seller</p>
      <h1 className="section-title mt-2">Open your PixelMart store</h1>
      <p className="section-sub mt-3">
        Tell us about your store. Once an admin approves your application, your account becomes a
        Seller account automatically and you can publish products for sale — keeping 90% of every sale.
      </p>
      <div className="mt-8">
        <BecomeSellerForm />
      </div>
    </article>
  );
}
