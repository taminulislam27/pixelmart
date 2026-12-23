import { Router } from "express";
import { z } from "zod";
import { getDb } from "../../config/db";
import { HttpError } from "../../middleware/errorHandler";

const router = Router();

const schema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().email("Enter a valid email").max(200),
  message: z.string().trim().min(5, "Message is too short").max(5000),
});

/** Public contact-form submissions, stored for the team to read. */
router.post("/", async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid message");
  const db = await getDb();
  await db.collection("contactMessages").insertOne({
    ...parsed.data,
    createdAt: new Date(),
  } as never);
  res.status(201).json({ success: true, message: "Message received" });
});

export default router;
