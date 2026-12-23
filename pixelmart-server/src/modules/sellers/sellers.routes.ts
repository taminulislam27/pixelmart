import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../../config/db";
import { HttpError } from "../../middleware/errorHandler";
import { toInt } from "../../utils/helpers";
import { PUBLIC_PROJECTION } from "../products/products.service";

const router = Router();

// Public: featured creators = sellers with the most approved products (aggregation, no client math).
router.get("/featured", async (req, res) => {
  const db = await getDb();
  const data = await db
    .collection("products")
    .aggregate([
      { $match: { status: "approved" } },
      { $group: { _id: "$sellerId", productCount: { $sum: 1 }, totalSales: { $sum: "$totalSales" } } },
      { $sort: { productCount: -1, totalSales: -1 } },
      { $limit: toInt(req.query.limit, 6, 1, 12) },
      { $addFields: { uid: { $toObjectId: "$_id" } } },
      { $lookup: { from: "user", localField: "uid", foreignField: "_id", as: "u" } },
      { $unwind: "$u" },
      { $match: { "u.status": { $ne: "blocked" }, "u.role": "seller" } },
      {
        $project: {
          _id: 0,
          id: "$_id",
          name: { $ifNull: ["$u.storeName", "$u.name"] },
          image: "$u.image",
          verified: { $eq: ["$u.sellerVerified", true] },
          productCount: 1,
          totalSales: 1,
        },
      },
    ])
    .toArray();
  res.json({ success: true, data });
});

// Public seller profile + approved listings.
router.get("/:id", async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) throw new HttpError(404, "Seller not found");
  const db = await getDb();
  const seller = await db.collection("user").findOne(
    { _id: new ObjectId(req.params.id), role: "seller", status: { $ne: "blocked" } },
    { projection: { name: 1, image: 1, bio: 1, storeName: 1, storeDescription: 1, sellerVerified: 1, createdAt: 1 } }
  );
  if (!seller) throw new HttpError(404, "Seller not found");
  const products = await db
    .collection("products")
    .find({ sellerId: req.params.id, status: "approved" }, { projection: PUBLIC_PROJECTION })
    .sort({ createdAt: -1 })
    .toArray();
  res.json({
    success: true,
    data: {
      id: String(seller._id),
      name: seller.storeName ?? seller.name,
      image: seller.image ?? null,
      bio: seller.storeDescription ?? seller.bio ?? "",
      verified: seller.sellerVerified === true,
      joinedAt: seller.createdAt,
      products,
    },
  });
});

export default router;
