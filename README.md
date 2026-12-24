# PixelMart — Digital Product Marketplace

**PixelMart is a multi-vendor marketplace where independent creators sell digital products — website templates, UI kits, source-code packages, graphics, illustrations, e-books and presentation templates — and buyers purchase and instantly, securely download them.**

No shipping, no waiting: a verified payment unlocks a private, signed download link in seconds. Sellers keep **90% of every sale** (10% platform commission), every product is moderated before it goes live, and private files are never exposed — only buyers with a paid order can download them.

> Built end-to-end: storefront, buyer / seller / admin dashboards, cart + checkout, SSLCommerz payments with gateway verification, private file storage, AI recommendations, coupons, wishlist, comparison and seller verification.

| | |
|---|---|
| 🌐 **Live client** | https://pixelmart-client-bay.vercel.app |
| 🔌 **Live API** | https://pixelmart-server-zeta.vercel.app |
| 🧪 **Demo accounts** | see [Demo accounts](#demo-accounts-quick-login) below — or use one-click quick login on the login page |

![Next.js](https://img.shields.io/badge/Next.js_16-black) ![React_19](https://img.shields.io/badge/React_19-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6) ![Express_5](https://img.shields.io/badge/Express_5-lightgrey) ![MongoDB](https://img.shields.io/badge/MongoDB-47A248) ![Tailwind_CSS_4](https://img.shields.io/badge/Tailwind_CSS_4-38BDF8)

---

## 📸 Screenshots

*Captured from the running application (localhost).*

| Home | Explore products |
|---|---|
| ![Home](screenshots/01-home.png) | ![Explore](screenshots/02-explore.png) |

| Product details | Login |
|---|---|
| ![Product](screenshots/03-product.png) | ![Login](screenshots/04-login.png) |

| Buyer dashboard | My purchases |
|---|---|
| ![Buyer dashboard](screenshots/05-buyer-dashboard.png) | ![Purchases](screenshots/06-buyer-purchases.png) |

| Seller dashboard | Admin dashboard | Mobile home |
|---|---|---|
| ![Seller dashboard](screenshots/07-seller-dashboard.png) | ![Admin dashboard](screenshots/08-admin-dashboard.png) | ![Mobile](screenshots/09-home-mobile.png) |

---

## 💡 What is PixelMart?

Creators (designers, developers, illustrators, writers) already have great digital work — what they don't have is a trustworthy place to sell it. Buyers, meanwhile, need a catalogue where quality is checked, payments are safe and downloads actually work.

PixelMart solves both sides:

- **For buyers:** a curated, searchable catalogue of digital products with real reviews, transparent pricing (discounts, coupons), secure checkout and instant delivery after payment.
- **For sellers:** a storefront with analytics — apply once, get verified, upload products through a moderation queue, track sales and earnings (90% net), and build a public creator profile.
- **For the platform:** full moderation tooling — approve sellers and products, manage users/roles, issue coupons, watch orders and payments, and moderate reviews, all from an admin dashboard.

## ✨ Features by role

### 🛍️ Buyers

- Public storefront: hero search, featured / trending / recent products, featured creators, latest reviews, AI recommendations
- **Explore Products:** server-side search, category / price / rating / file-type filters, sorting (`newest`, `popular`, `price_asc`, `price_desc`) and pagination — all combinable
- Product details with reviews, AI "similar products", seller profile link
- Wishlist, product comparison (up to 3), cart with coupon support
- Checkout → SSLCommerz payment → **instant signed-URL download** from My Purchases
- "Updated since purchase" badges when a seller updates a file you own
- Write/edit/delete reviews (verified purchases only, one per buyer per product)
- Profile management with photo upload (imgbb or URL)

### 🧑‍🎨 Sellers

- Apply to become a seller (admin-approved); optional identity **verification** with a verified badge on the public profile
- Add products with **private file upload** (signed upload URL straight to Supabase Storage — only the storage key is saved), cover image, pricing + discount, category, file type
- Products start **Pending** → admin approves (listed publicly) or rejects **with a reason** you can act on and resubmit
- Dashboard: total/approved/pending products, sales, **earnings (90% net after 10% commission)**, average rating, monthly chart, best sellers
- Sales list, earnings breakdown, reviews received, public seller profile + featured creators

### 🛡️ Admins

- Overview with revenue, user-registration and category-distribution charts
- **Users:** change roles, block/unblock (last-admin protection)
- **Seller applications + verifications:** approve/reject
- **Product moderation:** approve/reject with reason
- Orders & payments search, review moderation with reason
- Coupons management (percentage/fixed, expiry, usage limits)

### ⚙️ Platform-wide

- Role-based dashboards (buyer / seller / admin) with a responsive sidebar shell
- Email/password + Google login; role/status can never be set by clients
- AI recommendations (Google Gemini via the API, catalogue fallback when unavailable)
- Loading / error / not-found pages, SEO basics (sitemap, robots), fully responsive design

## 🏆 Why PixelMart is a strong marketplace

| Buyer/seller pain point | How PixelMart handles it |
|---|---|
| "Will I actually get my file after paying?" | Downloads unlock only after a **paid order**, via short-lived (5-minute) **signed URLs** to a private storage bucket. File keys never reach the client. |
| "Is the price I paid the price listed?" | Checkout **re-reads prices from the database server-side** and applies coupons there — the client can't tamper with amounts. |
| "Can a payment be faked by visiting a success URL?" | No. Success/fail/cancel/IPN callbacks are **verified against the gateway's validation API (`val_id`, amount, transaction)** before an order is marked paid — exactly once. |
| "Is the catalogue trustworthy?" | Products are **Pending until an admin approves them**; rejections carry a reason; sellers can be verified; reviews require a verified purchase. |
| "Does the seller get a fair cut?" | Transparent **90/10 split**, computed from real paid orders (post-coupon earnings are allocated correctly), with a seller earnings dashboard. |
| "What if a seller goes rogue after payment?" | Blocked/ineligible sellers are excluded from public queries, blocked users lose sessions **and** API access immediately, and every public product query returns approved products only. |
| "How do I find the right product fast?" | Indexed server-side search/filter/sort/pagination, curated featured/trending/recent rails, comparison, wishlist and **AI recommendations** with a catalogue fallback. |
| "Will I get updates to what I bought?" | Sellers can update files; buyers see an **"updated since purchase"** badge on their purchases. |

## 🔄 How a transaction works, end to end

1. **Discover** — buyer searches/filters the catalogue (all filtering happens on the API, over indexed denormalised fields), opens a product, reads verified reviews.
2. **Cart & checkout** — buyer adds to cart, optionally applies a coupon. `POST /api/orders/checkout` re-reads prices from MongoDB, applies the coupon server-side, and creates `orders` + `payments` documents.
3. **Pay** — the server initiates SSLCommerz and returns the gateway URL. Sandbox by default (`SSLC_IS_LIVE=false`).
4. **Verify** — the gateway calls back `/api/payments/sslcommerz/{success,fail,cancel,ipn}`. On success the server confirms with SSLCommerz's validation API (`val_id` + amount + transaction match), marks the order paid **exactly once**, credits product `totalSales`, and allocates seller earnings.
5. **Deliver** — buyer opens My Purchases; `GET /api/downloads/:productId` checks for a paid order and returns a 5-minute signed download URL. Only the storage key ever lives in MongoDB.
6. **Review** — buyer can leave one review for that product (verified-purchase enforced).

Seller flow in one line: **apply → admin approves → get verified → upload (private file + cover) → Pending moderation → Approved & listed → sales appear in dashboard → earnings accrue at 90%.**

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| Client | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Better Auth (MongoDB adapter, JWT plugin), Motion, Recharts, React Hook Form + Zod |
| Server | Express 5, TypeScript, MongoDB (native driver), Zod, Jose (JWT/JWKS verification) |
| Payments | SSLCommerz (initiation + server-side `val_id` verification) |
| File storage | Supabase Storage — private bucket, signed upload/download URLs |
| AI | Google Gemini (`gemini-2.0-flash`) with catalogue fallback |
| Images | imgbb (user photos/covers) |
| Hosting | Vercel (two projects from this repo — see [Deployment](#-deployment-vercel)) |

## 🏗️ Architecture

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  pixelmart-client (Next.js) │        │  pixelmart-server (Express)  │
│  storefront + dashboards    │  REST  │  modules/<domain>/*.routes   │
│  Better Auth (JWT plugin)   │◄──────►│  verifyToken → JWKS + DB     │
└─────────────────────────────┘        │  re-read of role/status      │
        │                              └──────────────────────────────┘
        │  same MongoDB                        │            │
        └──────────────►  MongoDB  ◄───────────┘            │
                                                   SSLCommerz · Supabase Storage · Gemini
```

**Authentication (the part most projects get wrong, handled properly):**

1. The Next.js app runs Better Auth with the JWT plugin. After login the client calls `authClient.token()` for a short-lived (15 min) JWT.
2. Every protected API call sends `Authorization: Bearer <token>`.
3. The server verifies signature + issuer against the client's public JWKS endpoint using `jose` (loaded lazily — jose v6 is ESM-only, and the compiled CJS build can't `require()` it).
4. **Role and blocked-status are re-read from MongoDB on every request** — blocking a user or changing a role takes effect immediately, even with an unexpired token. Role/id are never trusted from body, params or token payload (except `sub`).
5. `verifyAdmin` / `verifySeller` / `verifyBuyer` then gate each route (401/403), and ownership is checked per-resource.

**Key design decisions:**

- **Two packages, one database.** Client and server are independent npm projects sharing one MongoDB — Better Auth owns `user`/`session`; Express reads `user` directly. `role`/`status` are `input: false` Better Auth fields: clients can never set them.
- **Denormalised catalogue fields.** Public queries filter/sort on `finalPrice`, `ratingAvg`, `totalSales` maintained by writers, with matching Mongo indexes — fast listing without runtime joins. `PUBLIC_PROJECTION` strips private fields (`fileKey`, `rejectionReason`) from every public response.
- **Degrades, doesn't die.** Missing Gemini key → catalogue recommendations; missing storage/payment keys → clean 503s on those features only.

## 📁 Project structure

```
pixelmart/
├── pixelmart-client/            # Next.js storefront + auth + dashboards
│   └── src/app/                 # routes: products, dashboard/{buyer,seller,admin}, cart, checkout, payment…
│   └── src/lib/                 # api.ts (authenticated), public-api.ts (server fetchers), auth.ts, session.ts…
├── pixelmart-server/            # Express REST API
│   ├── api/index.ts             # Vercel serverless entry (exports the app)
│   ├── scripts/                 # seed, seed-demo-users, make-admin, remove-admin
│   └── src/modules/<domain>/    # products, orders, payments, downloads, sellers, admin, ai, reviews…
└── screenshots/                 # README screenshots
```

> This repo also ships as two standalone repos (`pixelmart-client` and `pixelmart-server`), each with its own README tailored to that package.

## 🚀 Run locally

**Prerequisites:** Node 20+, a MongoDB database (Atlas free tier works), a Supabase project with a private `product-files` bucket (for uploads/downloads), imgbb key (photos), optional: Gemini key, SSLCommerz sandbox store, Google OAuth client.

```bash
# 1 — server (terminal 1)
cd pixelmart-server
cp .env.example .env        # fill in values (see table below)
npm install
npm run seed                # demo categories/sellers/products/reviews (safe to re-run)
npm run dev                 # http://localhost:5000

# 2 — client (terminal 2)
cd pixelmart-client
cp .env.example .env.local  # fill in values
npm install
npm run dev                 # http://localhost:3000
```

Then create the demo accounts (needs the client running — it signs up through the client's real auth API, then promotes roles in MongoDB):

```bash
cd pixelmart-server
APP_URL=http://localhost:3000 npm run seed-demo-users
# Windows PowerShell:  $env:APP_URL="http://localhost:3000"; npm run seed-demo-users
```

**Verify (no test suite — lint + typecheck + build per package):**

```bash
# pixelmart-client/
npm run lint && npx tsc --noEmit && npm run build

# pixelmart-server/
npm run typecheck && npm run build
```

### Environment variables

**Shared rule:** client and server must point at the **same** `MONGODB_URI` / `MONGODB_DB`.

Client (`pixelmart-client/.env.local`):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Express API base (default `http://localhost:5000`, no trailing slash) |
| `NEXT_PUBLIC_APP_URL` | Public app URL (also the trusted origin) |
| `BETTER_AUTH_URL` | Same as app URL locally |
| `BETTER_AUTH_SECRET` | Long random secret |
| `MONGODB_URI` / `MONGODB_DB` | Shared database |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth (redirect: `<app>/api/auth/callback/google`) |
| `NEXT_PUBLIC_IMGBB_KEY` | imgbb key for photo uploads |

Server (`pixelmart-server/.env`, all read in `src/config/env.ts` unless noted):

| Variable | Purpose |
|---|---|
| `PORT` (5000) / `NODE_ENV` | Local listen port / environment (ignored on Vercel) |
| `MONGODB_URI` / `MONGODB_DB` | Shared database |
| `CLIENT_URL` | The **only** CORS origin allowed (exact client URL) |
| `PUBLIC_API_URL` | Public API URL — builds SSLCommerz callback URLs (read in `src/utils/sslcommerz.ts`) |
| `BETTER_AUTH_JWKS_URL` | `<client>/api/auth/jwks` |
| `BETTER_AUTH_ISSUER` | Client URL |
| `SSLC_STORE_ID` / `SSLC_STORE_PASSWORD` / `SSLC_IS_LIVE` | SSLCommerz credentials; `false` = sandbox |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_BUCKET` | Private storage (`product-files` bucket; URL without `/rest/v1` suffix) |
| `GEMINI_API_KEY` | Optional — AI recommendations fall back to catalogue matching without it |
| `APP_URL` | Script-only (`seed-demo-users`), not an app runtime var |

## 🔑 Demo accounts (quick login)

One-click quick login is on the **Login page** (also usable manually):

| Role | Email | Password |
|---|---|---|
| Admin | admin@pixelmart.com | Admin123! |
| Seller | seller@pixelmart.com | Seller123! |
| Buyer | buyer@pixelmart.com | Buyer123! |

## 📦 Deployment (Vercel)

This repo deploys as **two Vercel projects**, both imported from the same GitHub repo:

1. **Server project** — Root Directory `pixelmart-server`. `api/index.ts` exports the Express app; `vercel.json` builds it with `@vercel/node` and rewrites all routes to it. Set the server env vars above (`CLIENT_URL`, `BETTER_AUTH_JWKS_URL`, `BETTER_AUTH_ISSUER` pointing at the client; `PUBLIC_API_URL` at the server).
2. **Client project** — Root Directory `pixelmart-client`, framework Next.js. Set the client env vars (`NEXT_PUBLIC_API_URL` at the server; `NEXT_PUBLIC_APP_URL`/`BETTER_AUTH_URL` at the client).
3. Because the two reference each other, deploy both once to learn their real URLs, plug them into each other's env vars, then **redeploy both with build cache disabled** (`NEXT_PUBLIC_*` values are baked in at build time).
4. MongoDB Atlas: allow `0.0.0.0/0` (Vercel IPs are dynamic). Supabase bucket must be **private**.
5. Post-deploy: `npm run seed` and `APP_URL=<live-client> npm run seed-demo-users`, then run the smoke checklist — health endpoint, home page loads products, login persists across reload for every dashboard, sandbox purchase end-to-end including download.

## 🧰 npm packages

**Client:** `next`, `react`, `react-dom`, `better-auth`, `mongodb`, `motion`, `lucide-react`, `recharts`, `react-hook-form`, `@hookform/resolvers`, `zod`, `sonner`, `sweetalert2`, `tailwindcss` (+`@tailwindcss/turbopack`), `eslint`/`eslint-config-next`, `typescript`.

**Server:** `express`, `cors`, `helmet`, `morgan`, `cookie-parser`, `dotenv`, `mongodb`, `jose`, `zod`; dev: `typescript`, `tsx`, `@types/*`.

## ❓ FAQ

**How does authentication across two apps actually work?**
Better Auth runs in the client (JWT plugin). The client sends the short-lived JWT as a Bearer token; Express verifies it against the client's JWKS endpoint with `jose`, then re-reads role/blocked-status from MongoDB on every request. Authorization is layered: Next proxy (optimistic cookie check) → `requireSession(role)` in dashboard pages → `verifyAdmin/Seller/Buyer` middleware in Express (401/403) → per-resource ownership checks.

**I'm a buyer — what do I get after paying?**
Instant access from My Purchases: a short-lived signed download URL for the paid product. If the seller later updates the file, you get an "updated since purchase" badge. You can also review the product (one review per buyer per product, verified purchases only).

**I'm a creator — how do I start selling, and what do I earn?**
Register, submit a *Become a Seller* application, wait for admin approval (you can also complete seller verification for a badge), then add products. Each sale pays you **90%** (10% platform commission), tracked in your earnings dashboard. There are no automated payouts yet — earnings are reported in-app (see Limitations).

**How does a product get onto the storefront?**
Upload (private file to Supabase + cover image) → status **Pending** → admin reviews → **Approved** (public) or **Rejected with a reason** to fix and resubmit. Public queries only ever return approved products from active sellers, and private fields are stripped from responses.

**Can payments be faked or amounts tampered with?**
No. Pricing is recomputed server-side at checkout (coupons applied server-side), and the success callback is verified with SSLCommerz's validation API (`val_id`, amount, transaction) before the order is marked paid — exactly once, so duplicate callbacks/IPNs can't double-credit sales.

**Where are the actual product files?**
In a **private** Supabase Storage bucket. MongoDB stores only the storage key. Sellers upload via short-lived signed upload URLs (browser → Supabase directly); buyers download via signed URLs issued only after a paid-order check.

**What happens if an API key (Gemini/SSLCommerz/Supabase) is missing?**
Graceful degradation: AI recommendations fall back to catalogue matching; payments/storage return clean 503s. The rest of the marketplace keeps working.

**Can a blocked user still use the site or API?**
No — blocked users can't create a session (Better Auth hook), lose dashboard access, and are rejected per-request by the API even with a still-valid token, because status is re-read from the DB every time.

**Why do client and server share one database?**
It's deliberate: Better Auth (client) owns users/sessions; the API reads the same `user` collection so role/block changes are instantly consistent across both apps. The trade-off is a shared contract — both must use the same `MONGODB_URI`/`MONGODB_DB`.

**How do I verify changes?**
There is no automated test suite yet. Per package: client — `npm run lint`, `npx tsc --noEmit`, `npm run build`; server — `npm run typecheck`, `npm run build`. (CI workflow files are included in each package.)

**Is this production-ready for real money?**
Payments run against the SSLCommerz **sandbox** until a live merchant account is configured (`SSLC_IS_LIVE`), and seller payouts are reporting-only. Everything else — auth, moderation, downloads, separation of private data — is built production-style.

## ⚠️ Current limitations & future work

- Real SSLCommerz merchant account (sandbox only today); automated seller payouts (earnings reporting today)
- No automated test suite or root-level CI — verification is lint/typecheck/build (+ included per-package CI workflows)
- Hand-built UI components with a custom "Studio Paper" design system (no component library)

## 👤 Author / contact

Built by **Taminul Islam** — [GitHub](https://github.com/taminulislam27) · <!-- TODO: add email / LinkedIn / portfolio links here before publishing -->

<!-- TODO: after final deployment, double-check the Live links at the top match your Vercel project URLs. -->
