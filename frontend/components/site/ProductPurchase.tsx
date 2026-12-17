"use client";

import { useState } from "react";
import { MAX_QTY, MIN_QTY, useAddToCart } from "@/lib/cart";
import { whatsappLink } from "@/lib/site";
import type { Product } from "@/lib/products";
import styles from "./ProductPurchase.module.css";

// Quantity selector + Add to cart + "Order on WhatsApp".
export default function ProductPurchase({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const { add, added, disabled } = useAddToCart(product);

  // Built on click so it can include the real page URL (only known in the browser).
  const orderOnWhatsApp = () => {
    const text = `Hello! I'd like to order ${qty} x ${product.name}.\n${window.location.href}`;
    window.open(whatsappLink(text), "_blank", "noopener,noreferrer");
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <div className={styles.qty} role="group" aria-label="Quantity">
          <button type="button" onClick={() => setQty((q) => Math.max(MIN_QTY, q - 1))} disabled={qty <= MIN_QTY || disabled} aria-label="Decrease quantity">−</button>
          <span aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY || disabled} aria-label="Increase quantity">+</button>
        </div>
        {/* Feedback: button text flips to "Added ✓" and the cart toast appears */}
        <button type="button" className={`btn btn-primary ${styles.add}`} onClick={() => add(qty)} disabled={disabled}>
          {disabled ? "Out of stock" : added ? "Added ✓" : "Add to cart"}
        </button>
      </div>

      <button type="button" className={`btn btn-outline ${styles.wa}`} onClick={orderOnWhatsApp}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.3 14.96l-.3-.19-3.1.82.83-3.02-.2-.31A8.1 8.1 0 0 1 12.04 3.8Zm-3.2 4.1c-.17 0-.45.06-.69.32-.24.26-.9.88-.9 2.15s.92 2.5 1.05 2.67c.13.17 1.8 2.86 4.45 3.9 2.2.87 2.65.7 3.13.65.48-.04 1.55-.63 1.77-1.24.22-.6.22-1.13.15-1.24-.06-.1-.24-.17-.5-.3-.26-.13-1.55-.77-1.79-.85-.24-.09-.41-.13-.59.13-.17.26-.68.85-.83 1.03-.15.17-.3.2-.57.07-.26-.13-1.1-.4-2.1-1.3-.78-.69-1.3-1.55-1.45-1.8-.15-.27-.02-.4.11-.53.12-.12.26-.3.4-.45.13-.15.17-.26.26-.44.09-.17.04-.33-.02-.46-.07-.13-.59-1.43-.81-1.96-.21-.5-.43-.44-.59-.45h-.5Z" />
        </svg>
        Order on WhatsApp
      </button>
    </div>
  );
}
