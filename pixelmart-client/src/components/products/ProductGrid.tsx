import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import Reveal from "@/components/common/Reveal";

export default function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <Reveal key={p._id} delay={(i % 4) * 0.05} className="h-full">
          <ProductCard product={p} />
        </Reveal>
      ))}
    </div>
  );
}
