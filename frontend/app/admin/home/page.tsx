"use client";

import { useState } from "react";
import { del, post, put } from "@/lib/api";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { Field, Loading, PageHead, Toggle, confirmDelete, useAction, useLoad } from "@/components/admin/ui";

type Banner = { id: number; image_url: string; eyebrow: string; heading: string; subtext: string; button_text: string; button_link: string; is_active: boolean };
type BannerDraft = Omit<Banner, "id">;
type Section = { key: string; eyebrow: string; title: string; subtitle: string; body: string; image_url: string; button_text: string; button_link: string; is_visible: boolean };

const blankBanner: BannerDraft = { image_url: "", eyebrow: "", heading: "", subtext: "", button_text: "", button_link: "", is_active: true };

function BannerForm({ id, initial, onDone }: { id: number | null; initial: BannerDraft; onDone: () => void }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  const set = (k: keyof BannerDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="adm-card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => (id ? put(`/admin/banners/${id}`, f) : post("/admin/banners", f)))) onDone();
      }}
    >
      <h2>{id ? "Edit banner" : "New banner"}</h2>
      <div style={{ marginTop: 12 }}><Field label="Banner image" hint="A wide picture works best (at least 1600 px wide)."><ImageUpload folder="banners" value={f.image_url} onChange={(v) => setF({ ...f, image_url: v })} /></Field></div>
      <div className="adm-grid" style={{ marginTop: 16 }}>
        <Field label="Small text above heading (optional)"><input className="adm-input" value={f.eyebrow} onChange={set("eyebrow")} maxLength={120} /></Field>
        <Field label="Heading"><input className="adm-input" value={f.heading} onChange={set("heading")} maxLength={200} /></Field>
      </div>
      <div style={{ marginTop: 16 }}><Field label="Sub text"><textarea className="adm-input" value={f.subtext} onChange={set("subtext")} maxLength={500} /></Field></div>
      <div className="adm-grid" style={{ marginTop: 16 }}>
        <Field label="Button text"><input className="adm-input" value={f.button_text} onChange={set("button_text")} maxLength={60} /></Field>
        <Field label="Button link" hint="Example: /products or /category/wedding-swords"><input className="adm-input" value={f.button_link} onChange={set("button_link")} maxLength={500} /></Field>
      </div>
      <div style={{ marginTop: 16 }}><Toggle label="Show on website" checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} /></div>
      <div className="adm-actions">
        <button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save banner"}</button>
        <button type="button" className="adm-btn" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

