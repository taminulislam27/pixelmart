import { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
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
const jwks = env.jwksUrl ? createRemoteJWKSet(new URL(env.jwksUrl)) : null;

export async function verifyToken(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Missing token");
    if (!jwks) throw new HttpError(500, "Auth is not configured");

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
