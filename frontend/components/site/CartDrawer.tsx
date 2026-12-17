"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { MAX_QTY, MIN_QTY, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/site";
import ImagePlaceholder from "./ImagePlaceholder";
import styles from "./CartDrawer.module.css";

// Right-side drawer + overlay, plus the "Added to cart" toast.
export default function CartDrawer() {
  const { items, subtotal, totalItems, isOpen, closeCart, updateQty, removeItem, toast } = useCart();
  const closeBtn = useRef<HTMLButtonElement>(null);

  // Esc to close, lock body scroll, and move focus into the drawer while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, closeCart]);

  return (
    <>
      <div className={`${styles.overlay} ${isOpen ? styles.overlayOpen : ""}`} onClick={closeCart} aria-hidden="true" />

      <aside
        className={`${styles.drawer} ${isOpen ? styles.drawerOpen : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        inert={!isOpen}
      >
        <div className={styles.head}>
          <h2 className={styles.title}>Your cart {totalItems > 0 && <span>({totalItems})</span>}</h2>
          <button ref={closeBtn} type="button" className={styles.close} onClick={closeCart} aria-label="Close cart">×</button>
        </div>

        {items.length === 0 ? (
          <div className={styles.empty}>
            <p>Your cart is empty.</p>
            <Link href="/products" className="btn btn-outline" onClick={closeCart}>Continue shopping</Link>
          </div>
        ) : (
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.productId} className={styles.item}>
                <div className={styles.thumb}>
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <ImagePlaceholder ratio="1 / 1" variant="charcoal" />
                  )}
                </div>
                <div className={styles.info}>
                  <Link href={`/product/${item.slug}`} className={styles.name} onClick={closeCart}>{item.name}</Link>
                  <span className={styles.price}>{formatPrice(item.price)}</span>
                  <div className={styles.qty}>
                    <button type="button" onClick={() => updateQty(item.productId, item.qty - 1)} disabled={item.qty <= MIN_QTY} aria-label={`Decrease quantity of ${item.name}`}>−</button>
                    <span aria-live="polite">{item.qty}</span>
                    <button type="button" onClick={() => updateQty(item.productId, item.qty + 1)} disabled={item.qty >= MAX_QTY} aria-label={`Increase quantity of ${item.name}`}>+</button>
                  </div>
                </div>
                <div className={styles.side}>
                  <strong>{formatPrice(item.price * item.qty)}</strong>
                  <button type="button" className={styles.remove} onClick={() => removeItem(item.productId)} aria-label={`Remove ${item.name}`}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {items.length > 0 && (
          <div className={styles.foot}>
            <div className={styles.subtotal}><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
            {/* Placeholder: checkout flow is not decided yet. */}
            <button type="button" className="btn btn-primary" disabled style={{ width: "100%" }}>Checkout</button>
            <p className={styles.note}>Checkout coming soon</p>
          </div>
        )}
      </aside>

      {/* Simple CSS-only toast; key restarts the animation on each add */}
      {toast && (
        <div key={toast.id} className={styles.toast} role="status">{toast.message}</div>
      )}
    </>
  );
}
