import { MongoClient, Db } from "mongodb";
import { env } from "./env";
import { createIndexes } from "./indexes";

// Cache the client across warm serverless invocations (Vercel).
let client: MongoClient | null = null;
let db: Db | null = null;

export async function getDb(): Promise<Db> {
  if (db) return db;
  if (!env.mongoUri) throw new Error("MONGODB_URI is not set");
  // Serverless-tuned: fail fast (10s) instead of hanging up to the driver-default
  // 30s server-selection timeout inside a Vercel function budget.
  client = new MongoClient(env.mongoUri, {
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    maxPoolSize: 10,
  });
  await client.connect();
  db = client.db(env.mongoDb);
  // Idempotent; runs once per server instance.
  createIndexes(db).catch((e) => console.error("Index creation failed:", e.message));
  return db;
}
