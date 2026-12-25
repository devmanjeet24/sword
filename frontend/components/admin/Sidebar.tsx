"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ExternalLink, FileText, Home, LayoutDashboard, LogOut, Menu, Package, ScrollText, ShoppingBag, Settings, Star, Tags, Users } from "lucide-react";
import { api } from "@/lib/api";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/settings", label: "Store & contact", icon: Settings },
  { href: "/admin/home", label: "Home page", icon: Home },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/testimonials", label: "Testimonials", icon: Star },
  { href: "/admin/about", label: "About & Story", icon: FileText },
  { href: "/admin/policies", label: "Policy pages", icon: ScrollText },
  { href: "/admin/users", label: "Admin users", icon: Users },
];

export default function Sidebar({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload clears the session state
    window.location.href = "/login";
  }

  return (
    <div className="adm">
      <div className="adm-top">
        <strong>Admin panel</strong>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu"><Menu size={20} aria-hidden="true" /></button>
      </div>
      <aside className={`adm-side ${open ? "open" : ""}`}>
        <div className="adm-brand">Admin panel<small>{email}</small></div>
        <nav className="adm-nav" aria-label="Admin">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                <Icon size={18} aria-hidden="true" /> {label}
              </Link>
            );
          })}
        </nav>
        <div className="adm-side-foot">
          <a href="/" target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden="true" /> View website</a>
          <button type="button" onClick={logout}><LogOut size={18} aria-hidden="true" /> Log out</button>
        </div>
      </aside>
      <main className="adm-main"><div className="adm-wrap">{children}</div></main>
    </div>
  );
}
