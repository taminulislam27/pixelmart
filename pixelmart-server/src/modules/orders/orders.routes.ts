import { Router } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "../../config/db";
import { verifyToken, verifyBuyer } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";
import { checkCoupon, redeemCoupon } from "../../config/coupons";
import { initPayment } from "../../utils/sslcommerz";

const router = Router();

const checkoutSchema = z.object({
  productIds: z.array(z.string()).min(1, "Cart is empty").max(20),
  couponCode: z.string().trim().max(40).optional().or(z.literal("")),
});

async function loadApproved(ids: string[]) {
  const unique = [...new Set(ids)];
  for (const id of unique) if (!ObjectId.isValid(id)) throw new HttpError(400, "Invalid product");
  const db = await getDb();
  const products = await db
    .collection("products")
    .find({ _id: { $in: unique.map((i) => new ObjectId(i)) }, status: "approved" })
    .toArray();
  if (products.length !== unique.length) throw new HttpError(404, "Some products are not available");
  // Blocked/demoted sellers' products cannot be bought even if still approved.
  const sellerIds = [...new Set(products.map((p) => String(p.sellerId)))];
  const activeSellers = await db
    .collection("user")
    .find(
      { _id: { $in: sellerIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id)) }, role: "seller", status: { $ne: "blocked" } },
      { projection: { _id: 1 } }
    )
    .toArray();
  if (activeSellers.length !== sellerIds.length)
    throw new HttpError(404, "Some products are not available");
  return { db, products };
}

async function summarise(productIds: string[], couponCode?: string) {
  const { products } = await loadApproved(productIds);
  const subtotal = products.reduce((s, p) => s + Number(p.finalPrice), 0);
  const check = await checkCoupon(couponCode || undefined, subtotal);
  if (!check.ok) throw new HttpError(400, check.message);
  return { products, subtotal, discount: check.discount, total: subtotal - check.discount };
}

/** Price preview for the checkout page (server-calculated, incl. coupon validation). */
router.post("/preview", verifyToken, verifyBuyer, async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid cart");
  const s = await summarise(parsed.data.productIds, parsed.data.couponCode);
  res.json({
    success: true,
    data: {
      items: s.products.map((p) => ({
        productId: String(p._id),
        name: p.name,
        thumbnail: p.thumbnail,
        price: p.price,
        finalPrice: p.finalPrice,
      })),
      subtotal: s.subtotal,
      discount: s.discount,
      total: s.total,
    },
  });
});

/**
 * Create the order and initiate payment. Prices are always re-read from MongoDB —
 * client-sent amounts are never trusted. Payment is initiated and later verified
 * by this server (SSLCommerz), never by the browser.
 */
