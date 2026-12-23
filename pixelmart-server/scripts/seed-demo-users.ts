// Usage: npm run seed-demo-users
// Creates the three examination demo accounts through the real Better Auth
// sign-up API (so password credentials work), then promotes admin/seller in MongoDB.
//
//   APP_URL=http://localhost:3000 npm run seed-demo-users
//
// Safe to re-run: existing accounts are kept and only roles/store fields are refreshed.
import "dotenv/config";
import { MongoClient } from "mongodb";

const clientUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

const ACCOUNTS = [
  { name: "Demo Admin", email: "admin@pixelmart.com", password: "Admin123!", role: "admin" },
  { name: "Demo Seller", email: "seller@pixelmart.com", password: "Seller123!", role: "seller" },
  { name: "Demo Buyer", email: "buyer@pixelmart.com", password: "Buyer123!", role: "buyer" },
] as const;

async function signUp(a: (typeof ACCOUNTS)[number]) {
  const res = await fetch(`${clientUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: clientUrl },
    body: JSON.stringify({ name: a.name, email: a.email, password: a.password }),
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string; code?: string };
  if (res.ok) console.log(`Created ${a.email}`);
  else if (/exist|already|registered|user/i.test(`${body.code ?? ""} ${body.message ?? ""}`))
    console.log(`${a.email} already exists — keeping it`);
  else console.log(`WARNING ${a.email}: sign-up returned ${res.status} ${body.message ?? ""} (register it manually in the UI if needed)`);
}

async function main() {
  for (const a of ACCOUNTS) await signUp(a);

  const uri = process.env.MONGODB_URI ?? "";
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri);
  await client.connect();
  const users = client.db(process.env.MONGODB_DB ?? "pixelmart").collection("user");

  await users.updateOne(
    { email: "admin@pixelmart.com" },
    { $set: { role: "admin", status: "active", updatedAt: new Date() } }
  );
  await users.updateOne(
    { email: "seller@pixelmart.com" },
    {
      $set: {
        role: "seller",
        status: "active",
        storeName: "PixelMart Demo Store",
        storeDescription: "Demo seller store created for examination — selling UI kits, templates and source code.",
        sellerVerified: true,
        verificationStatus: "approved",
        updatedAt: new Date(),
      },
    }
  );
  await users.updateOne(
    { email: "buyer@pixelmart.com" },
    { $set: { role: "buyer", status: "active", updatedAt: new Date() } }
  );

  console.log("Demo accounts ready:");
  for (const a of ACCOUNTS) console.log(`  ${a.role}: ${a.email} / ${a.password}`);
  await client.close();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
