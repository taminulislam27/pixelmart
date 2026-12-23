import { getCategories, getCreators, getFeatured, getLatestReviews, getRecent, getTrending } from "@/lib/public-api";
import Hero from "@/components/home/Hero";
import { CategoryStrip, CustomerReviews, Creators, HowItWorks, ProductSection, SellerCta, WhyChoose } from "@/components/home/Sections";
import AiRecommendations from "@/components/ai/AiRecommendations";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, featured, trending, creators, reviews, recent] = await Promise.all([
    getCategories(), getFeatured(), getTrending(8), getCreators(), getLatestReviews(4), getRecent(4),
  ]);

  // One product per category so the hero previews different asset types.
  const seen = new Set<string>();
  const samples = [...trending, ...featured].filter((p) => !seen.has(p.category) && seen.add(p.category));

  return (
    <>
      <Hero samples={samples} categories={categories} />
      <ProductSection eyebrow="Handpicked" title="Featured products" subtitle="Top-rated assets approved by our team." products={featured} />
      <CategoryStrip categories={categories} />
      <ProductSection eyebrow="Popular right now" title="Trending products" subtitle="What the community is buying the most." products={trending} />
      <AiRecommendations />
      <Creators creators={creators} />
      <WhyChoose />
      <CustomerReviews reviews={reviews} />
      <ProductSection eyebrow="Just in" title="Recently added" products={recent} />
      <HowItWorks />
      <SellerCta />
    </>
  );
}
