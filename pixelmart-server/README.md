# PixelMart — Server

Express + TypeScript + MongoDB REST API for **PixelMart**, a multi-vendor digital product marketplace. Modular pattern: each domain lives in `src/modules/<name>/` (`*.routes.ts`, plus a `*.service.ts` where logic is shared).

This package is the API for the Next.js client in the sibling `pixelmart-client` package. In the combined repo, the root `README.md` covers the whole product, including buyer/seller journeys and screenshots.

- **Live URL:** https://pixelmart-server-zeta.vercel.app
- **Stack:** Express 5, MongoDB (native driver), Zod, Jose (JWT), SSLCommerz, Supabase Storage, Google Gemini

## Key features

- **Public catalogue (Challenges 1–3):** server-side search, category/price/rating/file-type filters, sorting (`newest`, `popular`, `price_asc`, `price_desc`) and pagination working together on `GET /api/products`; featured/trending/recent curated lists; categories; featured sellers and public seller profiles (MongoDB aggregation); latest reviews.
- **Auth verification (Challenge 4)** — see below. Role/ownership middleware: `verifyToken`, `verifyAdmin`, `verifySeller`, `verifyBuyer`.
- **Seller flow:** applications (`POST /api/seller-applications`, admin approve → role becomes Seller), seller product CRUD with Pending status and rejection reasons, signed private uploads to Supabase Storage (only the storage key is saved), sales/earnings aggregations (10% commission, post-coupon allocation).
- **Buying:** server-calculated checkout (`POST /api/orders/checkout`, coupon validation), SSLCommerz payment initiation + gateway verification (success/fail/cancel/IPN callbacks), paid-order downloads via short-lived signed URLs, verified-purchase reviews (one per buyer per product).
- **Admin:** aggregation stats (users, products, revenue, monthly sales/registrations, category distribution), user management with last-admin protection, seller applications & verifications, product moderation, order/payment search, review moderation with reason, coupons (embedded in a platform-config document — no extra collection).
- **AI recommendations:** `POST /api/ai/recommendations` calls Gemini with live catalogue context (key server-side only) and falls back to catalogue matching on provider errors or when no key is configured.
- **Optimisation:** indexes are created on first DB connection (`src/config/indexes.ts`) following the real queries — public listing on `status + finalPrice/createdAt/totalSales/ratingAvg`, seller dashboards, unique review per buyer/product, unique payment transaction. Public product queries return **approved products only** and never expose private fields (`PUBLIC_PROJECTION` strips `fileKey`/`rejectionReason`); listing filters/sorts run on denormalised `finalPrice`, `ratingAvg` and `totalSales` maintained by writers.

## How a transaction flows through the API

1. **Checkout** — `POST /api/orders/checkout` (Buyer) re-reads prices from MongoDB (client-sent amounts are never trusted), applies any coupon server-side, creates `orders` + `payments` documents, initiates SSLCommerz, and returns the gateway URL.
2. **Callback** — the gateway calls `/api/payments/sslcommerz/{success,fail,cancel,ipn}`. Success is verified with SSLCommerz's validation API (`val_id`, amount and transaction must match) before the order is marked paid **exactly once** and product `totalSales` is credited. Sandbox by default (`SSLC_IS_LIVE=false`).
3. **Delivery** — `GET /api/downloads/:productId` checks for a paid order and returns a 5-minute signed URL. Only storage keys are stored in MongoDB.
4. **Uploads** — sellers upload through `POST /api/seller/uploads/sign` (signed upload URL, direct browser → Supabase PUT to the private bucket).

## How authentication is verified (Challenge 4)

1. The Next.js app runs Better Auth with the **JWT plugin**. After login, the client calls `authClient.token()` and gets a short-lived (15 min) JWT signed with an asymmetric key.
2. Every protected request to this API sends `Authorization: Bearer <token>`.
3. `verifyToken` verifies the signature and issuer against the public keys at `BETTER_AUTH_JWKS_URL` (`/api/auth/jwks`) using `jose`. Keys are cached and rotate automatically. Note: `jose` v6 is ESM-only, so it is loaded with a lazy dynamic `import()` — the compiled CJS output (Vercel `@vercel/node`, `npm run build`) cannot `require()` it and crashes with `ERR_REQUIRE_ESM` at startup if imported statically (`tsx` masks this locally).
4. The user's **role and blocked status are re-read from MongoDB** on each request, so blocking a user or changing a role applies immediately. Role and user id are never taken from the request body, params, or token payload (except `sub`).
5. `verifyAdmin`, `verifySeller` and `verifyBuyer` then allow or reject the route (401 unauthenticated, 403 forbidden), and ownership is checked per-resource (own orders, own products, own reviews).

