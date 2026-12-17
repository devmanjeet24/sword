// Tiny fetch helper. All calls go to "/api/..." on the SAME origin (Next.js
// rewrites them to FastAPI), and credentials: "include" sends the auth cookie.
export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export type User = {
  id: number;
  email: string;
  role: "user" | "admin" | "superadmin";
  is_active: boolean;
  created_at: string;
};
