import { Router, RequestHandler } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "../../config/db";
import { verifyToken, verifySeller } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";
import { createSignedUpload } from "../../utils/storage";
import { toInt, str } from "../../utils/helpers";

const router = Router();
const sellerOnly: RequestHandler[] = [verifyToken, verifySeller];
const COMMISSION = 0.1; // platform takes 10%; seller keeps 90%

// Post-coupon allocated item gross: item price scaled by (order total / subtotal),
// so a coupon discount is shared proportionally instead of absorbed by the platform.
const ALLOCATED_GROSS = {
  $multiply: [
    "$items.price",
    "$items.qty",
    { $cond: [{ $gt: ["$subtotal", 0] }, { $divide: ["$total", "$subtotal"] }, 1] },
  ],
};

const productSchema = z.object({
  name: z.string().trim().min(3, "Product name is required").max(150),
  categorySlug: z.string().trim().min(1, "Category is required"),
  shortDescription: z.string().trim().min(10, "Short description is required").max(300),
  description: z.string().trim().min(30, "Full description must be at least 30 characters").max(10000),
  thumbnail: z.string().url("Thumbnail image URL is required"),
  previews: z.array(z.string().url()).max(8).default([]),
  price: z.coerce.number().positive("Regular price must be greater than 0"),
  discountPrice: z.coerce.number().positive().nullable().optional(),
  tags: z.array(z.string().trim().max(40)).max(12).default([]),
  fileType: z.string().trim().min(1, "File type is required").max(20),
  fileSize: z.coerce.number().min(0).max(50 * 1024 * 1024, "File exceeds the 50 MB limit").default(0),
  fileKey: z.string().max(500).optional().or(z.literal("")),
}).refine((d) => !d.discountPrice || d.discountPrice < d.price, {
  message: "Discount price must be lower than the regular price",
  path: ["discountPrice"],
});

const FILE_TYPES = ["ZIP", "PDF", "PSD", "FIG", "AI", "PPTX", "EPUB", "SVG"];
const assertFileType = (ft: string) => {
  if (!FILE_TYPES.includes(ft.toUpperCase())) throw new HttpError(400, `Unsupported file type: ${ft}`);
};

const finalPriceOf = (price: number, discount?: number | null) =>
  discount && discount > 0 && discount < price ? discount : price;

async function categoryName(slug: string) {
  const db = await getDb();
  const cat = await db.collection("categories").findOne({ slug, active: true });
  if (!cat) throw new HttpError(400, "Unknown category");
  return String(cat.name);
}

async function assertOwnKey(sellerId: string, fileKey?: string) {
  if (fileKey && !fileKey.startsWith(`products/${sellerId}/`) && !fileKey.startsWith("seed/"))
    throw new HttpError(400, "Invalid file reference");
}

// --- Private file upload: Express issues a signed Supabase upload URL ---
router.post("/uploads/sign", ...sellerOnly, async (req, res) => {
  const schema = z.object({ fileName: z.string().min(1).max(200) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "fileName is required");
  const { key, signedUrl } = await createSignedUpload(req.user!.id, parsed.data.fileName);
  res.json({ success: true, data: { key, signedUrl } });
});

// --- Products ---
router.post("/products", ...sellerOnly, async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid product");
  const d = parsed.data;
  assertFileType(d.fileType);
  await assertOwnKey(req.user!.id, d.fileKey);
  const [db, category, seller] = await Promise.all([
    getDb(),
    categoryName(d.categorySlug),
    getDb().then((x) => x.collection("user").findOne({ _id: new ObjectId(req.user!.id) })),
  ]);
  const now = new Date();
  const doc = {
    name: d.name,
    category,
    categorySlug: d.categorySlug,
    shortDescription: d.shortDescription,
    description: d.description,
    thumbnail: d.thumbnail,
    previews: d.previews,
    price: d.price,
    discountPrice: finalPriceOf(d.price, d.discountPrice) < d.price ? d.discountPrice : null,
    finalPrice: finalPriceOf(d.price, d.discountPrice),
    tags: d.tags,
    fileType: d.fileType.toUpperCase(),
    fileSize: d.fileSize,
    fileKey: d.fileKey ?? "",
    sellerId: req.user!.id,
    sellerName: seller?.storeName ?? seller?.name ?? req.user!.email,
    status: "pending", // new products always need Admin approval
    rejectionReason: null,
    ratingAvg: 0,
    ratingCount: 0,
    totalSales: 0,
    createdAt: now,
    updatedAt: now,
  };
  const inserted = await db.collection("products").insertOne(doc as never);
  res.status(201).json({ success: true, data: { ...doc, _id: inserted.insertedId } });
});

