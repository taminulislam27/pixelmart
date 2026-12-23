import { Db } from "mongodb";

/**
 * Indexes follow the queries we actually run:
 *  - public listing: status + (category | finalPrice | createdAt | totalSales | ratingAvg | fileType)
 *  - seller dashboards: sellerId + status
 *  - reviews by product / by user (unique: one review per buyer per product)
 *  - orders by buyer / by seller items, payments by transaction id
 */
export async function createIndexes(db: Db) {
  await Promise.all([
    db.collection("products").createIndexes([
      { key: { status: 1, categorySlug: 1, finalPrice: 1 } },
      { key: { status: 1, totalSales: -1 } },
      { key: { status: 1, createdAt: -1 } },
      { key: { status: 1, ratingAvg: -1 } },
      { key: { status: 1, fileType: 1 } },
      { key: { status: 1, tags: 1 } },
      { key: { sellerId: 1, status: 1, createdAt: -1 } },
    ]),
    db.collection("reviews").createIndexes([
      { key: { productId: 1, createdAt: -1 } },
      { key: { userId: 1, productId: 1 }, unique: true },
      { key: { sellerId: 1, createdAt: -1 } },
      { key: { createdAt: -1 } },
    ]),
    db.collection("orders").createIndexes([
      { key: { buyerId: 1, createdAt: -1 } },
      { key: { "items.sellerId": 1, createdAt: -1 } },
      { key: { status: 1, createdAt: -1 } },
    ]),
    db.collection("payments").createIndexes([
      { key: { transactionId: 1 }, unique: true, sparse: true },
      { key: { orderId: 1 } },
    ]),
    db.collection("categories").createIndexes([{ key: { slug: 1 }, unique: true }]),
    db.collection("user").createIndexes([{ key: { role: 1, status: 1 } }, { key: { createdAt: -1 } }]),
    db.collection("sellerApplications").createIndexes([
      { key: { userId: 1 }, unique: true },
      { key: { status: 1, createdAt: -1 } },
    ]),
    db.collection("orders").createIndexes([{ key: { transactionId: 1 }, unique: true, sparse: true }]),
    db.collection("payments").createIndexes([{ key: { status: 1, createdAt: -1 } }]),
    db.collection("contactMessages").createIndexes([{ key: { createdAt: -1 } }]),
  ]);
}
