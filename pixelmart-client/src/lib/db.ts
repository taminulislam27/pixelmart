import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");

// Reuse one client across hot reloads (dev) and warm lambdas (Vercel).
const globalForMongo = globalThis as unknown as { _mongo?: MongoClient };
export const mongoClient = globalForMongo._mongo ?? new MongoClient(uri);
if (process.env.NODE_ENV !== "production") globalForMongo._mongo = mongoClient;

export const db = mongoClient.db(process.env.MONGODB_DB ?? "pixelmart");
