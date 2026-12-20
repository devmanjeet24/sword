"use client";

import { useState } from "react";
import { del, post, put } from "@/lib/api";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { Field, Loading, PageHead, Toggle, confirmDelete, useAction, useLoad } from "@/components/admin/ui";

type T = { id: number; name: string; place: string; photo_url: string; rating: number; review: string; is_visible: boolean };
type Draft = Omit<T, "id">;
const blank: Draft = { name: "", place: "", photo_url: "", rating: 5, review: "", is_visible: true };

function TForm({ id, initial, onDone }: { id: number | null; initial: Draft; onDone: () => void }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  return (
    <form
      className="adm-card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => (id ? put(`/admin/testimonials/${id}`, f) : post("/admin/testimonials", f)))) onDone();
      }}
    >
      <h2>{id ? "Edit testimonial" : "New testimonial"}</h2>
      <div className="adm-grid" style={{ marginTop: 12 }}>
        <Field label="Customer name"><input className="adm-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required maxLength={120} /></Field>
        <Field label="City (optional)"><input className="adm-input" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} maxLength={120} /></Field>
        <Field label="Rating">
          <select className="adm-input" value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? "star" : "stars"}</option>)}
          </select>
        </Field>
      </div>
      <div style={{ marginTop: 16 }}><Field label="Review"><textarea className="adm-input" value={f.review} onChange={(e) => setF({ ...f, review: e.target.value })} required maxLength={2000} /></Field></div>
      <div style={{ marginTop: 16 }}><Field label="Customer photo (optional)"><ImageUpload folder="testimonials" value={f.photo_url} onChange={(v) => setF({ ...f, photo_url: v })} /></Field></div>
      <div style={{ marginTop: 16 }}><Toggle label="Show on website" checked={f.is_visible} onChange={(v) => setF({ ...f, is_visible: v })} /></div>
      <div className="adm-actions">
        <button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save testimonial"}</button>
        <button type="button" className="adm-btn" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

export default function TestimonialsPage() {
  const { data, error, reload } = useLoad<T[]>("/admin/testimonials");
  const [editing, setEditing] = useState<{ id: number | null; draft: Draft } | null>(null);
  const { run } = useAction();
  if (!data) return <Loading error={error} />;

  async function move(i: number, d: number) {
    const ids = data!.map((t) => t.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await run(() => put("/admin/testimonials/reorder", { ids }), "Order saved");
    reload();
  }

  return (
    <>
      <PageHead title="Testimonials" sub="Customer reviews shown on the home page. Use the switch to show or hide each one.">
        {!editing && <button className="adm-btn primary" onClick={() => setEditing({ id: null, draft: blank })}>+ New testimonial</button>}
      </PageHead>
      {editing && <TForm key={editing.id ?? "new"} id={editing.id} initial={editing.draft} onDone={() => { setEditing(null); reload(); }} />}
      {data.length === 0 ? (
        <div className="adm-empty">No testimonials yet.</div>
      ) : (
        <div className="adm-list">
          {data.map((t, i) => (
            <div className="adm-item" key={t.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              {t.photo_url ? <img className="adm-thumb" src={t.photo_url} alt="" style={{ borderRadius: "50%" }} /> : <span className="adm-thumb" style={{ borderRadius: "50%" }} aria-hidden="true" />}
              <div className="grow">
                <strong>{t.name}{t.place ? `, ${t.place}` : ""} · {"★".repeat(t.rating)}</strong>
                <span>{t.review.slice(0, 90)}{t.review.length > 90 ? "…" : ""}</span>
              </div>
              <Toggle label="Visible" checked={t.is_visible} onChange={async (v) => { const { id, ...rest } = t; void id; if (await run(() => put(`/admin/testimonials/${t.id}`, { ...rest, is_visible: v }), "")) reload(); }} />
              <div className="adm-row">
                <button className="adm-btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                <button className="adm-btn sm" onClick={() => move(i, 1)} disabled={i === data.length - 1} aria-label="Move down">↓</button>
                <button className="adm-btn sm" onClick={() => { const { id, ...rest } = t; setEditing({ id, draft: rest }); }}>Edit</button>
                <button className="adm-btn sm danger" onClick={async () => { if (confirmDelete(`the review by ${t.name}`) && (await run(() => del(`/admin/testimonials/${t.id}`), "Deleted"))) reload(); }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