router.post("/checkout", verifyToken, verifyBuyer, async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid cart");
  const { productIds, couponCode } = parsed.data;
  const s = await summarise(productIds, couponCode);
  const db = await getDb();
  const now = new Date();
  const tranId = `PM${now.getTime()}${Math.floor(Math.random() * 9000 + 1000)}`;

  const order = {
    buyerId: req.user!.id,
    buyerEmail: req.user!.email,
    items: s.products.map((p) => ({
      productId: String(p._id),
      sellerId: String(p.sellerId),
      productName: p.name,
      thumbnail: p.thumbnail,
      fileType: p.fileType,
      price: Number(p.finalPrice),
      listPrice: Number(p.price),
      qty: 1,
      fileKey: String(p.fileKey ?? ""), // snapshot so paid downloads survive product deletion (stripped on read)
      productUpdatedAt: p.updatedAt,
    })),
    subtotal: s.subtotal,
    discountAmount: s.discount,
    couponCode: couponCode ? couponCode.toUpperCase() : null,
    total: s.total,
    currency: "BDT",
    status: "pending",
    paymentStatus: "unpaid",
    transactionId: tranId,
    gateway: "sslcommerz",
    createdAt: now,
    updatedAt: now,
    paidAt: null,
  };
  const inserted = await db.collection("orders").insertOne(order as never);
  const orderId = String(inserted.insertedId);

  await db.collection("payments").insertOne({
    orderId,
    buyerId: req.user!.id,
    buyerEmail: req.user!.email,
    transactionId: tranId,
    amount: s.total,
    currency: "BDT",
    gateway: "sslcommerz",
    status: "pending",
    createdAt: now,
    updatedAt: now,
  } as never);

  if (couponCode) await redeemCoupon(couponCode);

  // 100% coupon: free order — mark paid immediately without the gateway.
  if (s.total <= 0) {
    await db.collection("orders").updateOne(
      { _id: inserted.insertedId },
      { $set: { status: "paid", paymentStatus: "paid", paidAt: now, updatedAt: now } }
    );
    await db.collection("payments").updateOne(
      { transactionId: tranId },
      { $set: { status: "paid", validatedAt: now, updatedAt: now } }
    );
    for (const item of order.items) {
      await db
        .collection("products")
        .updateOne({ _id: new ObjectId(item.productId) }, { $inc: { totalSales: item.qty } });
    }
    return res.status(201).json({
      success: true,
      data: { orderId, tranId, paymentUrl: null, free: true },
    });
  }

  const paymentUrl = await initPayment({
    tranId,
    totalAmount: s.total,
    customerName: req.user!.email.split("@")[0],
    customerEmail: req.user!.email,
    productName: s.products.map((p) => p.name).join(", "),
    orderId,
  });

  res.status(201).json({ success: true, data: { orderId, tranId, paymentUrl } });
});

/** Flag items whose product was updated after purchase (update notifications). */
async function enrichOrders(orders: Record<string, unknown>[]) {
  const db = await getDb();
  const ids = [...new Set(orders.flatMap((o) => ((o.items as { productId: string }[]) ?? []).map((i) => i.productId)))];
  const valid = ids.filter((id) => ObjectId.isValid(id));
  const products = valid.length
    ? await db.collection("products").find({ _id: { $in: valid.map((i) => new ObjectId(i)) } }, { projection: { updatedAt: 1 } }).toArray()
    : [];
  const updatedById = new Map(products.map((p) => [String(p._id), p.updatedAt]));
  return orders.map((o) => ({
    ...o,
    items: ((o.items as Record<string, unknown>[]) ?? []).map((item) => {
      const { fileKey: _omitFileKey, ...publicItem } = item; // never expose storage keys
      const current = updatedById.get(String(item.productId));
      const atPurchase = item.productUpdatedAt ? new Date(String(item.productUpdatedAt)) : null;
      return {
        ...publicItem,
        currentUpdatedAt: current ?? null,
        hasUpdate: Boolean(current && atPurchase && new Date(current) > atPurchase),
      };
    }),
  }));
}

router.get("/mine", verifyToken, verifyBuyer, async (req, res) => {
  const db = await getDb();
  const orders = await db
    .collection("orders")
    .find({ buyerId: req.user!.id })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
  res.json({ success: true, data: await enrichOrders(orders as never) });
});

router.get("/mine/:id", verifyToken, verifyBuyer, async (req, res) => {
  if (!ObjectId.isValid(String(req.params.id))) throw new HttpError(404, "Order not found");
  const db = await getDb();
  const order = await db.collection("orders").findOne({
    _id: new ObjectId(String(req.params.id)),
    buyerId: req.user!.id,
  });
  if (!order) throw new HttpError(404, "Order not found");
  const [enriched] = await enrichOrders([order as never]);
  res.json({ success: true, data: enriched });
});

/** Used by the payment result pages to show fresh status after a reload. */
router.get("/by-tran/:tranId", verifyToken, async (req, res) => {
  const db = await getDb();
  const order = await db.collection("orders").findOne({ transactionId: String(req.params.tranId) });
  if (!order || (order.buyerId !== req.user!.id && req.user!.role !== "admin"))
    throw new HttpError(404, "Order not found");
  const items = ((order.items as Record<string, unknown>[]) ?? []).map(({ fileKey: _k, ...rest }) => rest);
  res.json({ success: true, data: { ...order, items } });
});

export default router;
