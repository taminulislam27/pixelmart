import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../../config/db";
import { env } from "../../config/env";
import { verifyToken } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";
import { validatePayment, type ValidationResult } from "../../utils/sslcommerz";
import { restoreCoupon } from "../../config/coupons";

const router = Router();
const client = () => env.clientUrl.replace(/\/$/, "");

async function restoreCouponForPayment(payment: Record<string, unknown>) {
  const orderId = String(payment.orderId ?? "");
  if (!ObjectId.isValid(orderId)) return;
  const db = await getDb();
  const order = await db.collection("orders").findOne({ _id: new ObjectId(orderId) });
  if (order?.couponCode) await restoreCoupon(String(order.couponCode));
}

/** Marks an order paid exactly once and credits product sales counters. */
async function markPaid(tranId: string, validation: ValidationResult) {
  const db = await getDb();
  const payment = await db.collection("payments").findOne({ transactionId: tranId });
  if (!payment) throw new HttpError(404, "Payment not found");
  if (payment.status === "paid") return payment;

  const order = await db.collection("orders").findOne({ _id: new ObjectId(String(payment.orderId)) });
  if (!order) throw new HttpError(404, "Order not found");

  const now = new Date();
  // Atomic claim: only the first concurrent validator proceeds to credit sales.
  const claim = await db.collection("payments").updateOne(
    { _id: payment._id, status: { $ne: "paid" } },
    {
      $set: {
        status: "paid",
        valId: validation.val_id ?? null,
        bankTranId: validation.bank_tran_id ?? null,
        cardType: validation.card_type ?? null,
        validatedAt: now,
        updatedAt: now,
      },
    }
  );
  if (!claim.modifiedCount) return payment;
  await db.collection("orders").updateOne(
    { _id: order._id },
    { $set: { status: "paid", paymentStatus: "paid", paidAt: now, updatedAt: now } }
  );
  for (const item of (order.items as { productId: string; qty: number }[]) ?? []) {
    if (ObjectId.isValid(item.productId)) {
      await db
        .collection("products")
        .updateOne({ _id: new ObjectId(item.productId) }, { $inc: { totalSales: item.qty || 1 } });
    }
  }
  return payment;
}

async function verifyAndMarkPaid(tranId: string, valIdFromCallback?: string) {
  const db = await getDb();
  const payment = await db.collection("payments").findOne({ transactionId: tranId });
  if (!payment) throw new HttpError(404, "Payment not found");
  if (payment.status === "paid") return payment;

  const valId = valIdFromCallback ?? (payment.valId as string | undefined);
  if (!valId) throw new HttpError(400, "Missing gateway validation id");

  const result = await validatePayment(valId);
  const amountOk = Number(result.amount) === Number(payment.amount);
  if (result.status !== "VALID" || result.tran_id !== tranId || !amountOk) {
    await db.collection("payments").updateOne(
      { _id: payment._id },
      { $set: { status: "failed", validation: result, updatedAt: new Date() } }
    );
    await restoreCouponForPayment(payment as never);
    throw new HttpError(400, "Payment could not be verified with the gateway");
  }
  return markPaid(tranId, result);
}

async function markUnpaid(tranId: string, status: "failed" | "cancelled") {
  const db = await getDb();
  const payment = await db.collection("payments").findOne({ transactionId: tranId });
  if (!payment || payment.status !== "pending") return; // idempotent: restore coupon only on first transition
  const now = new Date();
  await db.collection("payments").updateOne({ _id: payment._id }, { $set: { status, updatedAt: now } });
  await restoreCouponForPayment(payment as never);
  await db
    .collection("orders")
    .updateOne({ _id: new ObjectId(String(payment.orderId)) }, { $set: { status, paymentStatus: status, updatedAt: now } });
}

/** Browser-initiated verification (success page) — still verified server-side with the gateway. */
router.post("/verify", verifyToken, async (req, res) => {
  const tranId = String(req.body?.tranId ?? "");
  if (!tranId) throw new HttpError(400, "tranId is required");
  const payment = await verifyAndMarkPaid(tranId, req.body?.valId ? String(req.body.valId) : undefined);
  res.json({ success: true, data: { status: payment.status } });
});

// --- SSLCommerz callbacks (form-encoded; no auth — verified via val_id with the gateway) ---

router.post("/sslcommerz/success", async (req, res) => {
  const tranId = String(req.body?.tran_id ?? req.query.tran_id ?? "");
  try {
    await verifyAndMarkPaid(tranId, req.body?.val_id ? String(req.body.val_id) : undefined);
    return res.redirect(`${client()}/payment/success?tran_id=${encodeURIComponent(tranId)}`);
  } catch {
    return res.redirect(`${client()}/payment/failed?tran_id=${encodeURIComponent(tranId)}`);
  }
});

router.post("/sslcommerz/fail", async (req, res) => {
  const tranId = String(req.body?.tran_id ?? "");
  if (tranId) await markUnpaid(tranId, "failed");
  res.redirect(`${client()}/payment/failed?tran_id=${encodeURIComponent(tranId)}`);
});

router.post("/sslcommerz/cancel", async (req, res) => {
  const tranId = String(req.body?.tran_id ?? "");
  if (tranId) await markUnpaid(tranId, "cancelled");
  res.redirect(`${client()}/payment/cancelled?tran_id=${encodeURIComponent(tranId)}`);
});

router.post("/sslcommerz/ipn", async (req, res) => {
  const tranId = String(req.body?.tran_id ?? "");
  try {
    if (tranId) await verifyAndMarkPaid(tranId, req.body?.val_id ? String(req.body.val_id) : undefined);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e instanceof Error ? e.message : "IPN failed" });
  }
});

export default router;
