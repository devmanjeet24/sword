"use client";

import { useState } from "react";
import { put } from "@/lib/api";
import { ImageUpload } from "@/components/admin/ImageUpload";
import RichText from "@/components/admin/RichText";
import { Field, Loading, PageHead, useAction, useLoad } from "@/components/admin/ui";

type About = { slug: string; title: string; intro: string; body_html: string; image_url: string };

function Editor({ initial }: { initial: About }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  const { slug, ...body } = f;
  return (
    <form className="adm-card" onSubmit={(e) => { e.preventDefault(); run(() => put(`/admin/about/${slug}`, body)); }}>
      <div className="adm-grid">
        <Field label="Page title"><input className="adm-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={200} /></Field>
        <Field label="Short intro line"><input className="adm-input" value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} maxLength={500} /></Field>
      </div>
      <div style={{ marginTop: 16 }}><Field label="Main image (optional)"><ImageUpload folder="about" value={f.image_url} onChange={(v) => setF({ ...f, image_url: v })} /></Field></div>
      <div style={{ marginTop: 16 }}><Field label="Text"><RichText value={f.body_html} onChange={(v) => setF({ ...f, body_html: v })} /></Field></div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save page"}</button></div>
    </form>
  );
}

function Tab({ slug }: { slug: string }) {
  const { data, error } = useLoad<About>(`/admin/about/${slug}`);
  return data ? <Editor key={slug} initial={data} /> : <Loading error={error} />;
}

export default function AboutAdmin() {
  const [tab, setTab] = useState("about");
  return (
    <>
      <PageHead title="About & Story" sub="The text and picture for the About Us and Our Story pages. Empty pages are not linked in the footer." />
      <div className="adm-tabs">
        <button aria-pressed={tab === "about"} onClick={() => setTab("about")}>About Us</button>
        <button aria-pressed={tab === "our-story"} onClick={() => setTab("our-story")}>Our Story</button>
      </div>
      <Tab key={tab} slug={tab} />
    </>
  );
}
