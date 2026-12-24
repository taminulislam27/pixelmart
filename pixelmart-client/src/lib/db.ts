import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");

// Reuse one client across hot reloads (dev) and warm lambdas (Vercel).
const globalForMongo = globalThis as unknown as { _mongo?: MongoClient };
// Serverless-tuned: fail fast (10s) instead of hanging up to the driver-default
// 30s server-selection timeout inside a Vercel function budget, and reuse one
// pooled client across warm invocations.
export const mongoClient =
  globalForMongo._mongo ??
  new MongoClient(uri, { serverSelectionTimeoutMS: 10_000, connectTimeoutMS: 10_000, maxPoolSize: 10 });
globalForMongo._mongo = mongoClient;

export const db = mongoClient.db(process.env.MONGODB_DB ?? "pixelmart");
