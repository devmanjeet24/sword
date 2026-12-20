"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ShoppingBag } from "lucide-react";
import { useAddToCart } from "@/lib/cart";
import { useSite } from "@/lib/SiteContext";
import { discountPercent, formatPrice, type Product } from "@/lib/site";
import ImagePlaceholder from "./ImagePlaceholder";
import styles from "./ProductCard.module.css";

const variants = ["maroon", "charcoal", "gold"] as const;

// Whole card is clickable via a "stretched link" on the name (the button sits above it),
// so we never nest a <button> inside an <a>.
export default function ProductCard({ product }: { product: Product }) {
  const { add, added, disabled } = useAddToCart(product);
  const { store } = useSite();
  const save = discountPercent(product);
  const variant = variants[product.id % variants.length];

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {product.images[0] ? (
          <div className={styles.imgBox}>
            <Image src={product.images[0]} alt={product.name} fill sizes="(min-width: 1000px) 25vw, (min-width: 640px) 33vw, 50vw" className={styles.img} />
          </div>
        ) : (
          <ImagePlaceholder ratio="1 / 1" variant={variant} label={product.name} />
        )}
        {save > 0 && <span className={styles.badge}>Save {save}%</span>}
      </div>

      <div className={styles.body}>
        <h3 className={styles.name}>
          <Link href={`/product/${product.slug}`} className={styles.link}>{product.name}</Link>
        </h3>
        <p className={styles.price}>
          <strong>{formatPrice(product.price, store.currency)}</strong>
          {product.original_price && <s>{formatPrice(product.original_price, store.currency)}</s>}
        </p>
        <button type="button" className={`btn btn-primary ${styles.add}`} onClick={() => add()} disabled={disabled}>
          {disabled ? "Out of stock" : added ? (<><Check size={20} strokeWidth={2} aria-hidden="true" /> Added</>) : (<><ShoppingBag size={20} strokeWidth={2} aria-hidden="true" /> Add to cart</>)}
        </button>
      </div>
    </article>
  );
}
