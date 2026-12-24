import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { ObjectId } from "mongodb";
import { db, mongoClient } from "./db";

export const auth = betterAuth({
  // Server-side password policy (the client schema alone can be bypassed via direct API calls).
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const password = (ctx.body as { password?: unknown } | undefined)?.password;
        if (
          typeof password !== "string" ||
          password.length < 6 ||
          !/[A-Z]/.test(password) ||
          !/[a-z]/.test(password)
        ) {
          throw new APIError("BAD_REQUEST", {
            message: "Password must be at least 6 characters and include uppercase and lowercase letters",
          });
        }
      }
    }),
  },
  database: mongodbAdapter(db, { client: mongoClient }),
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"],

  emailAndPassword: { enabled: true, minPasswordLength: 6 },

  session: {
    // Signed session cookie cache: server components (requireSession in layouts)
    // usually resolve the session from the cookie instead of a MongoDB round-trip
    // per navigation — cold serverless instances were timing out on that lookup.
    // Role/blocked enforcement still happens per-request in the Express API,
    // which re-reads the user from MongoDB, so a stale cache (≤5 min) cannot
    // grant API access the DB would deny.
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },

  user: {
    additionalFields: {
      // input:false => a client can NEVER set these at sign-up. Only the server changes them.
      role: { type: "string", required: false, defaultValue: "buyer", input: false },
      status: { type: "string", required: false, defaultValue: "active", input: false },
    },
  },

  databaseHooks: {
    session: {
      create: {
        // Blocked users cannot start a session (email or Google).
        before: async (session) => {
          const u = await db
            .collection("user")
            .findOne({ _id: new ObjectId(session.userId) }, { projection: { status: 1 } });
          if (u?.status === "blocked") {
            throw new APIError("FORBIDDEN", { message: "Your account has been blocked." });
          }
          return { data: session };
        },
      },
    },
  },

  plugins: [
    // Exposes /api/auth/token (sign) and /api/auth/jwks (public keys) for the Express server.
    jwt({
      jwt: {
        expirationTime: "15m",
        definePayload: ({ user }) => ({
          email: user.email,
          role: (user as { role?: string }).role ?? "buyer",
        }),
      },
    }),
    nextCookies(), // keep last
  ],
});
