# PixelMart — agent notes

Two independent npm packages; **no root `package.json`/workspace** (a stray root `package-lock.json` is tracked — ignore it). Run `npm install` and every script inside each package separately.

- `pixelmart-client/` — Next.js 16 (App Router, React 19) storefront + auth + dashboards. `@/*` → `src/*`.
- `pixelmart-server/` — Express 5 + TypeScript REST API (`src/app.ts` is the app; `src/server.ts` listens locally, `api/index.ts` exports it for Vercel — see `vercel.json`).

Feature inventory lives in each package's `README.md` — trust those over memory, but verify env/script claims against code (they drift).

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
npm run build && npm start     # start needs dist/ first (main: dist/src/server.js)
npm run seed                   # demo data (see Data)
npm run seed-demo-users        # needs client running at APP_URL (default http://localhost:3000)
npm run make-admin -- you@example.com    # user must already be registered
npm run remove-admin -- you@example.com  # refuses to remove the last admin
```

There are **no tests**. Verify with lint + typecheck + build in the package you touched (client build needs env vars present — see CI dummy env in `pixelmart-client/.github/workflows/ci.yml`). Each package has such a `ci.yml`, but see Git below: in the root repo they are inert files, not running CI.

## Git — three overlapping repos (read before committing)

- **Root repo** (`pixelmart/`, branch `main`, remote `github.com/taminulislam27/pixelmart`) tracks the files of *both* packages. This is the only repo with a remote.
- **Nested repos** `pixelmart-client/.git` and `pixelmart-server/.git` also exist, track the same files independently, and have **no remotes**. `git status`/`commit` run inside a package dir targets the nested repo, *not* the root — a commit there never reaches the remote.
- Before any commit/push, run `git remote -v` and `git status` in the exact directory you intend, and commit in the root repo when publishing. Never assume one repo's status reflects the others.

## Env wiring (both apps share one MongoDB)

- `.env.example` exists in both packages (canonical key list): copy to `pixelmart-client/.env.local` / `pixelmart-server/.env` and fill in. Server keys are centralised in `src/config/env.ts`; client keys are read across `src/lib/` and a few components/pages (`NEXT_PUBLIC_API_URL` especially).
- Both must point at the **same** `MONGODB_URI`/`MONGODB_DB`: Better Auth (in the client) owns the `user`/`session` collections; Express reads `user` directly. Local server values: `BETTER_AUTH_JWKS_URL=http://localhost:3000/api/auth/jwks`, `BETTER_AUTH_ISSUER=http://localhost:3000`, `CLIENT_URL=http://localhost:3000` (single exact CORS origin).
- Not in `env.ts`: `PUBLIC_API_URL` is read directly in server `src/utils/sslcommerz.ts` (builds gateway callback URLs — must be the tunnel/live URL locally); `APP_URL` is script-only (`seed-demo-users`).
- Optional-but-degrading keys: without `SSLC_*` payments return 503 (`sslConfigured()`), without `SUPABASE_*` uploads return 503 / downloads 502 (`storageConfigured()`), without `GEMINI_API_KEY` AI recommendations fall back to catalogue matching.
- Public client pages fetch Express server-side (`src/lib/public-api.ts`, `cache: "no-store"`) — the API must be running or pages throw.
- Deploy is **two Vercel projects from this one repo** (root directory = each package). The two URLs reference each other in env vars, and `NEXT_PUBLIC_*` values are baked in at build time — after fixing cross-URLs, redeploy **both with build cache disabled**.

## Auth — don't reinvent it

Flow: client Better Auth (JWT plugin, 15-min tokens, `src/lib/auth.ts`) → `authClient.token()` (`src/lib/auth-client.ts`) → `Authorization: Bearer …` → Express `verifyToken` (`src/middleware/auth.ts`) verifies via JWKS (`jose`), then **re-reads role/status from MongoDB on every request**. Block/role changes apply immediately; never trust role/id from body, params, or token payload (except `sub`) — even though the JWT payload carries a role claim, the server ignores it.

- **`jose` must stay a lazy dynamic `import()` in `src/middleware/auth.ts`** — v6 is ESM-only, so a static import crashes the compiled CJS build (`ERR_REQUIRE_ESM` at startup, every route dead on Vercel) while `tsx` dev masks it locally. If the API returns `FUNCTION_INVOCATION_FAILED` even on `/api/health`, check for a reintroduced static import first.

