import { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { env } from "../config/env";
import { getDb } from "../config/db";
import { HttpError } from "./errorHandler";

export type Role = "admin" | "seller" | "buyer";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

// PHASE 1: Better Auth JWT plugin exposes a JWKS endpoint; Express verifies tokens against it.
// Role and id come ONLY from the verified token - never from the request body or params.
// jose v6 is ESM-only: the compiled CJS output (Vercel @vercel/node, `npm run build`)
// cannot require() it (ERR_REQUIRE_ESM at startup), so import it lazily instead.
// tsx masked this locally because it handles ESM/CJS interop itself.
let josePromise: Promise<typeof import("jose")> | null = null;
const loadJose = () => (josePromise ??= import("jose"));

let jwksPromise: ReturnType<typeof getJwks> | null = null;
async function getJwks() {
  if (!env.jwksUrl) return null;
  const { createRemoteJWKSet } = await loadJose();
  return createRemoteJWKSet(new URL(env.jwksUrl));
}
const getJwksCached = () => (jwksPromise ??= getJwks());

export async function verifyToken(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Missing token");
    const jwks = await getJwksCached().catch(() => {
      throw new HttpError(500, "Auth is not configured");
    });
    if (!jwks) throw new HttpError(500, "Auth is not configured");

    const { jwtVerify } = await loadJose();
    const { payload } = await jwtVerify(header.slice(7), jwks, {
      issuer: env.authIssuer || undefined,
    });

    // Re-read role/status from the DB so a block or role change takes effect immediately,
    // even while the user still holds an unexpired token.
    const id = String(payload.sub);
    const dbUser = ObjectId.isValid(id)
      ? await (await getDb()).collection("user").findOne({ _id: new ObjectId(id) })
      : null;
    if (!dbUser) throw new HttpError(401, "User not found");
    if (dbUser.status === "blocked") throw new HttpError(403, "Account blocked");

    req.user = {
      id,
      email: String(dbUser.email ?? ""),
      role: (dbUser.role as Role) ?? "buyer",
    };
    next();
  } catch (err) {
    if (err instanceof HttpError) return next(err);
    // Log the reason (never the token itself): issuer/JWKS misconfiguration on the
    // server shows up here as e.g. unexpected "iss" claim or a JWKS fetch failure.
    console.error("verifyToken rejected token:", (err as Error)?.message ?? err);
    const expired = (err as { code?: string }).code === "ERR_JWT_EXPIRED";
    next(new HttpError(401, expired ? "Token expired" : "Invalid token"));
  }
}

const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, "Unauthenticated"));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, "Forbidden"));
    next();
  };

export const verifyAdmin = requireRole("admin");
export const verifySeller = requireRole("seller");
export const verifyBuyer = requireRole("buyer");
