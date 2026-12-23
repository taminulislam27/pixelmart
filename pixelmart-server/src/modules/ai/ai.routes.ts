import { Router } from "express";
import { z } from "zod";
import { getDb } from "../../config/db";
import { env } from "../../config/env";
import { HttpError } from "../../middleware/errorHandler";
import { activeSellerIds } from "../products/products.service";

const router = Router();

// Simple per-IP rate limit for the public AI endpoint (protects Gemini quota;
// per-instance on serverless, still stops casual abuse).
const hits = new Map<string, number[]>();
function aiRateLimit(req: import("express").Request, _res: import("express").Response, next: import("express").NextFunction) {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) return next(new HttpError(429, "Too many recommendation requests — please wait a minute"));
  recent.push(now);
  hits.set(ip, recent);
  next();
}

const schema = z.object({
  query: z.string().trim().max(300).optional(),
  productId: z.string().max(50).optional(),
  limit: z.coerce.number().int().min(1).max(6).default(3),
});

interface Rec { productId: string; reason: string }

/** Keyword/tag-overlap fallback so recommendations still work without an AI key. */
function fallbackRecs(products: Record<string, unknown>[], query: string, baseId?: string): Rec[] {
  const terms = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  const base = baseId ? products.find((p) => String(p._id) === baseId) : undefined;
  const score = (p: Record<string, unknown>) => {
    let s = 0;
    const hay = `${p.name} ${p.category} ${(p.tags as string[]).join(" ")} ${p.shortDescription}`.toLowerCase();
    for (const t of terms) if (hay.includes(t)) s += 2;
    if (base) {
      if (p.category === base.category) s += 3;
      const baseTags = new Set(((base.tags as string[]) ?? []).map((t) => t.toLowerCase()));
      for (const t of (p.tags as string[]) ?? []) if (baseTags.has(t.toLowerCase())) s += 2;
    }
    s += Number(p.ratingAvg ?? 0) / 5 + Math.min(Number(p.totalSales ?? 0) / 100, 1);
    return s;
  };
  return products
    .filter((p) => String(p._id) !== baseId)
    .map((p) => ({ p, s: score(p) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 6)
    .map(({ p }) => ({
      productId: String(p._id),
      reason: base
        ? `Similar to “${base.name}” — same kind of asset buyers often pair with it.`
        : `Matches “${query || "your marketplace search"}” and is highly rated by buyers.`,
    }));
}

async function geminiRecs(
  products: Record<string, unknown>[],
  query: string,
  baseId: string | undefined,
  limit: number
): Promise<Rec[]> {
  const catalogue = products.map((p) => ({
    id: String(p._id),
    name: p.name,
    category: p.category,
    price: p.finalPrice,
    rating: p.ratingAvg,
    tags: p.tags,
    description: String(p.shortDescription).slice(0, 160),
  }));
  const prompt = `You are a product recommendation engine for PixelMart, a digital-products marketplace.
Recommend at most ${limit} products from this catalogue that best match the request.
Request: ${query ? `User query: "${query}"` : ""}${baseId ? ` Based on product id ${baseId} (similar products).` : ""}
Catalogue (JSON): ${JSON.stringify(catalogue)}
Reply ONLY with a JSON array: [{"productId":"<id from catalogue>","reason":"<one short sentence>"}]`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.geminiApiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, responseMimeType: "application/json" },
      }),
    }
  );
  if (!res.ok) throw new HttpError(502, "AI provider error");
  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  const parsed = JSON.parse(text) as Rec[];
  const validIds = new Set(products.map((p) => String(p._id)));
  return parsed.filter((r) => validIds.has(r.productId)).slice(0, limit);
}

/**
 * AI-powered recommendations. The Gemini key lives only on this server;
 * if it is missing or the provider fails we fall back to catalogue matching.
 */
router.post("/recommendations", aiRateLimit, async (req, res) => {
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) throw new HttpError(400, "Invalid recommendation request");
  const { query = "", productId, limit } = parsed.data;

  const db = await getDb();
  const products = await db
    .collection("products")
    .find({ status: "approved", sellerId: { $in: await activeSellerIds() } }, { projection: { name: 1, category: 1, tags: 1, shortDescription: 1, finalPrice: 1, price: 1, discountPrice: 1, thumbnail: 1, fileType: 1, ratingAvg: 1, ratingCount: 1, totalSales: 1, sellerName: 1 } })
    .limit(80)
    .toArray() as unknown as Record<string, unknown>[];

  let recs: Rec[];
  let aiUsed = false;
  try {
    recs = env.geminiApiKey ? await geminiRecs(products, query, productId, limit) : [];
    aiUsed = recs.length > 0;
    if (!recs.length) recs = fallbackRecs(products, query, productId).slice(0, limit);
  } catch {
    recs = fallbackRecs(products, query, productId).slice(0, limit);
    aiUsed = false;
  }

  const byId = new Map(products.map((p) => [String(p._id), p]));
  const data = recs
    .map((r) => ({ ...(byId.get(r.productId) ?? {}), reason: r.reason }))
    .filter((d) => (d as { _id?: unknown })._id);
  res.json({ success: true, data, aiUsed });
});

export default router;
