import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  mongoUri: process.env.MONGODB_URI ?? "",
  mongoDb: process.env.MONGODB_DB ?? "pixelmart",
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:3000",
  jwksUrl: process.env.BETTER_AUTH_JWKS_URL ?? "",
  authIssuer: process.env.BETTER_AUTH_ISSUER ?? "",
};
