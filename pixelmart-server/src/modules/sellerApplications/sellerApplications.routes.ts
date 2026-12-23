import { Router } from "express";
import { z } from "zod";
import { getDb } from "../../config/db";
import { verifyToken, verifyBuyer } from "../../middleware/auth";
import { HttpError } from "../../middleware/errorHandler";

const router = Router();

const schema = z.object({
  storeName: z.string().trim().min(2, "Store name is required").max(80),
  storeDescription: z.string().trim().min(10, "Describe your store (min 10 characters)").max(1500),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  portfolioUrl: z.string().url("Enter a valid portfolio URL").max(500).optional().or(z.literal("")),
});

/** Logged-in Buyers apply to become sellers. One application per user; rejected users may re-apply. */
router.post("/", verifyToken, verifyBuyer, async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid application");
  const db = await getDb();
  const existing = await db.collection("sellerApplications").findOne({ userId: req.user!.id });
  if (existing?.status === "pending") throw new HttpError(409, "An application is already pending review");
  if (existing?.status === "approved") throw new HttpError(409, "You are already a seller");

  const doc = {
    userId: req.user!.id,
    email: req.user!.email,
    storeName: parsed.data.storeName,
    storeDescription: parsed.data.storeDescription,
    phone: parsed.data.phone ?? "",
    portfolioUrl: parsed.data.portfolioUrl ?? "",
    status: "pending",
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    updatedAt: new Date(),
  };
  if (existing) {
    await db.collection("sellerApplications").updateOne({ _id: existing._id }, { $set: doc });
  } else {
    await db.collection("sellerApplications").insertOne({ ...doc, createdAt: new Date() });
  }
  res.status(201).json({ success: true, message: "Application submitted for review" });
});

/** The signed-in user's own application (any role, so sellers/admins can see their state). */
router.get("/mine", verifyToken, async (req, res) => {
  const db = await getDb();
  const application = await db.collection("sellerApplications").findOne({ userId: req.user!.id });
  res.json({ success: true, data: application });
});

export default router;
