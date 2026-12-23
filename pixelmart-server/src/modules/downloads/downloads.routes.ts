import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../../config/db";
import { verifyToken, verifyBuyer } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";
import { createSignedDownload, storageConfigured } from "../../utils/storage";

const router = Router();

/**
 * Secure download: only a Buyer with a PAID order containing the product gets a
 * short-lived signed URL for the private storage object. Seed products (no real
 * object uploaded) return a demo flag so the client can deliver a generated file.
 * If the product was deleted after purchase, the order-item snapshot key is used.
 */
router.get("/:productId", verifyToken, verifyBuyer, async (req, res) => {
  const productId = String(req.params.productId);
  if (!ObjectId.isValid(productId)) throw new HttpError(404, "Product not found");
  const db = await getDb();
  const order = await db.collection("orders").findOne({
    buyerId: req.user!.id,
    paymentStatus: "paid",
    "items.productId": productId,
  });
  if (!order) throw new HttpError(403, "You have not purchased this product");
  const item = ((order.items as { productId: string; fileKey?: string; productName?: string }[]) ?? []).find(
    (i) => i.productId === productId
  );
  const product = await db.collection("products").findOne({ _id: new ObjectId(productId) });

  const fileKey = String(product?.fileKey || item?.fileKey || "");
  if (!fileKey || fileKey.startsWith("seed/")) {
    return res.json({
      success: true,
      data: {
        url: null,
        demo: true,
        productName: product?.name ?? item?.productName ?? "PixelMart product",
        fileType: product?.fileType ?? "ZIP",
      },
    });
  }
  if (!storageConfigured()) throw new HttpError(502, "Download storage is unavailable right now");
  const url = await createSignedDownload(fileKey); // throws (with Supabase's message) on failure — never silently swaps in a demo file
  res.json({ success: true, data: { url, demo: false } });
});

export default router;
