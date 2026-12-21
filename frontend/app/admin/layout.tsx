import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Sidebar from "@/components/admin/Sidebar";
import { ToastProvider } from "@/components/admin/ui";
import "./admin.css";

export const metadata: Metadata = { title: { default: "Dashboard | Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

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
    <ToastProvider>
      <Sidebar email={user.email}>{children}</Sidebar>
    </ToastProvider>
  );
}

// Suspense is required because the gate reads request-time data (cookies).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="adm adm-boot" role="status"><i aria-hidden="true" />Loading admin panel…</div>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
