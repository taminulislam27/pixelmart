import { Router } from "express";
import { getDb } from "../../config/db";

const router = Router();

// Public: active categories (used by filters and the seller's Add Product dropdown).
router.get("/", async (_req, res) => {
  const db = await getDb();
  const data = await db
    .collection("categories")
    .find({ active: true }, { projection: { _id: 0, name: 1, slug: 1, icon: 1 } })
    .sort({ name: 1 })
    .toArray();
  res.json({ success: true, data });
});

export default router;
