"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { MAX_QTY, MIN_QTY, useAddToCart } from "@/lib/cart";
import { useSite } from "@/lib/SiteContext";
import { whatsappLink, type Product } from "@/lib/site";
import styles from "./ProductPurchase.module.css";

// Quantity selector + Add to cart + "Order on WhatsApp".
export default function ProductPurchase({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const { contact } = useSite();
  const hasWhatsApp = Boolean(whatsappLink(contact));
  const { add, added, disabled } = useAddToCart(product);

  // Built on click so it can include the real page URL (only known in the browser).
  const orderOnWhatsApp = () => {
    const text = `Hello! I'd like to order ${qty} x ${product.name}.\n${window.location.href}`;
    window.open(whatsappLink(contact, text), "_blank", "noopener,noreferrer");
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <div className={styles.qty} role="group" aria-label="Quantity">
          <button type="button" onClick={() => setQty((q) => Math.max(MIN_QTY, q - 1))} disabled={qty <= MIN_QTY || disabled} aria-label="Decrease quantity"><Minus size={20} strokeWidth={2} aria-hidden="true" /></button>
          <span aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY || disabled} aria-label="Increase quantity"><Plus size={20} strokeWidth={2} aria-hidden="true" /></button>
        </div>
        {/* Feedback: button text flips to "Added ✓" and the cart toast appears */}
        <button type="button" className={`btn btn-primary ${styles.add}`} onClick={() => add(qty)} disabled={disabled}>
          {disabled ? "Out of stock" : added ? (<><Check size={22} strokeWidth={2} aria-hidden="true" /> Added</>) : (<><ShoppingBag size={22} strokeWidth={2} aria-hidden="true" /> Add to cart</>)}
        </button>
      </div>

      {hasWhatsApp && (
        <button type="button" className={`btn btn-outline ${styles.wa}`} onClick={orderOnWhatsApp}>
          <FaWhatsapp size={22} aria-hidden="true" />
          Order on WhatsApp
        </button>
      )}
    </div>
  );
}
