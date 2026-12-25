import { request, type APIRequestContext } from "@playwright/test";
import { ADMIN } from "./data";

export const BASE_URL = "http://127.0.0.1:3011";

/** An API client that is logged in as the admin (talks to the backend through the same /api proxy the browser uses). */
export async function adminApi(creds = ADMIN): Promise<APIRequestContext> {
  const ctx = await request.newContext({ baseURL: BASE_URL });
  const r = await ctx.post("/api/auth/login", { data: creds });
  if (!r.ok()) throw new Error(`admin login failed: ${r.status()} ${await r.text()}`);
  return ctx;
}

/** A client with no login at all (what an ordinary visitor or attacker has). */
export const anonApi = () => request.newContext({ baseURL: BASE_URL });

export async function json<T = any>(r: import("@playwright/test").APIResponse): Promise<T> {
  return (await r.json()) as T;
}
