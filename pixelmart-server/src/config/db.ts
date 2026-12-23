import { MongoClient, Db } from "mongodb";
import { env } from "./env";

// Cache the client across warm serverless invocations (Vercel).
let client: MongoClient | null = null;
let db: Db | null = null;

export async function getDb(): Promise<Db> {
  if (db) return db;
  if (!env.mongoUri) throw new Error("MONGODB_URI is not set");
  client = new MongoClient(env.mongoUri);
  await client.connect();
  db = client.db(env.mongoDb);
  return db;
}