- `role`/`status` are `input: false` Better Auth fields — clients can never set them at sign-up; only DB/scripts change them. Blocked users also can't start a session (hook in `src/lib/auth.ts`).
- Client split: `src/lib/api.ts` = authenticated calls (attaches Bearer token); `src/lib/public-api.ts` = unauthenticated server fetchers (throws `NotFoundError` on 404 — catch it to call `notFound()`).
- Authorization is layered: `src/proxy.ts` is only an optimistic cookie check → `requireSession(role?)` (`src/lib/session.ts`) in dashboard pages → `verifyAdmin`/`verifySeller`/`verifyBuyer` on Express routes (401/403). Note: the UI role comes from the session cookie cache (≤5 min, `cookieCache` in `src/lib/auth.ts`; `requireSession` re-reads only `status`) — the API's per-request DB re-read is authoritative, so a fresh role change can lag in dashboards but not in API access.

## Data / server conventions

- Modules live in `pixelmart-server/src/modules/<name>/<name>.routes.ts`; logic-heavy ones get a `.service.ts` (products). Shared plumbing: `src/config/{env,db,indexes}.ts`, `src/middleware/{auth,errorHandler}.ts`. `getDb()` caches one client (survives warm serverless invocations) and creates indexes once per instance (`indexes.ts`).
- Responses: `{ success: true, data, pagination? }`; errors `{ success: false, message }` — `throw new HttpError(status, msg)` from async handlers (Express 5 forwards them).
- Public product queries return **approved products from active sellers only** (`status: "approved"` + `sellerId` in `activeSellerIds()` = role `seller` and not blocked; a blocked/demoted seller's catalogue disappears everywhere, incl. product details 404ing) and filter/sort on the denormalised `finalPrice` (= discount price if present), `ratingAvg`, `totalSales` — writers must maintain these fields. `PUBLIC_PROJECTION` strips `fileKey`/`rejectionReason`; never send private fields to clients.
- In `products.routes.ts`, fixed paths (`/featured`, `/trending`, `/recent`) are registered **before** `/:id` — keep that order.
- `npm run seed` is safe to re-run: it deletes only `{ seed: true }` docs first. Seeded users have no credentials and cannot log in; seeded products have placeholder `fileKey`s.
- Demo accounts (quick login on `/login`, passwords in client `src/lib/demo.ts`): `admin@` / `seller@` / `buyer@pixelmart.com`. Create/refresh with server `npm run seed-demo-users`, which signs up via the *running client's* Better Auth API then promotes roles in MongoDB.

## Payments / storage gotchas

- SSLCommerz is sandbox-only until a real merchant is configured (`SSLC_IS_LIVE`); callbacks at `/api/payments/sslcommerz/*` are verified server-side via gateway `val_id` (amount + transaction must match, order credited paid exactly once) — don't trust the browser redirect. Checkout likewise re-reads prices and applies coupons server-side; never trust client-sent amounts. Payouts are reporting-only (no automated payouts).
- Supabase: only storage *keys* are stored in MongoDB; uploads/downloads use short-lived signed URLs to the private bucket (`src/utils/storage.ts`), and downloads additionally require a **paid order** for that product (`src/modules/downloads/`). `SUPABASE_URL` pasted with a `/rest/v1` suffix is stripped in `env.ts`; signed URLs come back relative to `/storage/v1` — see `toAbsolute` in `storage.ts` before "fixing" URL building.

## Next.js 16 / styling quirks

- **Read `pixelmart-client/AGENTS.md` first** — it is auto-generated by `next dev` (Next 16 breaking changes; docs in `pixelmart-client/node_modules/next/dist/docs/`). Don't delete it; it regenerates.
- Middleware is now **Proxy**: `src/proxy.ts`, not `middleware.ts`. Route `params`/`searchParams` are Promises — `await` them.
- Tailwind v4 is CSS-first: no PostCSS/Tailwind config; `@import "tailwindcss"` + `@theme inline` in `src/app/globals.css`, wired via the Turbopack rule in `next.config.ts`. Don't add a `tailwind.config.*`.
- Design system is the "Studio Paper" tokens at the top of `globals.css`: one tangerine accent, **ink text on accent** (white fails contrast), serif (`Fraunces`) for headings only, identical heading/button/card styles everywhere.
