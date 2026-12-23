import { ObjectId } from "mongodb";
import { getDb } from "../../config/db";
import { escapeRegex, str, toInt, toNum } from "../../utils/helpers";
import { HttpError } from "../../middleware/errorHandler";

// Never send fileKey (private storage key) to clients.
export const PUBLIC_PROJECTION = { fileKey: 0, rejectionReason: 0 } as const;

/** IDs of sellers allowed to sell publicly (role seller + not blocked). Blocked/demoted sellers' products are hidden everywhere. */
export async function activeSellerIds(): Promise<string[]> {
  const db = await getDb();
  const sellers = await db
    .collection("user")
    .find({ role: "seller", status: { $ne: "blocked" } }, { projection: { _id: 1 } })
    .toArray();
  return sellers.map((s) => String(s._id));
}

const SORTS: Record<string, Record<string, 1 | -1>> = {
  price_asc: { finalPrice: 1, _id: 1 },
  price_desc: { finalPrice: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  popular: { totalSales: -1, ratingAvg: -1, _id: 1 },
};

export async function listProducts(q: Record<string, unknown>) {
  const db = await getDb();
  const filter: Record<string, unknown> = { status: "approved", sellerId: { $in: await activeSellerIds() } };

  const search = str(q.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { name: rx },
      { shortDescription: rx },
      { description: rx },
      { tags: rx },
      { sellerName: rx },
      { category: rx },
      { fileType: rx },
    ];
  }

  const category = str(q.category);
  if (category) filter.categorySlug = category;

  const fileType = str(q.fileType);
  if (fileType) filter.fileType = fileType.toUpperCase();

  const minPrice = toNum(q.minPrice);
  const maxPrice = toNum(q.maxPrice);
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.finalPrice = {
      ...(minPrice !== undefined ? { $gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
    };
  }

  const rating = toNum(q.rating);
  if (rating !== undefined) filter.ratingAvg = { $gte: rating };

  const page = toInt(q.page, 1, 1, 10_000);
  const limit = toInt(q.limit, 12, 1, 48);
  const sort = SORTS[str(q.sort) ?? "newest"] ?? SORTS.newest;

  const col = db.collection("products");
  const [total, data] = await Promise.all([
    col.countDocuments(filter),
    col
      .find(filter, { projection: PUBLIC_PROJECTION })
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
  ]);

  return { data, pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function listCurated(kind: "featured" | "trending" | "recent", limit: number) {
  const db = await getDb();
  const sorts: Record<typeof kind, Record<string, 1 | -1>> = {
    featured: { ratingAvg: -1, ratingCount: -1, _id: 1 },
    trending: { totalSales: -1, _id: 1 },
    recent: { createdAt: -1, _id: 1 },
  };
  const sort = sorts[kind];
  return db
    .collection("products")
    .find({ status: "approved", sellerId: { $in: await activeSellerIds() } }, { projection: PUBLIC_PROJECTION })
    .sort(sort)
    .limit(limit)
    .toArray();
}

export async function getProductDetails(id: string) {
  if (!ObjectId.isValid(id)) throw new HttpError(404, "Product not found");
  const db = await getDb();
  const product = await db
    .collection("products")
    .findOne({ _id: new ObjectId(id), status: "approved" }, { projection: PUBLIC_PROJECTION });
  if (!product) throw new HttpError(404, "Product not found");

  const seller = ObjectId.isValid(product.sellerId)
    ? await db
        .collection("user")
        .findOne(
          { _id: new ObjectId(product.sellerId as string), role: "seller", status: { $ne: "blocked" } },
          { projection: { name: 1, image: 1, storeName: 1, sellerVerified: 1 } }
        )
    : null;
  if (!seller) throw new HttpError(404, "Product not found"); // seller blocked/demoted/gone: hide product

  return {
    ...product,
    seller: seller
      ? {
          id: String(seller._id),
          name: seller.storeName ?? seller.name,
          image: seller.image ?? null,
          verified: seller.sellerVerified === true,
        }
      : null,
  };
}
