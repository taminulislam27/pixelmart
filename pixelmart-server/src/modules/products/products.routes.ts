import { Router } from "express";
import { getDb } from "../../config/db";
import { toInt } from "../../utils/helpers";
import { getProductDetails, listCurated, listProducts } from "./products.service";
import { ObjectId } from "mongodb";
import { HttpError } from "../../middleware/errorHandler";

const router = Router();

router.get("/", async (req, res) => {
  res.json({ success: true, ...(await listProducts(req.query)) });
});

// Order matters: fixed paths before "/:id".
router.get("/featured", async (_req, res) => {
  res.json({ success: true, data: await listCurated("featured", 6) });
});
router.get("/trending", async (req, res) => {
  res.json({ success: true, data: await listCurated("trending", toInt(req.query.limit, 8, 1, 24)) });
});
router.get("/recent", async (req, res) => {
  res.json({ success: true, data: await listCurated("recent", toInt(req.query.limit, 8, 1, 24)) });
});

router.get("/:id", async (req, res) => {
  res.json({ success: true, data: await getProductDetails(req.params.id) });
});

// Public reviews for a product (paginated).
router.get("/:id/reviews", async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) throw new HttpError(404, "Product not found");
  const page = toInt(req.query.page, 1, 1, 1000);
  const limit = toInt(req.query.limit, 5, 1, 20);
  const db = await getDb();
  const filter = { productId: req.params.id, moderated: { $ne: true } };
  const [total, data] = await Promise.all([
    db.collection("reviews").countDocuments(filter),
    db
      .collection("reviews")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
  ]);
  res.json({ success: true, data, pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

export default router;
