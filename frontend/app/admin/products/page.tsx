"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, del } from "@/lib/api";
import { Loading, PageHead, confirmDelete, useAction } from "@/components/admin/ui";

type P = { id: number; name: string; slug: string; category_name: string | null; price: number; discount_price: number | null; in_stock: boolean; is_featured: boolean; is_active: boolean; images: string[] };

export default function ProductsAdmin() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<P[] | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const { run } = useAction();

  useEffect(() => {
    const t = setTimeout(() => {
      api<P[]>(`/admin/products?q=${encodeURIComponent(q)}`).then((d) => { setList(d); setError(""); }).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q, tick]);

  return (
    <>
      <PageHead title="Products" sub="Every product on the website is added here.">
        <Link href="/admin/products/new" className="adm-btn primary">+ New product</Link>
      </PageHead>
      <div style={{ marginBottom: 16 }}>
        <input className="adm-input" type="search" placeholder="Search products…" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 360 }} />
      </div>
      {!list ? <Loading error={error} /> : list.length === 0 ? (
        <div className="adm-empty">{q ? "No product matches your search." : "No products yet. Click “New product” to add your first one."}</div>
      ) : (
        <div className="adm-list">
          {list.map((p) => (
            <div className="adm-item" key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              {p.images[0] ? <img className="adm-thumb" src={p.images[0]} alt="" /> : <span className="adm-thumb" aria-hidden="true" />}
              <div className="grow">
                <strong>{p.name}</strong>
                <span>
                  {p.category_name ?? "No category"} · {p.discount_price ? <><s>{p.price}</s> {p.discount_price}</> : p.price}
                </span>
              </div>
              <div className="adm-row">
                {p.is_featured && <span className="adm-badge ok">Featured</span>}
                {!p.in_stock && <span className="adm-badge off">Out of stock</span>}
                {!p.is_active && <span className="adm-badge off">Hidden</span>}
              </div>
              <div className="adm-row">
                <Link href={`/admin/products/${p.id}`} className="adm-btn sm">Edit</Link>
                <button className="adm-btn sm danger" onClick={async () => { if (confirmDelete(`“${p.name}”`) && (await run(() => del(`/admin/products/${p.id}`), "Deleted"))) setTick((n) => n + 1); }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
