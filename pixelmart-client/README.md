# PixelMart — Client

**PixelMart** is a multi-vendor digital product marketplace where independent creators sell website templates, UI kits, source-code packages, graphics, illustrations, e-books and presentation templates, and buyers discover, purchase and securely download them.

This package is the Next.js storefront + authentication + role dashboards. It talks to the Express API in the sibling `pixelmart-server` package (see that repo's README for the API, payments and storage details). In the combined repo, the root `README.md` covers the whole product.

- **Live URL:** https://pixelmart-client-bay.vercel.app
- **Stack:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Better Auth

## 📸 Screenshots

*Captured from the running app on localhost.*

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

## Key features

- Public storefront: Home (hero search, featured/trending/recent products, featured creators, customer reviews, AI recommendations), Explore Products (server-side search, filters, sorting, pagination), Product Details with reviews and AI "similar products", public seller profiles, About / Contact / Privacy / Terms pages.
- Authentication with Better Auth (MongoDB adapter): email/password (uppercase + lowercase + ≥6 chars, enforced server-side too) and Google login; new users are Buyers; photo upload via imgbb or URL. Role/status can never be set by clients (`input: false` fields); blocked users can't start a session.
- Role-based dashboards with a responsive sidebar shell:
  - **Buyer:** overview stats, My Purchases with secure downloads + "updated since purchase" badges, My Reviews (create/edit/delete), Wishlist, Profile.
  - **Seller:** overview with sales charts and best sellers, Add/My Products (private file upload, pending → admin approval, rejection reasons), Sales, Earnings (10% commission / 90% net), Reviews, Seller Profile + verification.
  - **Admin:** overview with revenue/registration/category charts, Users (role change, block/unblock), Seller Applications + verifications, Product moderation, Orders, Payments, Review moderation, Coupons.
- Cart + checkout with order summary and coupon support; payment via SSLCommerz (initiated and verified by the server), with Success / Failed / Cancelled pages; instant signed-URL downloads after payment.
- AI product recommendations (Gemini via the Express backend with catalogue fallback), product comparison (up to 3), wishlist.
- Quick-login demo accounts for examination (see below), loading/error/not-found pages, Motion animations, fully responsive "Studio Paper" design system (one tangerine accent, ink text on accent, serif headings only — see tokens at the top of `src/app/globals.css`).

## How buying & selling works (user journeys)

**Buying:** register/login → search & filter on Explore → product page (reviews, similar items) → add to cart / wishlist / compare → checkout (coupon applied) → pay via SSLCommerz → download instantly from My Purchases → optionally review the product.

**Selling:** register → *Become a Seller* application → admin approves → seller profile (+ optional verification) → Add Product (cover image + private file upload; starts as Pending) → admin approves or rejects with a reason → product appears in the catalogue → sales & 90%-net earnings tracked in the dashboard.

## Demo accounts (quick login on the Login page)

| Role | Email | Password |
|---|---|---|
| Admin | admin@pixelmart.com | Admin123! |
| Seller | seller@pixelmart.com | Seller123! |
| Buyer | buyer@pixelmart.com | Buyer123! |

Create them in any environment with the server script `npm run seed-demo-users` (see server README), or register in the UI and promote with the server scripts.

## Run locally

```bash
cp .env.example .env.local   # fill values (see .env.example)
npm install
npm run dev                  # http://localhost:3000 (Express API must also be running)
```

Verification: `npm run lint`, `npx tsc --noEmit`, `npm run build`. There is no typecheck script; `npx tsc --noEmit` is it. No test suite exists in this package.

## Environment variables

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | Live/local server URL, no trailing slash (default `http://localhost:5000`) |
| `NEXT_PUBLIC_APP_URL` | App URL (also the trusted origin) |
| `BETTER_AUTH_URL` | App URL |
| `BETTER_AUTH_SECRET` | Long random secret |
| `MONGODB_URI` / `MONGODB_DB` | **Same database as the server** (Better Auth owns `user`/`session`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth (redirect: `<app>/api/auth/callback/google`) |
| `NEXT_PUBLIC_IMGBB_KEY` | imgbb key for photo uploads |

Notes for future maintainers: public pages fetch the API server-side (`src/lib/public-api.ts`, `cache: "no-store"`) — the API must be running or pages throw. Authenticated calls go through `src/lib/api.ts` (attaches the Bearer token from `authClient.token()`). Authorization is layered: `src/proxy.ts` (optimistic cookie check) → `requireSession(role?)` in dashboard pages → API middleware. This is Next.js 16: middleware is `proxy.ts`, and route `params`/`searchParams` are promises — see the auto-generated `AGENTS.md` in this folder and `node_modules/next/dist/docs/`.

## npm packages used

`next`, `react`, `react-dom`, `better-auth`, `mongodb`, `motion`, `lucide-react`, `recharts`, `react-hook-form`, `@hookform/resolvers`, `zod`, `sonner`, `sweetalert2`, `tailwindcss` (+ `@tailwindcss/turbopack`), `eslint` / `eslint-config-next`, `typescript`.

All secrets live in environment variables (`.env.local` locally, Vercel project settings in production) — never in code.

## Deployment (Vercel)

Deploy this repo as a Next.js app on Vercel with **Root Directory** set to this package (in the combined repo), and set the environment variables above pointing at the live server. `NEXT_PUBLIC_*` values are baked in at build time — after changing them, redeploy with build cache disabled.

After deploy: seed demo data + demo accounts from the server repo, then verify login persistence on reload for every dashboard route.

## FAQ

**Why does the home page fail if the API is down?**
Public pages fetch the Express API server-side with `cache: "no-store"` (fresh catalogue data, no stale prerender). If the API is unreachable the fetch throws into the error boundary — by design, rather than silently showing stale data.

**How is a user's role enforced in the UI?**
Layered: `src/proxy.ts` only checks the session cookie exists; `requireSession(role)` in each dashboard layout checks the real role (and blocked status, re-read from MongoDB); the API independently enforces roles on every route. The UI is never the security boundary.

**Can clients set their own role at sign-up?**
No. `role` and `status` are `input: false` Better Auth fields defaulting to `buyer`/`active`; only direct DB writes or the server scripts (`make-admin`, approve seller application) can change them.
