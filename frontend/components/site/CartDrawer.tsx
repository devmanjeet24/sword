"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { MAX_QTY, MIN_QTY, useCart } from "@/lib/cart";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { useSite } from "@/lib/SiteContext";
import { formatPrice } from "@/lib/site";
import ImagePlaceholder from "./ImagePlaceholder";
import styles from "./CartDrawer.module.css";

// Right-side drawer + overlay, plus the "Added to cart" toast.
export default function CartDrawer() {
  const { store } = useSite();
  const money = (n: number) => formatPrice(n, store.currency);
  const { items, subtotal, totalItems, isOpen, closeCart, updateQty, removeItem, toast } = useCart();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  // Esc closes, Tab stays inside, page scroll locked, focus restored on close.
  useFocusTrap(isOpen, drawerRef, closeCart, closeBtn);

  return (
    <>
      <div className={`${styles.overlay} ${isOpen ? styles.overlayOpen : ""}`} onClick={closeCart} aria-hidden="true" />

      <aside
        ref={drawerRef}
        className={`${styles.drawer} ${isOpen ? styles.drawerOpen : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        inert={!isOpen}
      >
        <div className={styles.head}>
          <h2 className={styles.title}>Your cart {totalItems > 0 && <span>({totalItems})</span>}</h2>
          <button ref={closeBtn} type="button" className={styles.close} onClick={closeCart} aria-label="Close cart">
            <X size={26} strokeWidth={2} aria-hidden="true" />
          </button>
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
                    <Image src={item.image} alt={item.name} fill sizes="88px" className={styles.thumbImg} />
                  ) : (
                    <ImagePlaceholder ratio="1 / 1" variant="charcoal" />
                  )}
                </div>
                <div className={styles.info}>
                  <Link href={`/product/${item.slug}`} className={styles.name} onClick={closeCart}>{item.name}</Link>
                  <span className={styles.price}>{money(item.price)}</span>
                  <div className={styles.qty}>
                    <button type="button" onClick={() => updateQty(item.productId, item.qty - 1)} disabled={item.qty <= MIN_QTY} aria-label={`Decrease quantity of ${item.name}`}>
                      <Minus size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <span aria-live="polite">{item.qty}</span>
                    <button type="button" onClick={() => updateQty(item.productId, item.qty + 1)} disabled={item.qty >= MAX_QTY} aria-label={`Increase quantity of ${item.name}`}>
                      <Plus size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className={styles.side}>
                  <strong>{money(item.price * item.qty)}</strong>
                  <button type="button" className={styles.remove} onClick={() => removeItem(item.productId)} aria-label={`Remove ${item.name}`}>
                    <Trash2 size={20} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {items.length > 0 && (
          <div className={styles.foot}>
            <div className={styles.subtotal}><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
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
