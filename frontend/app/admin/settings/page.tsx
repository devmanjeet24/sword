"use client";

import { useState } from "react";
import { put } from "@/lib/api";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { Field, Loading, PageHead, useAction, useLoad } from "@/components/admin/ui";

type Store = { store_name: string; tagline: string; description: string; logo_url: string; favicon_url: string; footer_text: string; currency_symbol: string };
type Contact = { phone_number: string; whatsapp_number: string; whatsapp_message: string; email: string };

function StoreForm({ initial }: { initial: Store }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  const set = (k: keyof Store) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="adm-card" onSubmit={(e) => { e.preventDefault(); run(() => put("/admin/settings", f)); }}>
      <h2>Store details</h2>
      <p className="adm-sub">Shown in the menu bar, the footer and the browser tab.</p>
      <div className="adm-grid">
        <Field label="Store name"><input className="adm-input" value={f.store_name} onChange={set("store_name")} maxLength={120} /></Field>
        <Field label="Tagline" hint="Short line shown in the browser tab title."><input className="adm-input" value={f.tagline} onChange={set("tagline")} maxLength={200} /></Field>
        <Field label="Currency symbol"><input className="adm-input" value={f.currency_symbol} onChange={set("currency_symbol")} maxLength={8} /></Field>
      </div>
      <div className="adm-grid" style={{ marginTop: 16 }}>
        <Field label="Short description" hint="Used by Google and in the footer if no footer text is set."><textarea className="adm-input" value={f.description} onChange={set("description")} maxLength={500} /></Field>
        <Field label="Footer text"><textarea className="adm-input" value={f.footer_text} onChange={set("footer_text")} maxLength={500} /></Field>
      </div>
      <div className="adm-grid" style={{ marginTop: 16 }}>
        <Field label="Logo" hint="If empty, the store name is shown as text."><ImageUpload folder="settings" value={f.logo_url} onChange={(v) => setF({ ...f, logo_url: v })} /></Field>
        <Field label="Favicon" hint="The small icon in the browser tab. Square image."><ImageUpload folder="settings" value={f.favicon_url} onChange={(v) => setF({ ...f, favicon_url: v })} /></Field>
      </div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save store details"}</button></div>
    </form>
  );
}

function ContactForm({ initial }: { initial: Contact }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  const set = (k: keyof Contact) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="adm-card" onSubmit={(e) => { e.preventDefault(); run(() => put("/admin/contact", f)); }}>
      <h2>Contact icons</h2>
      <p className="adm-sub">The green WhatsApp and Call buttons on the website use these numbers. Leave a number empty to hide that button.</p>
      <div className="adm-grid">
        <Field label="Phone number (Call icon)" hint="Example: +91 98765 43210"><input className="adm-input" type="tel" value={f.phone_number} onChange={set("phone_number")} maxLength={30} /></Field>
        <Field label="WhatsApp number" hint="With country code, e.g. 919876543210 (no + needed)"><input className="adm-input" type="tel" value={f.whatsapp_number} onChange={set("whatsapp_number")} maxLength={30} /></Field>
        <Field label="Contact email"><input className="adm-input" type="email" value={f.email} onChange={set("email")} maxLength={255} /></Field>
      </div>
      <div style={{ marginTop: 16 }}>
        <Field label="WhatsApp pre-filled message (optional)" hint="Customers see this text ready to send when the chat opens."><textarea className="adm-input" value={f.whatsapp_message} onChange={set("whatsapp_message")} maxLength={500} /></Field>
      </div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save contact details"}</button></div>
    </form>
  );
}

export default function SettingsPage() {
  const store = useLoad<Store>("/admin/settings");
  const contact = useLoad<Contact>("/admin/contact");
  return (
    <>
      <PageHead title="Store & contact" sub="Your store identity and the phone / WhatsApp buttons." />
      {store.data && contact.data ? (
        <>
          <StoreForm initial={store.data} />
          <ContactForm initial={contact.data} />
        </>
      ) : (
        <Loading error={store.error || contact.error} />
      )}
    </>
  );
}
