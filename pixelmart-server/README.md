# PixelMart — Server

Express + TypeScript + MongoDB REST API for **PixelMart**, a multi-vendor digital product marketplace. Modular pattern: each domain lives in `src/modules/<name>/` (`*.routes.ts`, plus a `*.service.ts` where logic is shared).

- **Live URL:** _to be added after Vercel deployment_
- **Stack:** Express 5, MongoDB (native driver), Zod, Jose (JWT), SSLCommerz, Supabase Storage, Google Gemini

## Key features

- **Public catalogue (Challenges 1–3):** server-side search, category/price/rating/file-type filters, sorting (`newest`, `popular`, `price_asc`, `price_desc`) and pagination working together on `GET /api/products`; featured/trending/recent curated lists; categories; featured sellers and public seller profiles (MongoDB aggregation); latest reviews.
- **Auth verification (Challenge 4)** — see below. Role/ownership middleware: `verifyToken`, `verifyAdmin`, `verifySeller`, `verifyBuyer`.
- **Seller flow:** applications (`POST /api/seller-applications`, admin approve → role becomes Seller), seller product CRUD with Pending status and rejection reasons, signed private uploads to Supabase Storage (only the storage key is saved), sales/earnings aggregations (10% commission).
- **Buying:** server-calculated checkout (`POST /api/orders/checkout`, coupon validation), SSLCommerz payment initiation + gateway verification (success/fail/cancel/IPN callbacks), paid-order downloads via short-lived signed URLs, verified-purchase reviews (one per buyer per product).
- **Admin:** aggregation stats (users, products, revenue, monthly sales/registrations, category distribution), user management with last-admin protection, seller applications & verifications, product moderation, order/payment search, review moderation with reason, coupons (embedded in a platform-config document — no extra collection).
- **AI recommendations:** `POST /api/ai/recommendations` calls Gemini with live catalogue context (key server-side only) and falls back to catalogue matching on provider errors.
- **Optimisation:** indexes are created on first DB connection (`src/config/indexes.ts`) following the real queries — public listing on `status + finalPrice/createdAt/totalSales/ratingAvg`, seller dashboards, unique review per buyer/product, unique payment transaction.

## How authentication is verified (Challenge 4)

1. The Next.js app runs Better Auth with the **JWT plugin**. After login, the client calls `authClient.token()` and gets a short-lived (15 min) JWT signed with an asymmetric key.
2. Every protected request to this API sends `Authorization: Bearer <token>`.
3. `verifyToken` verifies the signature and issuer against the public keys at `BETTER_AUTH_JWKS_URL` (`/api/auth/jwks`) using `jose`. Keys are cached and rotate automatically.
4. The user's **role and blocked status are re-read from MongoDB** on each request, so blocking a user or changing a role applies immediately. Role and user id are never taken from the request body or params.
5. `verifyAdmin`, `verifySeller` and `verifyBuyer` then allow or reject the route (401 unauthenticated, 403 forbidden), and ownership is checked per-resource (own orders, own products, own reviews).

## Payments (SSLCommerz)

`POST /api/orders/checkout` (Buyer) re-reads prices from MongoDB, applies any coupon, creates `orders` + `payments` documents, then initiates SSLCommerz server-side and returns the gateway URL. The gateway calls back to `/api/payments/sslcommerz/{success,fail,cancel,ipn}`; success is verified with SSLCommerz's validation API (`val_id`, amount and transaction match) before the order is marked paid exactly once and product `totalSales` is credited. Sandbox by default (`SSLC_IS_LIVE=false`).

### Payment methods & sandbox test details

SSLCommerz is the only gateway. Payment happens on its hosted page — PixelMart never sees card numbers, PINs, or OTPs (it stores only the returned `card_type`, `bank_tran_id`, and `val_id`). The initiation sends no method restriction (`multi_card_name` is not set), so whichever methods are enabled for the store account appear on the gateway page:

| Method | Buyer enters (on the SSLCommerz page only) |
|---|---|
| Debit/credit cards (VISA, Mastercard, Amex, DBBL Nexus, other bank cards) | Card number, expiry, CVV |
| Mobile banking | Wallet/mobile number, then the OTP sent to it |
| Internet banking | Bank selection and that bank's login/confirmation |

Currency is always BDT; there is no shipping (`shipping_method: "NO"`, digital goods), and EMI is not requested in the initiation call. In live mode (`SSLC_IS_LIVE=true`) the same page takes real credentials, and the exact wallets/banks offered depend on the merchant store agreement.

Sandbox (`SSLC_IS_LIVE=false`, no real money) — official test cards:

| Card | Number | Expiry | CVV |
|---|---|---|---|
| VISA | `4111111111111111` | 12/26 | 111 |
| Mastercard | `5111111111111111` | 12/26 | 111 |
| American Express | `371111111111111` | 12/26 | 111 |

Mobile banking OTP (sandbox): `111111` or `123456`. Source: [SSLCommerz developer documentation](https://developer.sslcommerz.com/doc/v4/invoice.html) — sandbox values can change, so re-check there if a test card is rejected.

## Private file storage (Supabase)

Sellers upload through `POST /api/seller/uploads/sign` (signed upload URL, direct browser → Supabase PUT). Buyers download through `GET /api/downloads/:productId`, which checks for a paid order and returns a 5-minute signed URL. Only storage keys are stored in MongoDB.

## Run locally

```bash
cp .env.example .env   # fill values (see .env.example)
npm install
npm run dev            # tsx watch src/server.ts (PORT default 5000)
```

Verification: `npm run typecheck`, `npm run build`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run seed` | Demo categories/sellers/buyers/products/reviews (`seed: true`, safe to re-run). Seeded users have no login credentials. |
| `npm run seed-demo-users` | Creates the exam demo accounts (admin/seller/buyer) via the client's Better Auth sign-up API and promotes admin/seller. Requires the client app URL in `APP_URL`. |
| `npm run make-admin -- you@example.com` | Promotes an already-registered user to Admin. |
| `npm run remove-admin -- you@example.com` | Demotes an admin (refuses to remove the last admin). |

## npm packages used

`express`, `cors`, `helmet`, `morgan`, `cookie-parser`, `dotenv`, `mongodb`, `jose`, `zod`; dev: `typescript`, `tsx`, `@types/*`.

## Deployment (Vercel)

The Express app is exported for serverless via `api/index.ts` + `vercel.json` (all routes rewrite to the app; the Mongo client is cached across warm invocations). Set these environment variables on the server project:

| Variable | Value |
|---|---|
| `MONGODB_URI` / `MONGODB_DB` | Atlas connection string (allow `0.0.0.0/0`) / `pixelmart` |
| `CLIENT_URL` | Live client URL — the only CORS origin allowed |
| `PUBLIC_API_URL` | Live server URL — used to build SSLCommerz callback URLs |
| `BETTER_AUTH_JWKS_URL` | `<live-client>/api/auth/jwks` |
| `BETTER_AUTH_ISSUER` | Live client URL |
| `SSLC_STORE_ID` / `SSLC_STORE_PASSWORD` / `SSLC_IS_LIVE` | SSLCommerz sandbox credentials (`false` for sandbox) |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` | Private storage project (`product-files` bucket) |
| `GEMINI_API_KEY` | Google AI Studio key (recommendations fall back to catalogue matching without it) |

After deploy: run `npm run seed` and `npm run seed-demo-users` (with `APP_URL` pointing at the live client), then verify health, CORS, private-route reloads and a sandbox purchase end-to-end.
