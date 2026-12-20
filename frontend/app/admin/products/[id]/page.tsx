"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { post, put } from "@/lib/api";
import { ImageListUpload } from "@/components/admin/ImageUpload";
import { Field, Loading, PageHead, Toggle, useAction, useLoad } from "@/components/admin/ui";

type Cat = { id: number; name: string };
type Draft = {
  name: string; category_id: number | null; description: string; features: string[]; price: string; discount_price: string;
  in_stock: boolean; is_featured: boolean; is_active: boolean; images: string[];
};
type Loaded = Omit<Draft, "price" | "discount_price"> & { id: number; price: number; discount_price: number | null };

const blank: Draft = { name: "", category_id: null, description: "", features: [], price: "", discount_price: "", in_stock: true, is_featured: false, is_active: true, images: [] };

function ProductForm({ id, initial, cats }: { id: number | null; initial: Draft; cats: Cat[] }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [featuresText, setFeaturesText] = useState(initial.features.join("\n"));
  const { busy, run } = useAction();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      name: f.name, category_id: f.category_id, description: f.description,
      features: featuresText.split("\n").map((l) => l.trim()).filter(Boolean),
      price: Number(f.price), discount_price: f.discount_price.trim() === "" ? null : Number(f.discount_price),
      in_stock: f.in_stock, is_featured: f.is_featured, is_active: f.is_active, images: f.images,
    };
    if (await run(() => (id ? put(`/admin/products/${id}`, body) : post("/admin/products", body)))) router.push("/admin/products");
  }

  return (
    <form onSubmit={submit}>
      <div className="adm-card">
        <h2>Basic details</h2>
        <div className="adm-grid" style={{ marginTop: 12 }}>
          <Field label="Product name"><input className="adm-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required maxLength={200} /></Field>
          <Field label="Category" hint={cats.length === 0 ? "Create a category first (Categories menu)." : undefined}>
            <select className="adm-input" value={f.category_id ?? ""} onChange={(e) => setF({ ...f, category_id: e.target.value ? Number(e.target.value) : null })}>
              <option value="">— No category —</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="adm-grid" style={{ marginTop: 16 }}>
          <Field label="Price" hint="The regular price."><input className="adm-input" type="number" min="0.01" step="0.01" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} required /></Field>
          <Field label="Discounted price (optional)" hint="If set, customers pay this and see the regular price struck out."><input className="adm-input" type="number" min="0.01" step="0.01" value={f.discount_price} onChange={(e) => setF({ ...f, discount_price: e.target.value })} /></Field>
        </div>
        <div style={{ marginTop: 16 }}><Field label="Description"><textarea className="adm-input" style={{ minHeight: 140 }} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={10000} /></Field></div>
        <div style={{ marginTop: 16 }}><Field label="Highlights (optional)" hint="One short point per line, shown as a bullet list."><textarea className="adm-input" value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} /></Field></div>
      </div>

      <div className="adm-card">
        <h2>Images</h2>
        <p className="adm-sub">The first image is the main one. Pictures are shrunk automatically to keep the site fast.</p>
        <ImageListUpload folder="products" value={f.images} onChange={(images) => setF({ ...f, images })} />
      </div>

      <div className="adm-card">
        <h2>Availability</h2>
        <div className="adm-row" style={{ gap: 28, marginTop: 12 }}>
          <Toggle label="In stock" checked={f.in_stock} onChange={(v) => setF({ ...f, in_stock: v })} />
          <Toggle label="Featured on home page" checked={f.is_featured} onChange={(v) => setF({ ...f, is_featured: v })} />
          <Toggle label="Show on website" checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} />
        </div>
      </div>

      <div className="adm-actions">
        <button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
        <Link href="/admin/products" className="adm-btn">Cancel</Link>
      </div>
    </form>
  );
}

export default function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const cats = useLoad<Cat[]>("/admin/categories");
  const product = useLoad<Loaded>(isNew ? "/admin/summary" : `/admin/products/${id}`);

  if (!cats.data || !product.data) return <Loading error={cats.error || product.error} />;
  const initial: Draft = isNew
    ? blank
    : { ...product.data, price: String(product.data.price), discount_price: product.data.discount_price == null ? "" : String(product.data.discount_price) };

  return (
    <>
      <PageHead title={isNew ? "New product" : "Edit product"} />
      <ProductForm id={isNew ? null : Number(id)} initial={initial} cats={cats.data} />
    </>
  );
}
