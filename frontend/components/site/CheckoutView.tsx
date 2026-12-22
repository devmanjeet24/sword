"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, Smartphone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useSite } from "@/lib/SiteContext";
import { formatPrice, whatsappLink, type Product } from "@/lib/site";
import ImagePlaceholder from "./ImagePlaceholder";
import styles from "./CheckoutView.module.css";

// Order summary + the shop's own payment QR code. There is no payment gateway:
// the customer scans the QR with any UPI app, then sends the screenshot on WhatsApp.
export default function CheckoutView() {
  const { store, contact, payment } = useSite();
  const { items, hydrated, clearCart } = useCart();
  const money = (n: number) => formatPrice(n, store.currency);

  // Prices in the cart were saved when the item was added. Check them against the shop's current data.
  const [live, setLive] = useState<Product[] | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    api<Product[]>("/public/products")
      .then((p) => !cancelled && setLive(p))
      .catch(() => !cancelled && setCheckFailed(true));
    return () => { cancelled = true; };
  }, []);

  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!hydrated) return <p role="status" style={{ minHeight: "40vh" }}>Loading your cart…</p>;
  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <p>Your cart is empty.</p>
        <Link href="/products" className="btn btn-primary">Browse products</Link>
      </div>
    );
  }

  const lines = items.map((item) => {
    const p = live?.find((x) => String(x.id) === item.productId);
    const status: "ok" | "gone" | "out" = live === null ? "ok" : !p ? "gone" : !p.in_stock ? "out" : "ok";
    const price = p ? p.price : item.price;
    return { item, status, price, changed: Boolean(p) && p!.price !== item.price };
  });
  const payable = lines.filter((l) => l.status === "ok");
  const total = payable.reduce((n, l) => n + l.price * l.item.qty, 0);
  const anyChanged = payable.some((l) => l.changed);
  const unavailable = lines.length - payable.length;
  const ready = live !== null || checkFailed;

  const hasQr = Boolean(payment.qr_url);
  const wa = whatsappLink(contact);
  const upiLink = payment.upi_id
    ? `upi://pay?pa=${encodeURIComponent(payment.upi_id)}&pn=${encodeURIComponent(store.name || "Shop")}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Order")}`
    : "";

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(payment.upi_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the ID is still visible to copy by hand */ }
  };

  const sendProof = () => {
    const list = payable.map((l, i) => `${i + 1}. ${l.item.qty} x ${l.item.name} - ${money(l.price * l.item.qty)}`).join("\n");
    const text = `Hello! I have paid ${money(total)} for my order${name.trim() ? ` (${name.trim()})` : ""}:\n${list}\nTotal: ${money(total)}\nI am sending the payment screenshot now.`;
    window.open(whatsappLink(contact, text), "_blank", "noopener,noreferrer");
    setSent(true);
  };

  return (
    <div className={styles.grid}>
      <section className={styles.card} aria-labelledby="order-h">
        <h2 id="order-h">Your order</h2>
        <ul className={styles.list}>
          {lines.map(({ item, status, price, changed }) => (
            <li key={item.productId} className={`${styles.item} ${status !== "ok" ? styles.gone : ""}`}>
              <div className={styles.thumb}>
                {item.image ? <Image src={item.image} alt="" fill sizes="72px" className={styles.thumbImg} /> : <ImagePlaceholder ratio="1 / 1" variant="charcoal" />}
              </div>
              <div className={styles.info}>
                <Link href={`/product/${item.slug}`} className={styles.name}>{item.name}</Link>
                <span className={styles.meta}>{item.qty} × {money(price)}</span>
                {status === "gone" && <span className={styles.warn}>No longer available</span>}
                {status === "out" && <span className={styles.warn}>Out of stock</span>}
                {status === "ok" && changed && <span className={styles.warn}>Price updated</span>}
              </div>
              <span className={styles.line}>{money(price * item.qty)}</span>
            </li>
          ))}
        </ul>
        <div className={styles.total}><span>Total to pay</span><strong>{money(total)}</strong></div>
        {unavailable > 0 && <p className={styles.notice} role="status">{unavailable} item(s) can no longer be ordered and are not in the total. Remove them from the cart or contact us.</p>}
        {anyChanged && <p className={styles.notice} role="status">Some prices changed since you added them. The total above uses today&apos;s prices.</p>}
        {checkFailed && <p className={styles.notice} role="status">We could not double-check the latest prices. Please confirm the total with us on WhatsApp after paying.</p>}
      </section>

      <section className={styles.card} aria-labelledby="pay-h">
        <h2 id="pay-h">Pay with UPI</h2>
        {payable.length === 0 ? (
          <p>There is nothing to pay for right now.</p>
        ) : (
          <>
            {hasQr ? (
              <>
                <ol className={styles.steps}>
                  <li>Open any UPI app (Google Pay, PhonePe, Paytm, BHIM) and scan this QR code.</li>
                  <li>Type the amount shown below and pay.</li>
                  <li>Tap the green button and send us the payment screenshot.</li>
                </ol>
                <div className={styles.qrBox}>
                  <div className={styles.qr}>
                    <Image src={payment.qr_url} alt={`Payment QR code of ${store.name || "the shop"}`} fill sizes="320px" className={styles.qrImg} priority />
                  </div>
                </div>
                <p className={styles.amount}>Amount to pay<strong>{money(total)}</strong></p>
                {payment.upi_id && (
                  <div className={styles.upi}>
                    <span>UPI ID:</span>
                    <code>{payment.upi_id}</code>
                    <button type="button" className={`btn btn-outline ${styles.small}`} onClick={copyUpi}>
                      {copied ? <><Check size={18} aria-hidden="true" /> Copied</> : <><Copy size={18} aria-hidden="true" /> Copy</>}
                    </button>
                  </div>
                )}
                {upiLink && (
                  <div className={styles.center}>
                    <a className={`btn btn-outline ${styles.small}`} href={upiLink}><Smartphone size={18} aria-hidden="true" /> Pay in my UPI app (on phone)</a>
                  </div>
                )}
                {payment.note && <p className={styles.payNote}>{payment.note}</p>}
              </>
            ) : (
              <p className={styles.notice}>Online payment details are not available yet. Please contact us to complete your order.</p>
            )}

            <hr className={styles.sep} />
            <label className={styles.field}>
              Your name (optional)
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
            </label>
            {wa ? (
              <button type="button" className={`btn btn-whatsapp ${styles.full}`} onClick={sendProof} disabled={!ready}>
                <FaWhatsapp size={22} aria-hidden="true" /> {hasQr ? "I have paid: send screenshot on WhatsApp" : "Send my order on WhatsApp"}
              </button>
            ) : (
              <p className={styles.notice}>
                After paying, send the screenshot and your order details to{" "}
                {contact.phone ? <a href={`tel:${contact.phone_tel}`}>{contact.phone}</a> : null}
                {contact.phone && contact.email ? " or " : ""}
                {contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : null}
                {!contact.phone && !contact.email ? "the shop" : ""}.
              </p>
            )}
            {sent && (
              <div className={styles.thanks} role="status">
                <strong>Thank you!</strong>
                <span>Send the payment screenshot in the WhatsApp chat that just opened. We will confirm your order there.</span>
                <button type="button" className="btn btn-outline" onClick={clearCart}>Clear my cart</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
