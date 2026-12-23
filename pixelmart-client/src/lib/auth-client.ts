"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient, inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "./auth";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  plugins: [jwtClient(), inferAdditionalFields<typeof auth>()],
});

export const { useSession, signIn, signUp, signOut } = authClient;

/** Short-lived JWT for calling the Express API. */
export async function getApiToken(): Promise<string | null> {
  const { data } = await authClient.token();
  return data?.token ?? null;
}