Responses follow `{ success: true, data, pagination? }`; errors `{ success: false, message }` via `throw new HttpError(status, msg)` (Express 5 forwards async errors). In `products.routes.ts` the fixed paths (`/featured`, `/trending`, `/recent`) are registered **before** `/:id` — keep that order.

## Run locally

```bash
cp .env.example .env   # fill values (see .env.example)
npm install
npm run dev            # tsx watch src/server.ts (PORT default 5000)
```

Verification: `npm run typecheck`, `npm run build` (then `npm start` runs `dist/src/server.js`). There is no test suite in this package.

## Scripts

| Command | Purpose |
|---|---|
| `npm run seed` | Demo categories/sellers/buyers/products/reviews (`seed: true`, safe to re-run — deletes only seeded docs first). Seeded users have no login credentials; seeded products have placeholder file keys. |
| `npm run seed-demo-users` | Creates the exam demo accounts (admin/seller/buyer) via the client's Better Auth sign-up API and promotes admin/seller. Requires the client app URL in `APP_URL` (e.g. `APP_URL=http://localhost:3000 npm run seed-demo-users`; PowerShell: `$env:APP_URL="http://localhost:3000"; npm run seed-demo-users`). Client must be running. |
| `npm run make-admin -- you@example.com` | Promotes an already-registered user to Admin. |
| `npm run remove-admin -- you@example.com` | Demotes an admin (refuses to remove the last admin). |

## npm packages used

`express`, `cors`, `helmet`, `morgan`, `cookie-parser`, `dotenv`, `mongodb`, `jose`, `zod`; dev: `typescript`, `tsx`, `@types/*`.

All secrets live in environment variables (`.env` locally, Vercel project settings in production) — never in code. If SSLCommerz/Supabase keys are absent those features return clean 503s (`sslConfigured()` / `storageConfigured()`); if `GEMINI_API_KEY` is absent, recommendations fall back to catalogue matching.

## Deployment (Vercel)

The Express app is exported for serverless via `api/index.ts` + `vercel.json` (all routes rewrite to the app; the Mongo client is cached across warm invocations). Deploy this repo as its own Vercel project with **Root Directory** set to this package (in the combined repo), and set these environment variables:

| Variable | Value |
|---|---|
| `MONGODB_URI` / `MONGODB_DB` | Atlas connection string (allow `0.0.0.0/0`) / `pixelmart` — **same database as the client** |
| `CLIENT_URL` | Live client URL — the only CORS origin allowed (exact, no trailing slash) |
| `PUBLIC_API_URL` | Live server URL — used to build SSLCommerz callback URLs (read directly in `src/utils/sslcommerz.ts`, not via `env.ts`) |
| `BETTER_AUTH_JWKS_URL` | `<live-client>/api/auth/jwks` |
| `BETTER_AUTH_ISSUER` | Live client URL |
| `SSLC_STORE_ID` / `SSLC_STORE_PASSWORD` / `SSLC_IS_LIVE` | SSLCommerz sandbox credentials (`false` for sandbox) |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` | Private storage project (no `/rest/v1` suffix on the URL) / `product-files` bucket |
| `GEMINI_API_KEY` | Google AI Studio key (recommendations fall back to catalogue matching without it) |

`PORT`/`NODE_ENV` are for local runs only — on Vercel the app is exported (`api/index.ts`), not listened. After deploy (and after fixing any cross-URL env vars to the real project URLs, redeploy): run `npm run seed` and `npm run seed-demo-users` (with `APP_URL` pointing at the live client), then verify health, CORS, private-route reloads and a sandbox purchase end-to-end.

## FAQ

**Why does the function return `FUNCTION_INVOCATION_FAILED` on every route, even `/api/health`?**
That's a startup/load failure, not a route bug. The known cause here: statically importing ESM-only `jose` from code compiled to CJS → `ERR_REQUIRE_ESM` at import time. The fix (lazy dynamic `import("jose")` in `src/middleware/auth.ts`) is already in place — if you reintroduce a static import, every route dies before Express starts. Check **Runtime Logs** in the Vercel project for the exact stack.

**Why re-read the user from MongoDB on every request instead of trusting the JWT?**
So blocks and role changes apply immediately. A blocked user with an unexpired 15-minute token is rejected on the very next request (403), and a promoted user gains access without re-login.

**Can the client tamper with checkout prices or fake a successful payment?**
No. Checkout recomputes prices and coupons from the database, and payment success is only accepted after verifying the gateway's `val_id` (amount + transaction) server-side, credited exactly once.

**Where do product files live?**
In a private Supabase Storage bucket; MongoDB stores only the object key. Uploads and downloads use short-lived signed URLs, and downloads additionally require a paid order.
