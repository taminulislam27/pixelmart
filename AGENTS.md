# PixelMart — agent notes

Two independent npm packages; **no root `package.json`/workspace** — run `npm install` and every script inside each package separately.

- `pixelmart-client/` — Next.js 16.5.3 (App Router, React 19) storefront + auth + dashboards. `@/*` → `src/*`.
- `pixelmart-server/` — Express 5 + TypeScript REST API (`src/app.ts` is the app; `src/server.ts` listens locally, `api/index.ts` exports the app for Vercel — see `vercel.json`).

## Commands

```bash
# pixelmart-client/
npm run dev        # :3000
npm run lint       # eslint (eslint.config.mjs)
npx tsc --noEmit   # no typecheck script exists; this is the typecheck
npm run build

# pixelmart-server/
npm run dev                    # tsx watch src/server.ts, PORT default 5000
npm run typecheck              # tsc --noEmit
npm run build && npm start     # start needs dist/ first
npm run seed                   # demo data (see Data)
npm run make-admin -- you@example.com    # user must already be registered
npm run remove-admin -- you@example.com  # refuses to remove the last admin
```

There are **no tests and no CI workflows** — verify with lint + typecheck (and build) in the package you touched.

## Env wiring (both apps share one MongoDB)

- No `.env.example` exists in either package despite what the READMEs say. Create `pixelmart-client/.env.local` / `pixelmart-server/.env` from the keys used in code.
- Client keys: `NEXT_PUBLIC_API_URL` (default `http://localhost:5000`), `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_IMGBB_KEY`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `MONGODB_URI`, `MONGODB_DB`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
- Server keys (all in `src/config/env.ts`): `PORT`, `NODE_ENV`, `MONGODB_URI`, `MONGODB_DB` (default `pixelmart`), `CLIENT_URL` (exact CORS origin, default `http://localhost:3000`), `BETTER_AUTH_JWKS_URL`, `BETTER_AUTH_ISSUER`.
- Both must point at the **same** `MONGODB_URI`/`MONGODB_DB`: Better Auth (in the client) owns the `user`/`session` collections; Express reads `user` directly. Local values: `BETTER_AUTH_JWKS_URL=http://localhost:3000/api/auth/jwks`, `BETTER_AUTH_ISSUER=http://localhost:3000`.
- Public client pages fetch Express server-side (`src/lib/public-api.ts`, `cache: "no-store"`) — the API must be running or pages throw.

## Auth — don't reinvent it

Flow: client Better Auth (JWT plugin, 15-min tokens, `src/lib/auth.ts`) → `authClient.token()` (`src/lib/auth-client.ts`) → `Authorization: Bearer …` → Express `verifyToken` (`src/middleware/auth.ts`) verifies via JWKS (`jose`), then **re-reads role/status from MongoDB on every request**. Block/role changes apply immediately; never trust role/id from body, params, or token payload (except `sub`).

- `role`/`status` are `input: false` Better Auth fields — clients can never set them at sign-up; only DB/scripts change them. Blocked users also can't start a session (hook in `src/lib/auth.ts`).
- Client split: `src/lib/api.ts` = authenticated calls (attaches Bearer token); `src/lib/public-api.ts` = unauthenticated server fetchers (throws `NotFoundError` on 404 — catch it to call `notFound()`).
- Authorization is layered: `src/proxy.ts` is only an optimistic cookie check → `requireSession(role?)` (`src/lib/session.ts`) in dashboard pages → `verifyAdmin`/`verifySeller`/`verifyBuyer` on Express routes (401/403).

## Data / server conventions

- Modules live in `pixelmart-server/src/modules/<name>/<name>.routes.ts`; logic-heavy ones get a `.service.ts` (products). Shared plumbing: `src/config/{env,db,indexes}.ts`, `src/middleware/{auth,errorHandler}.ts`. `getDb()` caches one client and creates indexes once per instance (`indexes.ts`).
- Responses: `{ success: true, data, pagination? }`; errors `{ success: false, message }` — `throw new HttpError(status, msg)` from async handlers (Express 5 forwards them).
- Public product queries return **approved products only** and filter/sort on the denormalised `finalPrice` (= discount price if present), `ratingAvg`, `totalSales` — writers must maintain these fields. `PUBLIC_PROJECTION` strips `fileKey`/`rejectionReason`; never send private fields to clients.
- In `products.routes.ts`, fixed paths (`/featured`, `/trending`, `/recent`) are registered **before** `/:id` — keep that order.
- `npm run seed` is safe to re-run: it deletes only `{ seed: true }` docs first. Seeded users have no credentials and cannot log in; seeded products have placeholder `fileKey`s.

## Current state (Assignment 10 build, Dec 2026)

- Full marketplace implemented on top of the Phase 1–2 base: buyer/seller/admin dashboards (role layouts in `src/app/dashboard/<role>/layout.tsx` + `DashboardShell`), cart + checkout, SSLCommerz payments (`src/utils/sslcommerz.ts`, callbacks at `/api/payments/sslcommerz/*` verifying via gateway `val_id`), Supabase private storage signed upload/download (`src/utils/storage.ts`, `src/modules/downloads`), Gemini AI recommendations (`src/modules/ai`, catalogue fallback), reviews CRUD, seller applications + verification, coupons (embedded in a platform-config doc in `categories`), wishlist (embedded on `user`), comparison, update notifications (order-item `productUpdatedAt` vs current).
- Demo accounts (quick login on `/login`, see `src/lib/demo.ts` client): `admin@pixelmart.com` / `seller@pixelmart.com` / `buyer@pixelmart.com`. Create/refresh with server `npm run seed-demo-users` (needs client `APP_URL`).
- Each package is now its own git repo (`main`): client 26 commits, server 23 (check `git log --oneline`) — remotes were pending user-provided GitHub URLs at last update; verify with `git remote -v` inside each package before pushing (do NOT use the parent home-dir repo remote).
- Known gotcha fixed Dec 2026: `SUPABASE_URL` may be pasted with a `/rest/v1` suffix — `env.ts` strips it; Supabase signed URLs are relative to `/storage/v1` (see `utils/storage.ts` `toAbsolute`). Local `.env` files must provide `PUBLIC_API_URL` (tunnel/live URL) for SSLCommerz callbacks.
- Still absent: real payment merchant account (sandbox only), automated payouts (reporting only, per brief). Client README claims shadcn/ui but there is no `components.json`; components are hand-built.

## Next.js 16 / styling quirks

- **Read `pixelmart-client/AGENTS.md` first** — it is auto-generated by `next dev` (Next 16 breaking changes; docs in `pixelmart-client/node_modules/next/dist/docs/`). Don't delete it; it regenerates.
- Middleware is now **Proxy**: `src/proxy.ts`, not `middleware.ts`. Route `params`/`searchParams` are Promises — `await` them.
- Tailwind v4 is CSS-first: no PostCSS/Tailwind config; `@import "tailwindcss"` + `@theme inline` in `src/app/globals.css`, wired via the Turbopack rule in `next.config.ts`. Don't add a `tailwind.config.*`.
- Design system is the "Studio Paper" tokens at the top of `globals.css`: one tangerine accent, **ink text on accent** (white fails contrast), serif (`Fraunces`) for headings only, identical heading/button/card styles everywhere.

## Git warning

This folder is **not its own git repo** — the git toplevel is `C:\Users\Moni` (home directory, branch `main` with no commits yet), so `git status` here lists the entire home directory. Scope git commands to this folder explicitly and never stage broadly from here.
