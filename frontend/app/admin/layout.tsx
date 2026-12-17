import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Sidebar from "@/components/admin/Sidebar";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

// Server-side role check: ask the backend who the cookie belongs to.
// Redirects to /login if not logged in or not an admin.
async function AdminGate({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get("access_token")?.value;
  if (!token) redirect("/login");

  const res = await fetch(`${BACKEND_URL}/api/auth/me`, {
    headers: { cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) redirect("/login");

  const user = await res.json();
  if (user.role !== "admin" && user.role !== "superadmin") redirect("/login");

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ flex: 1, padding: 24 }}>{children}</main>
    </div>
  );
}

// Suspense is required because the gate reads request-time data (cookies).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p style={{ padding: 24 }}>Loading…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
