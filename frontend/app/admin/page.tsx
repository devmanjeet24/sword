"use client";

import Link from "next/link";
import { Loading, PageHead, useLoad } from "@/components/admin/ui";

type Summary = { products: number; categories: number; banners: number; testimonials: number; new_orders: number; store_name_set: boolean; logo_set: boolean; payment_set: boolean; contact_set: boolean; images_ready: boolean };

export default function AdminDashboard() {
  const { data, error } = useLoad<Summary>("/admin/summary");
  if (!data) return <Loading error={error} />;

  const steps = [
    { done: data.images_ready, text: "Image storage (Cloudinary) is connected", href: "/admin/settings" },
    { done: data.store_name_set, text: "Add your store name", href: "/admin/settings" },
    { done: data.logo_set, text: "Add your logo", href: "/admin/settings" },
    { done: data.contact_set, text: "Add your phone / WhatsApp number", href: "/admin/settings" },
    { done: data.payment_set, text: "Add your payment QR code", href: "/admin/settings" },
    { done: data.banners > 0, text: "Add a home page banner", href: "/admin/home" },
    { done: data.categories > 0, text: "Create your categories", href: "/admin/categories" },
    { done: data.products > 0, text: "Add your products", href: "/admin/products" },
    { done: data.testimonials > 0, text: "Add customer testimonials", href: "/admin/testimonials" },
  ];

  return (
    <>
      <PageHead title="Dashboard" sub="Everything on the website is controlled from here." />
      <div className="adm-stats">
        <Link className="adm-stat" href="/admin/orders"><b>{data.new_orders}</b><span>New orders</span></Link>
        <Link className="adm-stat" href="/admin/products"><b>{data.products}</b><span>Products</span></Link>
        <Link className="adm-stat" href="/admin/categories"><b>{data.categories}</b><span>Categories</span></Link>
        <Link className="adm-stat" href="/admin/home"><b>{data.banners}</b><span>Banners</span></Link>
        <Link className="adm-stat" href="/admin/testimonials"><b>{data.testimonials}</b><span>Testimonials</span></Link>
      </div>
      <div className="adm-card">
        <h2>Setup checklist</h2>
        <p className="adm-sub">Work through these to get the website ready.</p>
        <ul className="adm-check">
          {steps.map((s) => (
            <li key={s.text} className={s.done ? "done" : ""}>
              <span className="dot" aria-hidden="true">{s.done ? "✓" : ""}</span>
              <Link href={s.href}>{s.text}</Link>
              <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
