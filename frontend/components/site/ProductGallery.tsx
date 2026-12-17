"use client";

import Image from "next/image";
import { useState } from "react";
import ImagePlaceholder from "./ImagePlaceholder";
import styles from "./ProductGallery.module.css";

type Props = { name: string; images: string[] };

// Placeholder "photos" used until real images exist: different gradients + captions.
const placeholders = [
  { variant: "maroon", label: "Full blade" },
  { variant: "charcoal", label: "Hilt detail" },
  { variant: "gold", label: "Engraving" },
  { variant: "maroon", label: "In scabbard" },
] as const;

// One large image + a row of thumbnails. Clicking a thumbnail swaps the main image.
export default function ProductGallery({ name, images }: Props) {
  const [active, setActive] = useState(0);
  const count = images.length > 0 ? Math.min(images.length, 4) : placeholders.length;

  const render = (i: number, ratio: string, withLabel: boolean) =>
    images[i] ? (
      <div className={styles.imgBox} style={{ aspectRatio: ratio }}>
        <Image
          src={images[i]}
          alt={withLabel ? `${name} - view ${i + 1}` : ""}
          fill
          sizes={withLabel ? "(min-width: 900px) 50vw, 100vw" : "120px"}
          priority={withLabel && i === 0}
          className={styles.img}
        />
      </div>
    ) : (
      <ImagePlaceholder ratio={ratio} variant={placeholders[i].variant} label={withLabel ? `${name} · ${placeholders[i].label}` : undefined} />
    );

  return (
    <div className={styles.gallery}>
      <div className={styles.main}>
        {/* key restarts the fade when the image changes */}
        <div key={active} className={styles.mainInner}>{render(active, "1 / 1", true)}</div>
      </div>

      <div className={styles.thumbs} role="group" aria-label="Product images">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`${styles.thumb} ${i === active ? styles.thumbActive : ""}`}
            onClick={() => setActive(i)}
            aria-label={`Show image ${i + 1} of ${count}`}
            aria-pressed={i === active}
          >
            {render(i, "1 / 1", false)}
          </button>
        ))}
      </div>
    </div>
  );
}
