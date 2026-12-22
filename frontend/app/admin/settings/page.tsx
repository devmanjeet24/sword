"use client";

import { useState } from "react";
import { put } from "@/lib/api";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { Field, Loading, PageHead, useAction, useLoad } from "@/components/admin/ui";
import { fullNumber } from "@/lib/site";

type Store = { store_name: string; tagline: string; description: string; logo_url: string; favicon_url: string; footer_text: string; currency_symbol: string };
type Payment = { payment_qr_url: string; payment_upi_id: string; payment_note: string };
type Contact = { phone_number: string; whatsapp_number: string; whatsapp_message: string; email: string; default_country_code: string };

function StoreForm({ initial }: { initial: Store }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  const set = (k: keyof Store) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="adm-card" onSubmit={(e) => {
      e.preventDefault();
      run(async () => {
        const symbol = f.currency_symbol.trim();
        if (symbol.length < 1 || symbol.length > 3) throw new Error("Currency symbol must be 1 to 3 characters, for example ₹ or $");
        await put("/admin/settings", { ...f, currency_symbol: symbol });
      });
    }}>
      <h2>Store details</h2>
      <p className="adm-sub">Shown in the menu bar, the footer and the browser tab.</p>
      <div className="adm-grid">
        <Field label="Store name"><input className="adm-input" value={f.store_name} onChange={set("store_name")} maxLength={120} /></Field>
        <Field label="Tagline" hint="Short line shown in the browser tab title."><input className="adm-input" value={f.tagline} onChange={set("tagline")} maxLength={200} /></Field>
        <Field label="Currency symbol" hint="1 to 3 characters, shown before every price. Example: ₹ or $ or Rs"><input className="adm-input" value={f.currency_symbol} onChange={set("currency_symbol")} maxLength={3} placeholder="₹" required /></Field>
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
  const cc = f.default_country_code;
  const okLen = (v: string) => { const n = v.replace(/\D/g, "").replace(/^0+/, "").length; return n >= 10 && n <= 15; };
  const waFull = okLen(f.whatsapp_number) ? fullNumber(f.whatsapp_number, cc) : "";
  const telFull = okLen(f.phone_number) ? fullNumber(f.phone_number, cc) : "";
  const tooShort = "Not a full number yet: type 10 digits, or the full number with country code";
  return (
    <form className="adm-card" onSubmit={(e) => {
      e.preventDefault();
      run(async () => {
        for (const [label, v] of [["Phone number", f.phone_number], ["WhatsApp number", f.whatsapp_number]] as const) {
          const n = v.replace(/\D/g, "").replace(/^0+/, "").length;
          if (v.trim() && (n < 10 || n > 15)) throw new Error(`${label}: enter a 10-digit number, or the full number with country code (10 to 15 digits)`);
        }
        if (!/^\+?\s*0*\d{1,3}$/.test(f.default_country_code.trim())) throw new Error("Default country code must be 1 to 3 digits, for example 91");
        const saved = await put<Contact>("/admin/contact", f);
        setF(saved);
      });
    }}>
      <h2>Contact icons</h2>
      <p className="adm-sub">The green WhatsApp and Call buttons on the website use these numbers. Leave a number empty to hide that button.</p>
      <div className="adm-grid">
        <Field label="Default country code" hint="Added automatically when a number has only 10 digits. India = 91."><input className="adm-input" inputMode="numeric" value={f.default_country_code} onChange={set("default_country_code")} maxLength={6} placeholder="91" required /></Field>
        <Field label="Phone number (Call icon)" hint={telFull ? `The Call button will dial +${telFull}` : f.phone_number.trim() ? tooShort : "Type it any way you like: 98765 43210 or +91 98765 43210"}><input className="adm-input" type="tel" inputMode="tel" value={f.phone_number} onChange={set("phone_number")} maxLength={30} placeholder="98765 43210" /></Field>
        <Field label="WhatsApp number" hint={waFull ? `The WhatsApp button will open wa.me/${waFull}` : f.whatsapp_number.trim() ? tooShort : "Type it any way you like: 98765 43210 or +91 98765 43210"}><input className="adm-input" type="tel" inputMode="tel" value={f.whatsapp_number} onChange={set("whatsapp_number")} maxLength={30} placeholder="98765 43210" /></Field>
        <Field label="Contact email"><input className="adm-input" type="email" value={f.email} onChange={set("email")} maxLength={255} /></Field>
      </div>
      <div style={{ marginTop: 16 }}>
        <Field label="WhatsApp pre-filled message (optional)" hint="Customers see this text ready to send when the chat opens."><textarea className="adm-input" value={f.whatsapp_message} onChange={set("whatsapp_message")} maxLength={500} /></Field>
      </div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save contact details"}</button></div>
    </form>
  );
}

function PaymentForm({ initial }: { initial: Payment }) {
  const [f, setF] = useState(initial);
  const { busy, run } = useAction();
  const set = (k: keyof Payment) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="adm-card"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          const upi = f.payment_upi_id.trim();
          if (upi && !/^[A-Za-z0-9._-]{2,64}@[A-Za-z][A-Za-z0-9.-]{1,63}$/.test(upi)) throw new Error("UPI ID looks like name@bank, for example shop@okaxis");
          setF(await put<Payment>("/admin/payment", { ...f, payment_upi_id: upi }));
        }).then(() => undefined);
      }}
    >
      <h2>Payment (QR code)</h2>
      <p className="adm-sub">Customers see this on the Checkout page. They scan your QR code with any UPI app, then send you the screenshot on WhatsApp. There is no payment gateway and no fee.</p>
      <div className="adm-grid">
        <Field label="Your payment QR code" hint="Upload a clear picture of your QR code (for example from Google Pay or PhonePe: My QR code). Keep it square and uncropped."><ImageUpload folder="settings" value={f.payment_qr_url} onChange={(v) => setF({ ...f, payment_qr_url: v })} /></Field>
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <Field label="UPI ID (optional)" hint="Shown under the QR code with a Copy button. Example: shop@okaxis"><input className="adm-input" value={f.payment_upi_id} onChange={set("payment_upi_id")} maxLength={100} placeholder="shop@okaxis" autoCapitalize="none" /></Field>
          <Field label="Note for customers (optional)" hint="For example: Please write your name in the payment remark."><textarea className="adm-input" value={f.payment_note} onChange={set("payment_note")} maxLength={500} /></Field>
        </div>
      </div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save payment details"}</button></div>
    </form>
  );
}

export default function SettingsPage() {
  const store = useLoad<Store>("/admin/settings");
  const contact = useLoad<Contact>("/admin/contact");
  const payment = useLoad<Payment>("/admin/payment");
  return (
    <>
      <PageHead title="Store & contact" sub="Your store identity and the phone / WhatsApp buttons." />
      {store.data && contact.data && payment.data ? (
        <>
          <StoreForm initial={store.data} />
          <ContactForm initial={contact.data} />
          <PaymentForm initial={payment.data} />
        </>
      ) : (
        <Loading error={store.error || contact.error || payment.error} />
      )}
    </>
  );
}
