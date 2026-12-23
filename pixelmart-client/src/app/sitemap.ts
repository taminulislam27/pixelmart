import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/public-api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const staticRoutes = ["", "/products", "/about", "/contact", "/privacy-policy", "/terms", "/login", "/register"];
  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data } = await getProducts({ limit: "100" });
    productRoutes = data.map((p) => ({
      url: `${base}/products/${p._id}`,
      lastModified: new Date(p.updatedAt),
    }));
  } catch {
    // Sitemap still serves the static routes if the API is unreachable.
  }
  return [
    ...staticRoutes.map((path) => ({ url: `${base}${path}`, lastModified: new Date() })),
    ...productRoutes,
  ];
}
