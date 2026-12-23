import { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env";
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
const jwks = env.jwksUrl ? createRemoteJWKSet(new URL(env.jwksUrl)) : null;

export async function verifyToken(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Missing token");
    if (!jwks) throw new HttpError(500, "Auth is not configured");

    const { payload } = await jwtVerify(header.slice(7), jwks, {
      issuer: env.authIssuer || undefined,
    });

    // TODO (Phase 1): also load the user from MongoDB and reject blocked accounts (403).
    req.user = {
      id: String(payload.sub),
      email: String(payload.email ?? ""),
      role: (payload.role as Role) ?? "buyer",
    };
    next();
  } catch (err) {
    if (err instanceof HttpError) return next(err);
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
