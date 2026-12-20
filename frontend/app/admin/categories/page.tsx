"use client";

import { useState } from "react";
import { del, post, put } from "@/lib/api";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { Field, Loading, PageHead, Toggle, confirmDelete, useAction, useLoad } from "@/components/admin/ui";

type Cat = { id: number; name: string; slug: string; description: string; image_url: string; is_active: boolean; product_count: number };
type Draft = { name: string; description: string; image_url: string; is_active: boolean };
const blank: Draft = { name: "", description: "", image_url: "", is_active: true };

function CategoryForm({ id, initial, onDone }: { id: number | null; initial: Draft; onDone: () => void }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  return (
    <form
      className="adm-card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => (id ? put(`/admin/categories/${id}`, f) : post("/admin/categories", f)))) onDone();
      }}
    >
      <h2>{id ? "Edit category" : "New category"}</h2>
      <div className="adm-grid" style={{ marginTop: 12 }}>
        <Field label="Name"><input className="adm-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required maxLength={120} /></Field>
        <Field label="Short description (optional)"><input className="adm-input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={500} /></Field>
      </div>
      <div style={{ marginTop: 16 }}><Field label="Image (shown on the home page)"><ImageUpload folder="categories" value={f.image_url} onChange={(v) => setF({ ...f, image_url: v })} /></Field></div>
      <div style={{ marginTop: 16 }}><Toggle label="Show on website" checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} /></div>
      <div className="adm-actions">
        <button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save category"}</button>
        <button type="button" className="adm-btn" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

export default function CategoriesPage() {
  const { data, error, reload } = useLoad<Cat[]>("/admin/categories");
  const [editing, setEditing] = useState<{ id: number | null; draft: Draft } | null>(null);
  const { run } = useAction();

  if (!data) return <Loading error={error} />;

  async function move(i: number, d: number) {
    const ids = data!.map((c) => c.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await run(() => put("/admin/categories/reorder", { ids }), "Order saved");
    reload();
  }

  return (
    <>
      <PageHead title="Categories" sub="Categories appear in the menu, on the home page and in product filters.">
        {!editing && <button className="adm-btn primary" onClick={() => setEditing({ id: null, draft: blank })}>+ New category</button>}
      </PageHead>

      {editing && (
        <CategoryForm key={editing.id ?? "new"} id={editing.id} initial={editing.draft} onDone={() => { setEditing(null); reload(); }} />
      )}

      {data.length === 0 ? (
        <div className="adm-empty">No categories yet. Click “New category” to add your first one.</div>
      ) : (
        <div className="adm-list">
          {data.map((c, i) => (
            <div className="adm-item" key={c.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              {c.image_url ? <img className="adm-thumb" src={c.image_url} alt="" /> : <span className="adm-thumb" aria-hidden="true" />}
              <div className="grow">
                <strong>{c.name}</strong>
                <span>{c.product_count} {c.product_count === 1 ? "product" : "products"} · /category/{c.slug}</span>
              </div>
              {!c.is_active && <span className="adm-badge off">Hidden</span>}
              <div className="adm-row">
                <button className="adm-btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${c.name} up`}>↑</button>
                <button className="adm-btn sm" onClick={() => move(i, 1)} disabled={i === data.length - 1} aria-label={`Move ${c.name} down`}>↓</button>
                <button className="adm-btn sm" onClick={() => setEditing({ id: c.id, draft: { name: c.name, description: c.description, image_url: c.image_url, is_active: c.is_active } })}>Edit</button>
                <button className="adm-btn sm danger" onClick={async () => { if (confirmDelete(`category “${c.name}”`) && (await run(() => del(`/admin/categories/${c.id}`), "Deleted"))) reload(); }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
