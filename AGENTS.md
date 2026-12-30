# PixelMart — agent notes

Two independent npm packages; **no root `package.json`/workspace** (ignore the stray empty root `package-lock.json`) — run `npm install` and every script inside each package separately. Each package is also its own git repo (see Git warning).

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
npm run build && npm start     # start runs dist/src/server.js; needs dist/ first
npm run seed                   # demo data (see Data)
npm run seed-demo-users        # demo login accounts; needs client running at APP_URL
npm run make-admin -- you@example.com    # user must already be registered
npm run remove-admin -- you@example.com  # refuses to remove the last admin
```

There are **no automated tests**. Each sub-repo instead has its own CI (`.github/workflows/ci.yml`, push to `main` / PRs, Node 20): client `npm ci → lint → npx tsc --noEmit → build` (the workflow supplies dummy env vars — copy that pattern if a local build complains about missing env); server `npm ci → typecheck → build`. Mirror CI locally in the package you touched.

## Env wiring (both apps share one MongoDB)

- Both packages ship a `.env.example` — copy to `pixelmart-client/.env.local` / `pixelmart-server/.env` and fill in from the keys used in code.
- Client keys: `NEXT_PUBLIC_API_URL` (default `http://localhost:5000`), `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_IMGBB_KEY`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `MONGODB_URI`, `MONGODB_DB`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
- Server keys in `src/config/env.ts`: `PORT`, `NODE_ENV`, `MONGODB_URI`, `MONGODB_DB` (default `pixelmart`), `CLIENT_URL` (exact CORS origin, default `http://localhost:3000`), `BETTER_AUTH_JWKS_URL`, `BETTER_AUTH_ISSUER`, `SSLC_STORE_ID`, `SSLC_STORE_PASSWORD`, `SSLC_IS_LIVE`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`, `GEMINI_API_KEY`. Plus `PUBLIC_API_URL`, read directly in `src/utils/sslcommerz.ts` (not `env.ts`) to build payment callbacks; `APP_URL` is read only by `scripts/seed-demo-users.ts`.
- Both must point at the **same** `MONGODB_URI`/`MONGODB_DB`: Better Auth (in the client) owns the `user`/`session` collections; Express reads `user` directly. Local values: `BETTER_AUTH_JWKS_URL=http://localhost:3000/api/auth/jwks`, `BETTER_AUTH_ISSUER=http://localhost:3000`.
- Public client pages fetch Express server-side (`src/lib/public-api.ts`, `cache: "no-store"`) — the API must be running or pages throw.

## Auth — don't reinvent it

Flow: client Better Auth (JWT plugin, 15-min tokens, `src/lib/auth.ts`) → `authClient.token()` (`src/lib/auth-client.ts`) → `Authorization: Bearer …` → Express `verifyToken` (`src/middleware/auth.ts`) verifies via JWKS (`jose`), then **re-reads role/status from MongoDB on every request** (only `sub` is trusted from the token). Block/role changes apply immediately; never trust role/id from body, params, or token payload.

- `role`/`status` are `input: false` Better Auth fields — clients can never set them at sign-up; only DB/scripts change them. Blocked users also can't start a session (hook in `src/lib/auth.ts`).
- Client split: `src/lib/api.ts` = authenticated calls (attaches Bearer token); `src/lib/public-api.ts` = unauthenticated server fetchers (throws `NotFoundError` on 404 — catch it to call `notFound()`).
- Authorization is layered: `src/proxy.ts` is only an optimistic cookie check → `requireSession(role?)` (`src/lib/session.ts`) in dashboard pages → `verifyAdmin`/`verifySeller`/`verifyBuyer` on Express routes (401/403).

## Data / server conventions

- Modules live in `pixelmart-server/src/modules/<name>/<name>.routes.ts`; logic-heavy ones get a `.service.ts` (products). Shared plumbing: `src/config/{env,db,indexes}.ts`, `src/middleware/{auth,errorHandler}.ts`. `getDb()` caches one client and creates indexes once per instance (`indexes.ts`).
- Responses: `{ success: true, data, pagination? }`; errors `{ success: false, message }` — `throw new HttpError(status, msg)` from async handlers (Express 5 forwards them).
- Public product queries return **approved products only** and filter/sort on the denormalised `finalPrice` (= discount price if present), `ratingAvg`, `totalSales` — writers must maintain these fields. `PUBLIC_PROJECTION` strips `fileKey`/`rejectionReason`; never send private fields to clients.
- In `products.routes.ts`, fixed paths (`/featured`, `/trending`, `/recent`) are registered **before** `/:id` — keep that order.
- Non-obvious data modelling: coupons are an array on a singleton platform-config doc (`slug: "__platform_config"`) inside the `categories` collection (`src/config/coupons.ts`); wishlist IDs are an array field on the `user` doc.
- `npm run seed` is safe to re-run: it deletes only `{ seed: true }` docs first. Seeded users have no credentials and cannot log in; seeded products have placeholder `fileKey`s.

## Integration gotchas

- SSLCommerz is sandbox by default (`SSLC_IS_LIVE=false`); callbacks hit `/api/payments/sslcommerz/*` and success is verified via the gateway `val_id` before an order is marked paid. Locally, `PUBLIC_API_URL` must be a reachable (tunnel/live) URL or callbacks never arrive.
- `SUPABASE_URL` may be pasted with a `/rest/v1` suffix — `env.ts` strips it; Supabase signed URLs are relative to `/storage/v1` (see `utils/storage.ts` `toAbsolute`). Only storage keys are stored in MongoDB; downloads are short-lived signed URLs issued after a paid-order check. Gemini recommendations fall back to catalogue matching when no/wrong key — a silent fallback, not an error.
- Demo accounts (quick login on `/login`): emails/passwords in client `src/lib/demo.ts`. Create/refresh with server `npm run seed-demo-users`, which signs users up through the real Better Auth API (so logins work — unlike `npm run seed`) then promotes roles in MongoDB.

## Next.js 16 / styling quirks

- **Read `pixelmart-client/AGENTS.md` first** — it is auto-generated by `next dev` (Next 16 breaking changes; docs in `pixelmart-client/node_modules/next/dist/docs/`). Don't delete it; it regenerates, and committing it keeps the tree clean.
- Middleware is now **Proxy**: `src/proxy.ts`, not `middleware.ts`. Route `params`/`searchParams` are Promises — `await` them.
- Tailwind v4 is CSS-first: no PostCSS/Tailwind config; `@import "tailwindcss"` + `@theme inline` in `src/app/globals.css`, wired via the Turbopack rule in `next.config.ts`. Don't add a `tailwind.config.*`. Components are hand-built — there is no `components.json`/shadcn setup.
- Design system is the "Studio Paper" tokens at the top of `globals.css`: one tangerine accent, **ink text on accent** (white fails contrast), serif (`Fraunces`) for headings only, identical heading/button/card styles everywhere.

## Git warning

This folder is **not its own git repo** — the git toplevel is `C:\Users\Moni` (the home directory), so `git status` here lists the entire home directory. Each package is its own repo on `main`, currently with **no git remote configured** — verify with `git remote -v` inside the package before pushing, never use the parent home-dir remote, and never stage broadly from here.
