// Usage: npm run remove-admin -- someone@example.com
import "dotenv/config";
import { MongoClient } from "mongodb";

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Pass an email: npm run remove-admin -- you@example.com");
  const client = new MongoClient(process.env.MONGODB_URI ?? "");
  await client.connect();
  const users = client.db(process.env.MONGODB_DB ?? "pixelmart").collection("user");
  const admins = await users.countDocuments({ role: "admin" });
  if (admins <= 1) throw new Error("Refusing: this is the last admin");
  const res = await users.updateOne({ email, role: "admin" }, { $set: { role: "buyer" } });
  console.log(res.matchedCount ? `${email} is now a buyer` : "No admin with that email");
  await client.close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
