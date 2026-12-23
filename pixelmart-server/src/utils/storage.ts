import { env } from "../config/env";
import { HttpError } from "../middleware/errorHandler";

/**
 * Private file storage via Supabase Storage (service-role key, server-side only).
 * Uploads use short-lived signed upload URLs; downloads use signed GET URLs.
 * Only the storage key is ever saved in MongoDB.
 */
export const storageConfigured = () => Boolean(env.supabaseUrl && env.supabaseServiceKey);

const encKey = (key: string) => key.split("/").map(encodeURIComponent).join("/");

function headers() {
  return {
    apikey: env.supabaseServiceKey,
    Authorization: `Bearer ${env.supabaseServiceKey}`,
    "Content-Type": "application/json",
  };
}

const slugifyFile = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "") || "file.bin";

/** Supabase returns paths relative to the storage API base (e.g. "/object/sign/..."). */
function toAbsolute(signedPath: string): string {
  if (signedPath.startsWith("http")) return signedPath;
  return signedPath.startsWith("/storage/v1/")
    ? `${env.supabaseUrl}${signedPath}`
    : `${env.supabaseUrl}/storage/v1${signedPath}`;
}

function storageError(res: Response, body: Record<string, unknown>): HttpError {
  const msg = String(body.message ?? body.error ?? "request failed");
  console.error(`Supabase storage error ${res.status}: ${msg} (${JSON.stringify(body).slice(0, 200)})`);
  return new HttpError(502, `Storage error (${res.status}): ${msg}`);
}

export async function createSignedUpload(sellerId: string, fileName: string) {
  if (!storageConfigured()) throw new HttpError(503, "File storage is not configured");
  const key = `products/${sellerId}/${Date.now()}-${slugifyFile(fileName)}`;
  const res = await fetch(
    `${env.supabaseUrl}/storage/v1/object/upload/sign/${env.supabaseBucket}/${encKey(key)}`,
    { method: "POST", headers: headers(), body: "{}" }
  );
  const body = (await res.json().catch(() => ({}))) as Record<string, string>;
  const signedPath = body.signedUrl ?? body.url;
  if (!res.ok || !signedPath) throw storageError(res, body);
  return { key, signedUrl: toAbsolute(signedPath) };
}

export async function createSignedDownload(key: string, expiresIn = 300): Promise<string | null> {
  if (!storageConfigured() || key.startsWith("seed/")) return null;
  const res = await fetch(
    `${env.supabaseUrl}/storage/v1/object/sign/${env.supabaseBucket}/${encKey(key)}`,
    { method: "POST", headers: headers(), body: JSON.stringify({ expiresIn }) }
  );
  const body = (await res.json().catch(() => ({}))) as Record<string, string>;
  const signedPath = body.signedURL ?? body.signedUrl ?? body.url;
  if (!res.ok || !signedPath) throw storageError(res, body);
  return toAbsolute(signedPath);
}