router.get("/products", ...sellerOnly, async (req, res) => {
  const db = await getDb();
  const data = await db
    .collection("products")
    .find({ sellerId: req.user!.id })
    .sort({ createdAt: -1 })
    .toArray();
  res.json({ success: true, data });
});

async function ownProduct(sellerId: string, id: string) {
  if (!ObjectId.isValid(id)) throw new HttpError(404, "Product not found");
  const db = await getDb();
  const product = await db.collection("products").findOne({ _id: new ObjectId(id), sellerId });
  if (!product) throw new HttpError(404, "Product not found");
  return product;
}

router.put("/products/:id", ...sellerOnly, async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid product");
  const d = parsed.data;
  assertFileType(d.fileType);
  await ownProduct(req.user!.id, String(req.params.id));
  await assertOwnKey(req.user!.id, d.fileKey);
  const category = await categoryName(d.categorySlug);
  const db = await getDb();
  await db.collection("products").updateOne(
    { _id: new ObjectId(String(req.params.id)) },
    {
      $set: {
        name: d.name,
        category,
        categorySlug: d.categorySlug,
        shortDescription: d.shortDescription,
        description: d.description,
        thumbnail: d.thumbnail,
        previews: d.previews,
        price: d.price,
        discountPrice: finalPriceOf(d.price, d.discountPrice) < d.price ? d.discountPrice : null,
        finalPrice: finalPriceOf(d.price, d.discountPrice),
        tags: d.tags,
        fileType: d.fileType.toUpperCase(),
        fileSize: d.fileSize,
        ...(d.fileKey ? { fileKey: d.fileKey } : {}),
        status: "pending", // edits go back for re-approval
        rejectionReason: null,
        updatedAt: new Date(),
      },
    }
  );
  res.json({ success: true, message: "Product updated and sent for re-approval" });
});

router.patch("/products/:id/archive", ...sellerOnly, async (req, res) => {
  await ownProduct(req.user!.id, String(req.params.id));
  const db = await getDb();
  await db
    .collection("products")
    .updateOne({ _id: new ObjectId(String(req.params.id)) }, { $set: { status: "archived", updatedAt: new Date() } });
  res.json({ success: true, message: "Product archived" });
});

router.delete("/products/:id", ...sellerOnly, async (req, res) => {
  await ownProduct(req.user!.id, String(req.params.id));
  const db = await getDb();
  await db.collection("products").deleteOne({ _id: new ObjectId(String(req.params.id)) });
  res.json({ success: true, message: "Product deleted" });
});

// --- Stats / sales / earnings (aggregations over paid orders only) ---

function paidItemsMatch(sellerId: string) {
  return { paymentStatus: "paid", "items.sellerId": sellerId };
}

