// Usage: npm run seed
// Fills the database with demo categories, creators, products and reviews so every public page has real
// data to show. Safe to re-run: it removes only documents flagged { seed: true } first.
// Seed creators/buyers cannot log in (no credentials). Seed products have placeholder file keys.
import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

const rand = (() => {
  let a = 20261223;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1));
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const img = (seed: string, w = 800, h = 600) => `https://picsum.photos/seed/${seed}/${w}/${h}`;
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);

const categories = [
  { name: "Website Templates", icon: "layout" },
  { name: "UI Kits", icon: "layers" },
  { name: "Source Code", icon: "code" },
  { name: "Graphics", icon: "image" },
  { name: "Illustrations", icon: "pen-tool" },
  { name: "E-books", icon: "book" },
  { name: "Presentation Templates", icon: "presentation" },
].map((c) => ({ ...c, slug: slugify(c.name), active: true }));

const sellers = [
  { name: "Nadia Rahman", store: "Pixel Orchard", bio: "Interface designer crafting calm, accessible UI kits.", verified: true },
  { name: "Arif Hossain", store: "Stack & Ship", bio: "Full-stack developer selling production-ready starters.", verified: true },
  { name: "Maya Chowdhury", store: "Inkwell Studio", bio: "Illustrator and brand designer with a love for texture.", verified: false },
  { name: "Tanvir Ahmed", store: "Deckcraft", bio: "Presentation designer for startups and classrooms.", verified: true },
  { name: "Sara Islam", store: "Paperplane Press", bio: "Writes practical guides for makers and freelancers.", verified: false },
  { name: "Rafi Karim", store: "Gridline Labs", bio: "Landing page systems built to convert.", verified: false },
];

const buyers = ["Imran Khan", "Lamia Sultana", "Sakib Mahmud", "Farhana Akter", "Nabil Uddin", "Jerin Tasnim", "Mehedi Hasan", "Priya Das"];

// [name, category, fileType, price, discount|0, sizeMB, seller index, tags]
const catalog: [string, string, string, number, number, number, number, string[]][] = [
  ["Orchard Dashboard UI Kit", "UI Kits", "FIG", 1990, 1490, 86, 0, ["dashboard", "figma", "admin"]],
  ["Softline Mobile App UI Kit", "UI Kits", "FIG", 1790, 0, 64, 0, ["mobile", "figma", "ios"]],
  ["Orchard Design System", "UI Kits", "FIG", 2990, 2390, 120, 0, ["design system", "components", "figma"]],
  ["Foodie Landing Page Template", "Website Templates", "ZIP", 990, 0, 18, 5, ["landing page", "html", "restaurant"]],
  ["SaaS Launchpad Template", "Website Templates", "ZIP", 1490, 1190, 24, 5, ["saas", "nextjs", "tailwind"]],
  ["Portfolio Folio Template", "Website Templates", "ZIP", 790, 0, 12, 5, ["portfolio", "html", "personal"]],
  ["Agency One Template", "Website Templates", "ZIP", 1290, 990, 31, 5, ["agency", "react", "tailwind"]],
  ["Next.js SaaS Starter", "Source Code", "ZIP", 2490, 1990, 42, 1, ["nextjs", "auth", "stripe"]],
  ["MERN Marketplace Boilerplate", "Source Code", "ZIP", 2990, 0, 55, 1, ["mern", "mongodb", "express"]],
  ["Express API Starter Kit", "Source Code", "ZIP", 1190, 890, 9, 1, ["express", "typescript", "api"]],
  ["Auth Pack for Better Auth", "Source Code", "ZIP", 890, 0, 6, 1, ["auth", "better-auth", "jwt"]],
  ["Gradient Mesh Backgrounds", "Graphics", "PSD", 590, 0, 140, 2, ["gradient", "background", "psd"]],
  ["Social Media Post Pack", "Graphics", "AI", 690, 490, 76, 2, ["social media", "instagram", "template"]],
  ["Minimal Icon Set 400", "Graphics", "SVG", 790, 0, 4, 0, ["icons", "svg", "minimal"]],
  ["Grain Texture Bundle", "Graphics", "PSD", 490, 390, 210, 2, ["texture", "grain", "photoshop"]],
  ["Botanical Illustration Set", "Illustrations", "AI", 990, 0, 58, 2, ["botanical", "vector", "nature"]],
  ["Playful Characters Pack", "Illustrations", "SVG", 1190, 890, 22, 2, ["characters", "vector", "mascot"]],
  ["Isometric City Scenes", "Illustrations", "AI", 1390, 0, 90, 2, ["isometric", "city", "vector"]],
  ["Freelance Pricing Playbook", "E-books", "PDF", 490, 0, 7, 4, ["freelance", "pricing", "guide"]],
  ["The Designer's Handoff Guide", "E-books", "PDF", 590, 390, 11, 4, ["design", "handoff", "developers"]],
  ["Ship Your First SaaS", "E-books", "EPUB", 690, 0, 5, 4, ["saas", "startup", "guide"]],
  ["Startup Pitch Deck Template", "Presentation Templates", "PPTX", 890, 690, 28, 3, ["pitch deck", "startup", "powerpoint"]],
  ["Quarterly Review Deck", "Presentation Templates", "PPTX", 690, 0, 19, 3, ["report", "business", "powerpoint"]],
  ["Classroom Lesson Slides", "Presentation Templates", "PPTX", 490, 390, 35, 3, ["education", "slides", "teachers"]],
];

