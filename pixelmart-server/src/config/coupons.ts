import { getDb } from "./db";

/**
 * Coupons are embedded (no extra collection for this assignment): an array field on a
 * singleton platform-config document in the `categories` collection (active:false so it
 * never appears in the public category list).
 */
export interface Coupon {
  code: string;
  percentOff: number;
  expiresAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

const CONFIG_SLUG = "__platform_config";
const FILTER = { slug: CONFIG_SLUG, type: "config" };

export async function listCoupons(): Promise<Coupon[]> {
  const db = await getDb();
  const doc = await db.collection("categories").findOne(FILTER);
  return (doc?.coupons as Coupon[]) ?? [];
}

export async function saveCoupons(coupons: Coupon[]) {
  const database = await getDb();
  await database.collection("categories").updateOne(
    FILTER,
    {
      $set: {
        slug: CONFIG_SLUG,
        type: "config",
        name: "Platform config",
        active: false,
        coupons,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );
}

export type CouponCheck =
  | { ok: true; coupon: Coupon; discount: number }
  | { ok: false; message: string };

export async function checkCoupon(code: string | undefined, subtotal: number): Promise<CouponCheck> {
  if (!code) return { ok: true, coupon: null as never, discount: 0 };
  const coupons = await listCoupons();
  const coupon = coupons.find((c) => c.code.toUpperCase() === code.trim().toUpperCase());
  if (!coupon || !coupon.active) return { ok: false, message: "Coupon is not valid" };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date())
    return { ok: false, message: "Coupon has expired" };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, message: "Coupon usage limit reached" };
  return { ok: true, coupon, discount: Math.round((subtotal * coupon.percentOff) / 100) };
}

export async function redeemCoupon(code: string) {
  const db = await getDb();
  await db.collection("categories").updateOne(
    { ...FILTER, "coupons.code": code.toUpperCase() },
    { $inc: { "coupons.$.usedCount": 1 } }
  );
}

/** Give a redeemed coupon back when its payment fails/cancels before completion. */
export async function restoreCoupon(code: string) {
  const db = await getDb();
  await db.collection("categories").updateOne(
    { ...FILTER, "coupons.code": code.toUpperCase(), "coupons.usedCount": { $gt: 0 } },
    { $inc: { "coupons.$.usedCount": -1 } }
  );
}
