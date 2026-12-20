"use client";

import { useState } from "react";
import { put } from "@/lib/api";
import RichText from "@/components/admin/RichText";
import { Field, Loading, PageHead, useAction, useLoad } from "@/components/admin/ui";

type Policy = { slug: string; title: string; content_html: string };
const TABS = [
  { slug: "terms", label: "Terms & Conditions" },
  { slug: "refund-policy", label: "Refund Policy" },
  { slug: "shipping-policy", label: "Shipping Policy" },
  { slug: "privacy-policy", label: "Privacy Policy" },
];

function Editor({ initial }: { initial: Policy }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  return (
    <form className="adm-card" onSubmit={(e) => { e.preventDefault(); run(() => put(`/admin/policies/${f.slug}`, { title: f.title, content_html: f.content_html })); }}>
      <Field label="Page title"><input className="adm-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={200} /></Field>
      <div style={{ marginTop: 16 }}><Field label="Content"><RichText value={f.content_html} onChange={(v) => setF({ ...f, content_html: v })} /></Field></div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save policy"}</button></div>
    </form>
  );
}

function Tab({ slug }: { slug: string }) {
  const { data, error } = useLoad<Policy>(`/admin/policies/${slug}`);
  return data ? <Editor initial={data} /> : <Loading error={error} />;
}

export default function PoliciesAdmin() {
  const [tab, setTab] = useState(TABS[0].slug);
  return (
    <>
      <PageHead title="Policy pages" sub="Whatever you save here appears on the matching page of the website. Empty policies are not linked in the footer." />
      <div className="adm-tabs">
        {TABS.map((t) => <button key={t.slug} aria-pressed={tab === t.slug} onClick={() => setTab(t.slug)}>{t.label}</button>)}
      </div>
      <Tab key={tab} slug={tab} />
    </>
  );
}