const comments: Record<number, string[]> = {
  5: ["Exactly what I needed. Clean files and well organised.", "Saved me days of work. Worth every taka.", "Beautiful quality and easy to customise.", "Great documentation and super tidy structure."],
  4: ["Really solid. A couple of small things I tweaked but overall great.", "Good value, files were easy to work with.", "Nicely made, would buy from this creator again."],
  3: ["Decent for the price, though I expected a bit more variety.", "Good starting point, needs some adjusting."],
};

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(process.env.MONGODB_DB ?? "pixelmart");

  await Promise.all([
    db.collection("user").deleteMany({ seed: true }),
    db.collection("products").deleteMany({ seed: true }),
    db.collection("reviews").deleteMany({ seed: true }),
  ]);
  for (const c of categories) await db.collection("categories").updateOne({ slug: c.slug }, { $set: c }, { upsert: true });

  const now = new Date();
  const sellerDocs = sellers.map((s, i) => ({
    _id: new ObjectId(), name: s.name, email: `${slugify(s.store)}@seed.pixelmart.dev`, emailVerified: true,
    image: img(`seller-${i}`, 256, 256), role: "seller", status: "active", storeName: s.store, storeDescription: s.bio,
    sellerVerified: s.verified, createdAt: daysAgo(120 - i * 9), updatedAt: now, seed: true,
  }));
  const buyerDocs = buyers.map((n, i) => ({
    _id: new ObjectId(), name: n, email: `buyer${i + 1}@seed.pixelmart.dev`, emailVerified: true,
    image: img(`buyer-${i}`, 256, 256), role: "buyer", status: "active", createdAt: daysAgo(90 - i * 7), updatedAt: now, seed: true,
  }));
  await db.collection("user").insertMany([...sellerDocs, ...buyerDocs]);

  const catBySlug = new Map(categories.map((c) => [c.name, c]));
  const reviewDocs: Record<string, unknown>[] = [];
  const productDocs = catalog.map(([name, cat, fileType, price, discount, mb, si, tags], i) => {
    const seller = sellerDocs[si];
    const _id = new ObjectId();
    const slug = slugify(name);
    const nReviews = between(2, 5);
    const reviewers = [...buyerDocs].sort(() => rand() - 0.5).slice(0, nReviews);
    let sum = 0;
    reviewers.forEach((b) => {
      const rating = pick([5, 5, 5, 4, 4, 3]);
      sum += rating;
      const created = daysAgo(between(1, 55));
      reviewDocs.push({
        productId: String(_id), productName: name, sellerId: String(seller._id), userId: String(b._id),
        userName: b.name, userImage: b.image, rating, comment: pick(comments[rating]), createdAt: created, updatedAt: created, seed: true,
      });
    });
    const created = daysAgo(between(2, 80) + i % 3);
    return {
      _id, name, slug, category: cat, categorySlug: catBySlug.get(cat)!.slug,
      shortDescription: `${name} - crafted by ${seller.storeName} for creators who care about the details.`,
      description: `${name} is a ready-to-use ${cat.toLowerCase()} asset from ${seller.storeName}.\n\nWhat you get:\n- Fully editable source files in ${fileType} format\n- Clear structure and naming so you can start in minutes\n- Free updates when the creator improves the product\n\nPerfect for freelancers, startups and teams who want professional results without starting from scratch. Licensed for personal and commercial projects (one end product).`,
      thumbnail: img(slug), previews: [img(`${slug}-1`), img(`${slug}-2`), img(`${slug}-3`)],
      price, discountPrice: discount || null, finalPrice: discount || price, tags, fileType, fileSize: mb * 1024 * 1024,
      fileKey: `seed/${slug}.${fileType.toLowerCase()}`, sellerId: String(seller._id), sellerName: seller.storeName,
      status: "approved", rejectionReason: null, totalSales: between(8, 420),
      ratingAvg: Math.round((sum / nReviews) * 10) / 10, ratingCount: nReviews, createdAt: created, updatedAt: created, seed: true,
    };
  });
  await db.collection("products").insertMany(productDocs);
  await db.collection("reviews").insertMany(reviewDocs);

  console.log(`Seeded ${categories.length} categories, ${sellerDocs.length} creators, ${buyerDocs.length} buyers, ${productDocs.length} products, ${reviewDocs.length} reviews`);
  await client.close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
