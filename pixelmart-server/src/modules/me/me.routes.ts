import { Router } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "../../config/db";
import { verifyToken, verifyBuyer, verifySeller } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";
import { PUBLIC_PROJECTION } from "../products/products.service";

const router = Router();

const PROFILE_FIELDS = ["name", "image", "phone", "bio", "storeName", "storeDescription"] as const;

async function ownUser(id: string) {
  const db = await getDb();
  const user = await db.collection("user").findOne({ _id: new ObjectId(id) });
  if (!user) throw new HttpError(404, "User not found");
  return user;
}

/** Current user (fresh from DB, never trusting the token payload beyond `sub`). */
router.get("/", verifyToken, async (req, res) => {
  const u = await ownUser(req.user!.id);
  res.json({
    success: true,
    user: {
      id: String(u._id),
      name: u.name,
      email: u.email,
      image: u.image ?? null,
      role: u.role ?? "buyer",
      status: u.status ?? "active",
      phone: u.phone ?? "",
      bio: u.bio ?? "",
      storeName: u.storeName ?? "",
      storeDescription: u.storeDescription ?? "",
      sellerVerified: u.sellerVerified === true,
      verificationStatus: u.verificationStatus ?? "none",
      wishlist: u.wishlist ?? [],
      createdAt: u.createdAt,
    },
  });
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  image: z.string().url().max(1000).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
  storeName: z.string().trim().min(2).max(80).optional().or(z.literal("")),
  storeDescription: z.string().trim().max(1000).optional().or(z.literal("")),
});

/**
 * Profile update. Role and account status are deliberately NOT in the schema —
 * they can never be changed here (or anywhere client-controlled).
 */
router.patch("/profile", verifyToken, async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid profile data");
  const data = parsed.data;
  if ((data.storeName || data.storeDescription) && req.user!.role !== "seller")
    throw new HttpError(403, "Only sellers can edit store details");

  const $set: Record<string, unknown> = { updatedAt: new Date() };
  for (const f of PROFILE_FIELDS) if (data[f] !== undefined) $set[f] = data[f];

  const db = await getDb();
  await db.collection("user").updateOne({ _id: new ObjectId(req.user!.id) }, { $set });

  // Keep denormalised reviewer name/photo in sync after a profile rename.
  if (data.name !== undefined || data.image !== undefined) {
    const fresh = await db.collection("user").findOne({ _id: new ObjectId(req.user!.id) });
    if (fresh) {
      await db
        .collection("reviews")
        .updateMany({ userId: req.user!.id }, { $set: { userName: fresh.name, userImage: fresh.image ?? null } });
    }
  }

  // Keep the denormalised seller name on products in sync with a store rename.
  if (req.user!.role === "seller" && data.storeName) {
    await db
      .collection("products")
      .updateMany({ sellerId: req.user!.id }, { $set: { sellerName: data.storeName, updatedAt: new Date() } });
  }
  res.json({ success: true, message: "Profile updated" });
});

/** Buyer dashboard statistics via aggregation over the buyer's paid orders. */
router.get("/buyer-stats", verifyToken, verifyBuyer, async (req, res) => {
  const db = await getDb();
  const buyerId = req.user!.id;
  const [agg] = await db
    .collection("orders")
    .aggregate([
      { $match: { buyerId, paymentStatus: "paid" } },
      {
        $group: {
          _id: null,
          totalPurchases: { $sum: 1 },
          totalSpent: { $sum: "$total" },
          downloadable: { $sum: { $size: { $ifNull: ["$items", []] } } },
        },
      },
    ])
    .toArray();
  const [reviewCount, recentOrders] = await Promise.all([
    db.collection("reviews").countDocuments({ userId: buyerId }),
    db.collection("orders").find({ buyerId }).sort({ createdAt: -1 }).limit(5).toArray(),
  ]);
  res.json({
    success: true,
    data: {
      totalPurchases: agg?.totalPurchases ?? 0,
      totalSpent: agg?.totalSpent ?? 0,
      downloadableProducts: agg?.downloadable ?? 0,
      totalReviews: reviewCount,
      recentOrders,
    },
  });
});

// ---- Wishlist (embedded on the user document) ----

router.get("/wishlist", verifyToken, verifyBuyer, async (req, res) => {
  const u = await ownUser(req.user!.id);
  const ids = ((u.wishlist as string[]) ?? []).filter((id) => ObjectId.isValid(id));
  if (!ids.length) return res.json({ success: true, data: [] });
  const db = await getDb();
  const docs = await db
    .collection("products")
    .find(
      { _id: { $in: ids.map((id) => new ObjectId(id)) }, status: "approved" },
      { projection: PUBLIC_PROJECTION }
    )
    .toArray();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  res.json({ success: true, data: ids.map((id) => byId.get(id)).filter(Boolean) });
});

const wishlistSchema = z.object({ productId: z.string().min(1) });

router.post("/wishlist", verifyToken, verifyBuyer, async (req, res) => {
  const parsed = wishlistSchema.safeParse(req.body);
  if (!parsed.success || !ObjectId.isValid(parsed.data.productId))
    throw new HttpError(400, "Invalid product");
  const db = await getDb();
  const product = await db.collection("products").findOne({
    _id: new ObjectId(parsed.data.productId),
    status: "approved",
  });
  if (!product) throw new HttpError(404, "Product not found");
  await db
    .collection("user")
    .updateOne(
      { _id: new ObjectId(req.user!.id) },
      { $addToSet: { wishlist: parsed.data.productId } }
    );
  res.json({ success: true, message: "Added to wishlist" });
});

router.delete("/wishlist/:productId", verifyToken, verifyBuyer, async (req, res) => {
  const db = await getDb();
  await db
    .collection("user")
    .updateOne(
      { _id: new ObjectId(req.user!.id) },
      { $pull: { wishlist: String(req.params.productId) } } as never
    );
  res.json({ success: true, message: "Removed from wishlist" });
});

// ---- Seller verification application (optional feature) ----

const verificationSchema = z.object({
  // A portfolio link (or uploaded photo URL) is required evidence for verification.
  portfolioUrl: z.string().url("A valid portfolio URL (or uploaded photo) is required").max(500),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

router.post("/verification", verifyToken, verifySeller, async (req, res) => {
  const parsed = verificationSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid data");
  const db = await getDb();
  await db.collection("user").updateOne(
    { _id: new ObjectId(req.user!.id) },
    {
      $set: {
        verificationStatus: "pending",
        verificationInfo: parsed.data,
        verificationAppliedAt: new Date(),
        updatedAt: new Date(),
      },
    }
  );
  res.json({ success: true, message: "Verification application submitted" });
});

export default router;