function Banners() {
  const { data, error, reload } = useLoad<Banner[]>("/admin/banners");
  const [editing, setEditing] = useState<{ id: number | null; draft: BannerDraft } | null>(null);
  const { run } = useAction();
  if (!data) return <Loading error={error} />;

  async function move(i: number, d: number) {
    const ids = data!.map((b) => b.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await run(() => put("/admin/banners/reorder", { ids }), "Order saved");
    reload();
  }

  return (
    <section>
      <PageHead title="Home page" sub="Banners at the top, and the title of every section below.">
        {!editing && <button className="adm-btn primary" onClick={() => setEditing({ id: null, draft: blankBanner })}>+ New banner</button>}
      </PageHead>
      <h2 style={{ margin: "0 0 12px" }}>Banners</h2>
      {editing && <BannerForm key={editing.id ?? "new"} id={editing.id} initial={editing.draft} onDone={() => { setEditing(null); reload(); }} />}
      {data.length === 0 ? (
        <div className="adm-empty" style={{ marginBottom: 24 }}>No banners yet. The home page will start with your categories until you add one. With several banners, they rotate automatically.</div>
      ) : (
        <div className="adm-list" style={{ marginBottom: 28 }}>
          {data.map((b, i) => (
            <div className="adm-item" key={b.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              {b.image_url ? <img className="adm-thumb" src={b.image_url} alt="" style={{ width: 96 }} /> : <span className="adm-thumb" style={{ width: 96 }} aria-hidden="true" />}
              <div className="grow"><strong>{b.heading || "(no heading)"}</strong><span>{b.button_text ? `Button: ${b.button_text} → ${b.button_link}` : "No button"}</span></div>
              {!b.is_active && <span className="adm-badge off">Hidden</span>}
              <div className="adm-row">
                <button className="adm-btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                <button className="adm-btn sm" onClick={() => move(i, 1)} disabled={i === data.length - 1} aria-label="Move down">↓</button>
                <button className="adm-btn sm" onClick={() => { const { id, ...rest } = b; setEditing({ id, draft: rest }); }}>Edit</button>
                <button className="adm-btn sm danger" onClick={async () => { if (confirmDelete("this banner") && (await run(() => del(`/admin/banners/${b.id}`), "Deleted"))) reload(); }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

const SECTION_INFO: Record<string, { name: string; help: string; extras: ("body" | "image" | "button")[] }> = {
  categories: { name: "Categories section", help: "Shows your categories as picture cards.", extras: [] },
  featured: { name: "Featured products section", help: "Shows products you marked “Featured”.", extras: ["button"] },
  craft: { name: "Story / craft section", help: "A picture next to a short story.", extras: ["body", "image", "button"] },
  testimonials: { name: "Testimonials section", help: "Shows the visible testimonials.", extras: [] },
};

function SectionForm({ initial }: { initial: Section }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  const info = SECTION_INFO[f.key];
  const set = (k: keyof Section) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const { key, ...body } = f;
  return (
    <form className="adm-card" onSubmit={(e) => { e.preventDefault(); run(() => put(`/admin/home-sections/${key}`, body)); }}>
      <h2>{info.name}</h2>
      <p className="adm-sub">{info.help} The section is hidden automatically if it has nothing to show.</p>
      <div className="adm-grid">
        {info.extras.includes("body") && <Field label="Small text above title"><input className="adm-input" value={f.eyebrow} onChange={set("eyebrow")} maxLength={120} /></Field>}
        <Field label="Title"><input className="adm-input" value={f.title} onChange={set("title")} maxLength={200} /></Field>
        <Field label={info.extras.includes("body") ? "Sub title" : "Sub title (optional)"}><input className="adm-input" value={f.subtitle} onChange={set("subtitle")} maxLength={500} /></Field>
      </div>
      {info.extras.includes("body") && <div style={{ marginTop: 16 }}><Field label="Story text"><textarea className="adm-input" style={{ minHeight: 160 }} value={f.body} onChange={set("body")} maxLength={5000} /></Field></div>}
      {info.extras.includes("image") && <div style={{ marginTop: 16 }}><Field label="Picture"><ImageUpload folder="home" value={f.image_url} onChange={(v) => setF({ ...f, image_url: v })} /></Field></div>}
      {info.extras.includes("button") && (
        <div className="adm-grid" style={{ marginTop: 16 }}>
          <Field label="Button text"><input className="adm-input" value={f.button_text} onChange={set("button_text")} maxLength={60} /></Field>
          {f.key === "craft" && <Field label="Button link" hint="Example: /our-story"><input className="adm-input" value={f.button_link} onChange={set("button_link")} maxLength={500} /></Field>}
        </div>
      )}
      <div style={{ marginTop: 16 }}><Toggle label="Show this section" checked={f.is_visible} onChange={(v) => setF({ ...f, is_visible: v })} /></div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save section"}</button></div>
    </form>
  );
}

function Sections() {
  const { data, error } = useLoad<Section[]>("/admin/home-sections");
  if (!data) return <Loading error={error} />;
  const order = Object.keys(SECTION_INFO);
  return (
    <section>
      <h2 style={{ margin: "0 0 12px" }}>Sections</h2>
      {[...data].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)).filter((s) => SECTION_INFO[s.key]).map((s) => <SectionForm key={s.key} initial={s} />)}
    </section>
  );
}

export default function HomeAdmin() {
  return (
    <>
      <Banners />
      <Sections />
    </>
  );
}
