import { Router } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "../../config/db";
import { verifyToken, verifyBuyer } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";
import { toInt } from "../../utils/helpers";

const router = Router();

/** Recompute a product's ratingAvg/ratingCount from its (non-moderated) reviews. */
export async function recomputeRating(productId: string) {
  if (!ObjectId.isValid(productId)) return;
  const db = await getDb();
  const agg = await db
    .collection("reviews")
    .aggregate([
      { $match: { productId, moderated: { $ne: true } } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ])
    .toArray();
  await db.collection("products").updateOne(
    { _id: new ObjectId(productId) },
    {
      $set: {
        ratingAvg: agg[0] ? Math.round(agg[0].avg * 10) / 10 : 0,
        ratingCount: agg[0]?.count ?? 0,
      },
    }
  );
}

// Public: latest genuine reviews for the home page.
router.get("/latest", async (req, res) => {
  const db = await getDb();
  const data = await db
    .collection("reviews")
    .find({ moderated: { $ne: true } }, { projection: { userName: 1, userImage: 1, rating: 1, comment: 1, productId: 1, productName: 1, createdAt: 1 } })
    .sort({ createdAt: -1 })
    .limit(toInt(req.query.limit, 4, 1, 12))
    .toArray();
  res.json({ success: true, data });
});

// Buyer's own reviews.
router.get("/mine", verifyToken, verifyBuyer, async (req, res) => {
  const db = await getDb();
  const data = await db
    .collection("reviews")
    .find({ userId: req.user!.id })
    .sort({ createdAt: -1 })
    .toArray();
  res.json({ success: true, data });
});

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Review is too short").max(2000),
});

/** Create a review — verified purchasers only, one per product per buyer. */
router.post("/", verifyToken, verifyBuyer, async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success || !ObjectId.isValid(parsed.data?.productId ?? ""))
    throw new HttpError(400, parsed.error?.issues[0]?.message ?? "Invalid review");
  const { productId, rating, comment } = parsed.data;
  const db = await getDb();
  const product = await db.collection("products").findOne({ _id: new ObjectId(productId) });
  if (!product) throw new HttpError(404, "Product not found");
  if (String(product.sellerId) === req.user!.id)
    throw new HttpError(403, "Sellers cannot review their own products");

  const purchased = await db.collection("orders").findOne({
    buyerId: req.user!.id,
    paymentStatus: "paid",
    "items.productId": productId,
  });
  if (!purchased) throw new HttpError(403, "Only verified purchasers can review this product");

  const existing = await db.collection("reviews").findOne({ productId, userId: req.user!.id });
  if (existing) throw new HttpError(409, "You have already reviewed this product");

  const user = await db.collection("user").findOne({ _id: new ObjectId(req.user!.id) });
  const doc = {
    productId,
    productName: product.name,
    sellerId: String(product.sellerId),
    userId: req.user!.id,
    userName: user?.storeName ?? user?.name ?? req.user!.email,
    userImage: user?.image ?? null,
    rating,
    comment,
    moderated: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const inserted = await db.collection("reviews").insertOne(doc as never);
  await recomputeRating(productId);
  res.status(201).json({ success: true, data: { ...doc, _id: inserted.insertedId } });
});

const updateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(3).max(2000).optional(),
});

async function ownReview(userId: string, id: string) {
  if (!ObjectId.isValid(id)) throw new HttpError(404, "Review not found");
  const db = await getDb();
  const review = await db.collection("reviews").findOne({ _id: new ObjectId(id), userId });
  if (!review) throw new HttpError(404, "Review not found");
  return review;
}

router.put("/:id", verifyToken, verifyBuyer, async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid review update");
  const review = await ownReview(req.user!.id, String(req.params.id));
  const db = await getDb();
  await db.collection("reviews").updateOne(
    { _id: review._id },
    { $set: { ...parsed.data, updatedAt: new Date() } }
  );
  await recomputeRating(String(review.productId));
  res.json({ success: true, message: "Review updated" });
});

router.delete("/:id", verifyToken, verifyBuyer, async (req, res) => {
  const review = await ownReview(req.user!.id, String(req.params.id));
  const db = await getDb();
  await db.collection("reviews").deleteOne({ _id: review._id });
  await recomputeRating(String(review.productId));
  res.json({ success: true, message: "Review deleted" });
});

export default router;
