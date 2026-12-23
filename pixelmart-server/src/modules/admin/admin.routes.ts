import { Router, RequestHandler } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "../../config/db";
import { verifyToken, verifyAdmin } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";
import { listCoupons, saveCoupons, type Coupon } from "../../config/coupons";
import { recomputeRating } from "../reviews/reviews.routes";
import { toInt, str, escapeRegex } from "../../utils/helpers";

const router = Router();
const adminOnly: RequestHandler[] = [verifyToken, verifyAdmin];
const oid = (id: string) => {
  if (!ObjectId.isValid(id)) throw new HttpError(404, "Not found");
  return new ObjectId(id);
};

// --- Overview statistics (aggregation pipelines, Challenge 3) ---
router.get("/stats", ...adminOnly, async (_req, res) => {
  const db = await getDb();
  const [users, products, monthlySales, monthlyUsers, categories] = await Promise.all([
    db.collection("user").aggregate([
      { $group: { _id: { role: "$role", status: "$status" }, count: { $sum: 1 } } },
    ]).toArray(),
    db.collection("products").aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]).toArray(),
    db.collection("orders").aggregate([
      { $match: { paymentStatus: "paid" } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, revenue: { $sum: "$total" }, orders: { $sum: 1 } } },
      { $sort: { _id: -1 } },
      { $limit: 6 },
    ]).toArray(),
    db.collection("user").aggregate([
      { $match: { createdAt: { $type: "date" } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
      { $limit: 6 },
    ]).toArray(),
    db.collection("products").aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]).toArray(),
  ]);

  const roleCounts: Record<string, number> = {};
  let totalUsers = 0;
  for (const r of users) {
    roleCounts[r._id.role ?? "buyer"] = (roleCounts[r._id.role ?? "buyer"] ?? 0) + r.count;
    totalUsers += r.count;
  }
  const statusCounts: Record<string, number> = {};
  for (const p of products) statusCounts[p._id] = p.count;

  const [orderAgg] = await db.collection("orders").aggregate([
    { $group: { _id: null, total: { $sum: 1 }, grossRevenue: { $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$total", 0] } } } },
  ]).toArray();

  res.json({
    success: true,
    data: {
      totalUsers,
      totalSellers: roleCounts.seller ?? 0,
      totalBuyers: roleCounts.buyer ?? 0,
      totalAdmins: roleCounts.admin ?? 0,
      totalProducts: products.reduce((s, p) => s + p.count, 0),
      pendingProducts: statusCounts.pending ?? 0,
      approvedProducts: statusCounts.approved ?? 0,
      rejectedProducts: statusCounts.rejected ?? 0,
      totalOrders: orderAgg?.total ?? 0,
      grossRevenue: orderAgg?.grossRevenue ?? 0,
      monthlySales: monthlySales.slice().reverse().map((m) => ({ month: m._id, revenue: m.revenue, orders: m.orders })),
      monthlyUsers: monthlyUsers.slice().reverse().map((m) => ({ month: m._id, count: m.count })),
      categoryDistribution: categories.map((c) => ({ category: c._id, count: c.count })),
    },
  });
});

// --- Users ---
router.get("/users", ...adminOnly, async (req, res) => {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (str(req.query.role)) filter.role = str(req.query.role);
  if (str(req.query.status)) filter.status = str(req.query.status);
  const q = str(req.query.search);
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const page = toInt(req.query.page, 1, 1, 10000);
  const limit = toInt(req.query.limit, 20, 1, 100);
  const [total, rawData] = await Promise.all([
    db.collection("user").countDocuments(filter),
    db
      .collection("user")
      .find(filter, { projection: { name: 1, email: 1, image: 1, role: 1, status: 1, phone: 1, bio: 1, storeName: 1, sellerVerified: 1, verificationStatus: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
  ]);
  const data = rawData.map((u) => ({ ...u, id: String(u._id) }));
  res.json({ success: true, data, pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

const userPatch = z.object({
  role: z.enum(["admin", "seller", "buyer"]).optional(),
  status: z.enum(["active", "blocked"]).optional(),
});

router.patch("/users/:id", ...adminOnly, async (req, res) => {
  const parsed = userPatch.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid role/status");
  const db = await getDb();
  const target = await db.collection("user").findOne({ _id: oid(String(req.params.id)) });
  if (!target) throw new HttpError(404, "User not found");

  const losingAdmin = target.role === "admin" && target.status !== "blocked";
  const removesAdmin = parsed.data.role && parsed.data.role !== "admin";
  const blocksAdmin = parsed.data.status === "blocked";
  if (losingAdmin && (removesAdmin || blocksAdmin)) {
    const activeAdmins = await db.collection("user").countDocuments({ role: "admin", status: { $ne: "blocked" } });
    if (activeAdmins <= 1) throw new HttpError(409, "Cannot demote or block the only active admin");
  }

  const $set: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.role) $set.role = parsed.data.role;
  if (parsed.data.status) $set.status = parsed.data.status;
  await db.collection("user").updateOne({ _id: target._id }, { $set });
  // Blocking revokes live Better Auth sessions immediately (both ID forms stored by the adapter).
  if (parsed.data.status === "blocked") {
    await db
      .collection("session")
      .deleteMany({ $or: [{ userId: target._id }, { userId: String(target._id) }] });
  }
  // Demoting a seller archives their live products (they may no longer sell).
  if (parsed.data.role && parsed.data.role !== "seller" && target.role === "seller") {
    await db.collection("products").updateMany(
      { sellerId: String(target._id), status: "approved" },
      { $set: { status: "archived", updatedAt: new Date() } }
    );
  }
  res.json({ success: true, message: "User updated" });
});

// --- Seller applications ---
router.get("/seller-applications", ...adminOnly, async (req, res) => {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (str(req.query.status)) filter.status = str(req.query.status);
  const data = await db
    .collection("sellerApplications")
    .aggregate([
      { $match: filter },
      { $sort: { createdAt: -1 } },
      { $addFields: { uid: { $toObjectId: "$userId" } } },
      { $lookup: { from: "user", localField: "uid", foreignField: "_id", as: "u" } },
      { $unwind: { path: "$u", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          userId: 1,
          email: 1,
          storeName: 1,
          storeDescription: 1,
          phone: 1,
          portfolioUrl: 1,
          status: 1,
          rejectionReason: 1,
          reviewedBy: 1,
          reviewedAt: 1,
          createdAt: 1,
          updatedAt: 1,
          u: { name: 1, image: 1, role: 1, status: 1, createdAt: 1 },
        },
      },
    ])
    .toArray();
  res.json({ success: true, data });
});

const decision = z.object({
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(1000).optional(),
});

router.patch("/seller-applications/:id", ...adminOnly, async (req, res) => {
  const parsed = decision.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "decision must be approve or reject");
  const db = await getDb();
  const app = await db.collection("sellerApplications").findOne({ _id: oid(String(req.params.id)) });
  if (!app) throw new HttpError(404, "Application not found");
  if (app.status !== "pending") throw new HttpError(409, "Application already reviewed");

  const now = new Date();
  const status = parsed.data.decision === "approve" ? "approved" : "rejected";
  await db.collection("sellerApplications").updateOne(
    { _id: app._id },
    { $set: { status, rejectionReason: status === "rejected" ? parsed.data.reason ?? null : null, reviewedBy: req.user!.id, reviewedAt: now, updatedAt: now } }
  );
  if (status === "approved") {
    // Approval automatically promotes the user: Buyer -> Seller, with their store details.
    await db.collection("user").updateOne(
      { _id: oid(String(app.userId)) },
      {
        $set: {
          role: "seller",
          storeName: app.storeName,
          storeDescription: app.storeDescription,
          updatedAt: now,
        },
      }
    );
  }
  res.json({ success: true, message: `Application ${status}` });
});

// --- Seller verifications (optional feature) ---
router.get("/verifications", ...adminOnly, async (_req, res) => {
  const db = await getDb();
  const data = await db
    .collection("user")
    .find(
      { verificationStatus: { $in: ["pending"] } },
      { projection: { name: 1, email: 1, image: 1, storeName: 1, verificationInfo: 1, verificationAppliedAt: 1, createdAt: 1 } }
    )
    .sort({ verificationAppliedAt: -1 })
    .toArray();
  res.json({ success: true, data });
});

router.patch("/users/:id/verification", ...adminOnly, async (req, res) => {
  const parsed = decision.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "decision must be approve or reject");
  const db = await getDb();
  const approved = parsed.data.decision === "approve";
  await db.collection("user").updateOne(
    { _id: oid(String(req.params.id)) },
    {
      $set: {
        verificationStatus: approved ? "approved" : "rejected",
        sellerVerified: approved,
        verificationReviewedAt: new Date(),
        updatedAt: new Date(),
      },
    }
  );
  res.json({ success: true, message: approved ? "Seller verified" : "Verification rejected" });
});

// --- Product moderation ---
router.get("/products", ...adminOnly, async (req, res) => {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (str(req.query.status)) filter.status = str(req.query.status);
  const q = str(req.query.search);
  if (q) filter.name = new RegExp(escapeRegex(q), "i");
  const page = toInt(req.query.page, 1, 1, 10000);
  const limit = toInt(req.query.limit, 20, 1, 100);
  const [total, data] = await Promise.all([
    db.collection("products").countDocuments(filter),
    db.collection("products").find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
  ]);
  res.json({ success: true, data, pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

const moderation = z.object({
  action: z.enum(["approve", "reject", "archive"]),
  reason: z.string().trim().max(1000).optional(),
});

router.patch("/products/:id", ...adminOnly, async (req, res) => {
  const parsed = moderation.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid moderation action");
  if (parsed.data.action === "reject" && !parsed.data.reason?.trim())
    throw new HttpError(400, "A rejection reason is required");
  const db = await getDb();
  const product = await db.collection("products").findOne({ _id: oid(String(req.params.id)) });
  if (!product) throw new HttpError(404, "Product not found");
  const status = parsed.data.action === "approve" ? "approved" : parsed.data.action === "reject" ? "rejected" : "archived";
  await db.collection("products").updateOne(
    { _id: product._id },
    {
      $set: {
        status,
        rejectionReason: status === "rejected" ? parsed.data.reason : null,
        reviewedBy: req.user!.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      },
    }
  );
  res.json({ success: true, message: `Product ${status}` });
});

router.delete("/products/:id", ...adminOnly, async (req, res) => {
  const db = await getDb();
  const r = await db.collection("products").deleteOne({ _id: oid(String(req.params.id)) });
  if (!r.deletedCount) throw new HttpError(404, "Product not found");
  res.json({ success: true, message: "Product deleted" });
});

// --- Orders & payments (read-only for admins; never marked paid manually) ---
router.get("/orders", ...adminOnly, async (req, res) => {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (str(req.query.status)) filter.status = str(req.query.status);
  if (str(req.query.paymentStatus)) filter.paymentStatus = str(req.query.paymentStatus);
  const q = str(req.query.search);
  if (q) {
    const orConditions: Record<string, unknown>[] = [
      { buyerEmail: new RegExp(escapeRegex(q), "i") },
      { transactionId: new RegExp(escapeRegex(q), "i") },
    ];
    if (ObjectId.isValid(q)) orConditions.push({ _id: new ObjectId(q) });
    else if (/^[a-f0-9]{6,24}$/i.test(q)) {
      // Partial Order-ID prefix search via string match on _id.
      const idHits = await db
        .collection("orders")
        .aggregate([
          { $match: { $expr: { $regexMatch: { input: { $toString: "$_id" }, regex: `^${escapeRegex(q)}`, options: "i" } } } },
          { $project: { _id: 1 } },
          { $limit: 50 },
        ])
        .toArray();
      if (idHits.length) orConditions.push({ _id: { $in: idHits.map((d) => d._id) } });
    }
    filter.$or = orConditions;
  }
  const page = toInt(req.query.page, 1, 1, 10000);
  const limit = toInt(req.query.limit, 20, 1, 100);
  const [total, data] = await Promise.all([
    db.collection("orders").countDocuments(filter),
    db.collection("orders").find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
  ]);
  res.json({ success: true, data, pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

router.get("/payments", ...adminOnly, async (req, res) => {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (str(req.query.status)) filter.status = str(req.query.status);
  const q = str(req.query.search);
  if (q) filter.transactionId = new RegExp(escapeRegex(q), "i");
  const page = toInt(req.query.page, 1, 1, 10000);
  const limit = toInt(req.query.limit, 20, 1, 100);
  const [total, raw] = await Promise.all([
    db.collection("payments").countDocuments(filter),
    db.collection("payments").find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
  ]);
  // Resolve buyer email for payments created before buyerEmail was stored.
  const orderIds = [...new Set(raw.map((p) => String(p.orderId)))].filter((id) => ObjectId.isValid(id));
  const orders = orderIds.length
    ? await db.collection("orders").find({ _id: { $in: orderIds.map((id) => new ObjectId(id)) } }, { projection: { buyerEmail: 1 } }).toArray()
    : [];
  const emailByOrder = new Map(orders.map((o) => [String(o._id), o.buyerEmail as string]));
  const data = raw.map((p) => ({ ...p, buyerEmail: (p.buyerEmail as string) ?? emailByOrder.get(String(p.orderId)) ?? null }));
  res.json({ success: true, data, pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

// --- Review moderation (soft-hide with a required reason) ---
router.get("/reviews", ...adminOnly, async (req, res) => {
  const db = await getDb();
  const page = toInt(req.query.page, 1, 1, 10000);
  const limit = toInt(req.query.limit, 20, 1, 100);
  const [total, data] = await Promise.all([
    db.collection("reviews").countDocuments({}),
    db.collection("reviews").find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
  ]);
  res.json({ success: true, data, pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

router.delete("/reviews/:id", ...adminOnly, async (req, res) => {
  const reason = str(req.body?.reason) ?? str(req.query.reason);
  if (!reason) throw new HttpError(400, "A moderation reason is required");
  const db = await getDb();
  const review = await db.collection("reviews").findOne({ _id: oid(String(req.params.id)) });
  if (!review) throw new HttpError(404, "Review not found");
  await db.collection("reviews").updateOne(
    { _id: review._id },
    { $set: { moderated: true, moderationReason: reason, moderatedBy: req.user!.id, moderatedAt: new Date() } }
  );
  await recomputeRating(String(review.productId));
  res.json({ success: true, message: "Review removed" });
});

// --- Coupons (embedded in the platform-config document) ---
const couponSchema = z.object({
  code: z.string().trim().min(3).max(40),
  percentOff: z.coerce.number().min(1).max(100),
  expiresAt: z.string().datetime().nullable().optional(),
  usageLimit: z.coerce.number().int().min(1).nullable().optional(),
  active: z.boolean().default(true),
});

router.get("/coupons", ...adminOnly, async (_req, res) => {
  res.json({ success: true, data: await listCoupons() });
});

router.post("/coupons", ...adminOnly, async (req, res) => {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid coupon");
  const coupons = await listCoupons();
  const code = parsed.data.code.toUpperCase();
  if (coupons.some((c) => c.code.toUpperCase() === code)) throw new HttpError(409, "Coupon code already exists");
  const coupon: Coupon = {
    code,
    percentOff: parsed.data.percentOff,
    expiresAt: parsed.data.expiresAt ?? null,
    usageLimit: parsed.data.usageLimit ?? null,
    usedCount: 0,
    active: parsed.data.active,
    createdAt: new Date().toISOString(),
  };
  await saveCoupons([...coupons, coupon]);
  res.status(201).json({ success: true, data: coupon });
});

router.patch("/coupons/:code", ...adminOnly, async (req, res) => {
  const schema = couponSchema.partial();
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid coupon update");
  const coupons = await listCoupons();
  const idx = coupons.findIndex((c) => c.code.toUpperCase() === String(req.params.code).toUpperCase());
  if (idx === -1) throw new HttpError(404, "Coupon not found");
  coupons[idx] = { ...coupons[idx], ...parsed.data, code: parsed.data.code?.toUpperCase() ?? coupons[idx].code };
  await saveCoupons(coupons);
  res.json({ success: true, data: coupons[idx] });
});

router.delete("/coupons/:code", ...adminOnly, async (req, res) => {
  const coupons = (await listCoupons()).filter((c) => c.code.toUpperCase() !== String(req.params.code).toUpperCase());
  await saveCoupons(coupons);
  res.json({ success: true, message: "Coupon deleted" });
});

export default router;
