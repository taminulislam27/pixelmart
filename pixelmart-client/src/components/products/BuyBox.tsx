"use client";

import { useRouter } from "next/navigation";
import { ShoppingCart, Zap } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { addToCart } from "@/lib/cart";

export default function BuyBox({ productId }: { productId: string }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  function guard(): boolean {
    if (!session) {
      router.push(`/login?next=${encodeURIComponent(`/products/${productId}`)}`);
      return false;
    }
    const role = (session.user as { role?: string }).role;
    if (role !== "buyer") {
      toast.info("Only buyer accounts can purchase products.");
      return false;
    }
    return true;
  }

  const addToCartAction = () => {
    if (!guard()) return;
    addToCart(productId);
    toast.success("Added to cart");
  };

  const buyNow = () => {
    if (!guard()) return;
    // Preserve existing cart items — Buy Now adds this item and checks out with everything.
    addToCart(productId);
    router.push("/checkout");
  };

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <button onClick={buyNow} disabled={isPending} className="btn-primary flex items-center justify-center gap-2 disabled:opacity-60">
        <Zap size={16} /> Buy Now
      </button>
      <button onClick={addToCartAction} disabled={isPending} className="btn-outline flex items-center justify-center gap-2 disabled:opacity-60">
        <ShoppingCart size={16} /> Add to Cart
      </button>
    </div>
  );
}