router.get("/stats", ...sellerOnly, async (req, res) => {
  const db = await getDb();
  const sellerId = req.user!.id;
  const [byStatus, ratingAgg, salesAgg, monthly] = await Promise.all([
    db
      .collection("products")
      .aggregate([
        { $match: { sellerId } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection("products")
      .aggregate([
        { $match: { sellerId, ratingCount: { $gt: 0 } } },
        { $group: { _id: null, avg: { $avg: "$ratingAvg" } } },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        { $match: paidItemsMatch(sellerId) },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        { $group: { _id: null, orderCount: { $sum: 1 }, gross: { $sum: ALLOCATED_GROSS } } },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        { $match: paidItemsMatch(sellerId) },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            gross: { $sum: ALLOCATED_GROSS },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 6 },
      ])
      .toArray(),
  ]);

  const counts: Record<string, number> = {};
  for (const r of byStatus) counts[r._id] = r.count;
  const gross = salesAgg[0]?.gross ?? 0;
  const bestSelling = await db
    .collection("products")
    .find({ sellerId }, { projection: { name: 1, totalSales: 1, ratingAvg: 1, status: 1 } })
    .sort({ totalSales: -1 })
    .limit(5)
    .toArray();

  res.json({
    success: true,
    data: {
      totalProducts: byStatus.reduce((s, r) => s + r.count, 0),
      approvedProducts: counts.approved ?? 0,
      pendingProducts: counts.pending ?? 0,
      rejectedProducts: counts.rejected ?? 0,
      archivedProducts: counts.archived ?? 0,
      totalSales: salesAgg[0]?.orderCount ?? 0,
      grossSales: gross,
      commission: Math.round(gross * COMMISSION),
      netEarnings: Math.round(gross * (1 - COMMISSION)),
      avgRating: ratingAgg[0]?.avg ? Math.round(ratingAgg[0].avg * 10) / 10 : 0,
      monthly: monthly.slice().reverse().map((m) => ({
        month: m._id,
        gross: m.gross,
        commission: Math.round(m.gross * COMMISSION),
        net: Math.round(m.gross * (1 - COMMISSION)),
      })),
      bestSelling,
    },
  });
});

router.get("/sales", ...sellerOnly, async (req, res) => {
  const db = await getDb();
  const sellerId = req.user!.id;
  const orders = await db
    .collection("orders")
    .aggregate([
      { $match: paidItemsMatch(sellerId) },
      { $unwind: "$items" },
      { $match: { "items.sellerId": sellerId } },
      { $sort: { createdAt: -1 } },
      { $limit: toInt(req.query.limit, 100, 1, 500) },
      {
        $project: {
          _id: 0,
          orderId: { $toString: "$_id" },
          transactionId: 1,
          buyerEmail: 1,
          date: "$createdAt",
          productName: "$items.productName",
          productId: "$items.productId",
          quantity: "$items.qty",
          price: "$items.price",
          gross: ALLOCATED_GROSS,
        },
      },
    ])
    .toArray();
  const data = orders.map((o) => ({
    ...o,
    commission: Math.round(o.gross * COMMISSION),
    netEarnings: Math.round(o.gross * (1 - COMMISSION)),
  }));
  res.json({ success: true, data });
});

// --- Reviews for my products (read-only for sellers) ---
router.get("/reviews", ...sellerOnly, async (req, res) => {
  const db = await getDb();
  const filter: Record<string, unknown> = { sellerId: req.user!.id, moderated: { $ne: true } };
  if (str(req.query.productId)) filter.productId = str(req.query.productId);
  if (req.query.rating) filter.rating = toInt(req.query.rating, 0, 1, 5);
  const data = await db.collection("reviews").find(filter).sort({ createdAt: -1 }).limit(200).toArray();
  res.json({ success: true, data });
});

router.get("/earnings", ...sellerOnly, async (req, res) => {
  const db = await getDb();
  const sellerId = req.user!.id;
  const [totals, monthly] = await Promise.all([
    db
      .collection("orders")
      .aggregate([
        { $match: paidItemsMatch(sellerId) },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        { $group: { _id: null, gross: { $sum: ALLOCATED_GROSS }, sales: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        { $match: paidItemsMatch(sellerId) },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            gross: { $sum: ALLOCATED_GROSS },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 12 },
      ])
      .toArray(),
  ]);
  const gross = totals[0]?.gross ?? 0;
  res.json({
    success: true,
    data: {
      grossSales: gross,
      commission: Math.round(gross * COMMISSION),
      netEarnings: Math.round(gross * (1 - COMMISSION)),
      totalSales: totals[0]?.sales ?? 0,
      history: monthly.slice().reverse().map((m) => ({
        month: m._id,
        gross: m.gross,
        commission: Math.round(m.gross * COMMISSION),
        net: Math.round(m.gross * (1 - COMMISSION)),
      })),
    },
  });
});

export default router;
