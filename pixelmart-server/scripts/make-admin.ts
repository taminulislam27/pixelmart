// Usage: npm run make-admin -- someone@example.com
// Promotes an existing (already registered) user to admin. Run once to create your first admin.
import "dotenv/config";
import { MongoClient } from "mongodb";

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Pass an email: npm run make-admin -- you@example.com");
  const client = new MongoClient(process.env.MONGODB_URI ?? "");
  await client.connect();
  const res = await client
    .db(process.env.MONGODB_DB ?? "pixelmart")
    .collection("user")
    .updateOne({ email }, { $set: { role: "admin", status: "active" } });
  console.log(res.matchedCount ? `${email} is now admin` : "No user with that email - register first");
  await client.close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
