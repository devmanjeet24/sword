// Tiny fetch helper. All calls go to "/api/..." on the SAME origin (Next.js
// rewrites them to FastAPI), and credentials: "include" sends the auth cookie.

// FastAPI sends validation problems as a list; turn them into one readable sentence.
function messageFrom(body: { detail?: unknown }, status: number): string {
  const d = body.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) {
    return d
      .map((e: { loc?: unknown[]; msg?: string }) => {
        const field = String(e.loc?.[e.loc.length - 1] ?? "").replace(/_/g, " ");
        const msg = (e.msg ?? "Invalid value").replace(/^Value error, /, "");
        return field ? `${field}: ${msg}` : msg;
      })
      .join(". ");
  }
  return `Request failed (${status})`;
}

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(messageFrom(body, res.status));
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const post = <T = unknown>(path: string, data: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(data) });
export const put = <T = unknown>(path: string, data: unknown) => api<T>(path, { method: "PUT", body: JSON.stringify(data) });
export const patch = <T = unknown>(path: string, data: unknown) => api<T>(path, { method: "PATCH", body: JSON.stringify(data) });
export const del = (path: string) => api<void>(path, { method: "DELETE" });

/** Upload one image file. The server checks it, shrinks it and stores it on Cloudinary; returns the URL. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`/api/admin/upload?folder=${encodeURIComponent(folder)}`, { method: "POST", body: form, credentials: "include" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(messageFrom(body, res.status));
  return body.url as string;
}

export type User = {
  id: number;
  email: string;
  role: "user" | "admin" | "superadmin";
  is_active: boolean;
  created_at: string;
};
