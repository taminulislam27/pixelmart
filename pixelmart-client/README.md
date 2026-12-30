# PixelMart — Client

**PixelMart** is a multi-vendor digital product marketplace where independent creators sell website templates, UI kits, source-code packages, graphics, illustrations, e-books and presentation templates, and buyers discover, purchase and securely download them.

- **Live URL:** _to be added after Vercel deployment_
- **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS 4 + Better Auth

## Key features

- Public storefront: Home (hero search, featured/trending/recent products, featured creators, customer reviews, AI recommendations), Explore Products (server-side search, filters, sorting, pagination), Product Details with reviews and AI “similar products”, public seller profiles, About / Contact / Privacy / Terms pages.
- Authentication with Better Auth (MongoDB adapter): email/password (uppercase + lowercase + ≥6 chars) and Google login; new users are Buyers; photo upload via imgbb or URL. Role/status can never be set by clients.
- Role-based dashboards with a responsive sidebar shell:
  - **Buyer:** overview stats, My Purchases with secure downloads + “updated since purchase” badges, My Reviews (create/edit/delete), Wishlist, Profile.
  - **Seller:** overview with sales charts and best sellers, Add/My Products (private file upload, pending → admin approval, rejection reasons), Sales, Earnings (10% commission / 90% net), Reviews, Seller Profile + verification.
  - **Admin:** overview with revenue/registration/category charts, Users (role change, block/unblock), Seller Applications + verifications, Product moderation, Orders, Payments, Review moderation, Coupons.
- Cart + checkout with order summary and coupon support; payment via SSLCommerz (initiated and verified by the server), with Success / Failed / Cancelled pages; instant signed-URL downloads after payment.
- AI product recommendations (Gemini via the Express backend with catalogue fallback), product comparison (up to 3), wishlist.
- Quick-login demo accounts for examination (see below), loading/error/not-found pages, Motion animations, fully responsive Studio Paper design system.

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

Verification: `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## npm packages used

`next`, `react`, `react-dom`, `better-auth`, `mongodb`, `motion`, `lucide-react`, `recharts`, `react-hook-form`, `@hookform/resolvers`, `zod`, `sonner`, `sweetalert2`, `tailwindcss` (+ `@tailwindcss/turbopack`), `eslint` / `eslint-config-next`, `typescript`.

All secrets live in environment variables (`.env.local` locally, Vercel project settings in production) — never in code.

## Deployment (Vercel)

Deploy this repo as a Next.js app on Vercel and set these environment variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | Live server URL (no trailing slash) |
| `NEXT_PUBLIC_APP_URL` | Live client URL |
| `BETTER_AUTH_URL` | Live client URL |
| `BETTER_AUTH_SECRET` | Long random secret |
| `MONGODB_URI` / `MONGODB_DB` | Same database as the server |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth (redirect: `<live-client>/api/auth/callback/google`) |
| `NEXT_PUBLIC_IMGBB_KEY` | imgbb key for photo uploads |

After deploy: seed demo data + demo accounts from the server repo, then verify login persistence on reload for every dashboard route.
