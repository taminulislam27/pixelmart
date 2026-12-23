import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  mongoUri: process.env.MONGODB_URI ?? "",
  mongoDb: process.env.MONGODB_DB ?? "pixelmart",
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:3000",
  jwksUrl: process.env.BETTER_AUTH_JWKS_URL ?? "",
  authIssuer: process.env.BETTER_AUTH_ISSUER ?? "",
  sslStoreId: process.env.SSLC_STORE_ID ?? "",
  sslStorePass: process.env.SSLC_STORE_PASSWORD ?? "",
  sslIsLive: process.env.SSLC_IS_LIVE === "true",
  // Accept both the project URL and the REST endpoint URL if pasted by mistake.
  supabaseUrl: (process.env.SUPABASE_URL ?? "").replace(/\/rest\/v1\/?$/, "").replace(/\/$/, ""),
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  supabaseBucket: process.env.SUPABASE_BUCKET ?? "product-files",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
};

export const sslBaseUrl = env.sslIsLive
  ? "https://securepay.sslcommerz.com"
  : "https://sandbox.sslcommerz.com";
