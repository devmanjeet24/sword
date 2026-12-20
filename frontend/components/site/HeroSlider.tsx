"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Banner } from "@/lib/site";
import ImagePlaceholder from "./ImagePlaceholder";
import styles from "@/app/(public)/home.module.css";

// Home-page hero. One banner = static hero. Several banners = they rotate every 7 seconds.
export default function HeroSlider({ banners }: { banners: Banner[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % count), 7000);
    return () => clearInterval(t);
  }, [count, paused]);

  const b = banners[i % count];
  if (!b) return null;

  return (
    <section className={styles.hero} aria-roledescription={count > 1 ? "carousel" : undefined} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className={styles.heroBg} key={`bg-${b.id}`}>
        {b.image_url ? (
          <Image src={b.image_url} alt="" fill priority sizes="100vw" style={{ objectFit: "cover" }} />
        ) : (
          <ImagePlaceholder ratio="auto" variant="maroon" />
        )}
      </div>
      <div className={styles.heroShade} />
      <div className={styles.heroSheen} aria-hidden="true" />
      <div className={`container ${styles.heroInner}`} key={b.id}>
        {b.eyebrow && <p className="eyebrow fade-up">{b.eyebrow}</p>}
        {b.heading && <h1 className="fade-up" style={{ animationDelay: "0.1s" }}>{b.heading}</h1>}
        {b.subtext && <p className={`${styles.heroText} fade-up`} style={{ animationDelay: "0.2s" }}>{b.subtext}</p>}
        {b.button_text && b.button_link && (
          <div className={`${styles.heroBtns} fade-up`} style={{ animationDelay: "0.3s" }}>
            {b.button_link.startsWith("/") ? (
              <Link href={b.button_link} className="btn btn-gold">{b.button_text}</Link>
            ) : (
              <a href={b.button_link} className="btn btn-gold" target="_blank" rel="noopener noreferrer">{b.button_text}</a>
            )}
          </div>
        )}
        {count > 1 && (
          <div style={{ display: "flex", gap: 10, marginTop: 32 }} role="group" aria-label="Choose banner">
            {banners.map((x, n) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setI(n)}
                aria-label={`Show banner ${n + 1} of ${count}`}
                aria-pressed={n === i}
                style={{ width: 28, height: 6, borderRadius: 3, border: 0, cursor: "pointer", background: n === i ? "#fff" : "rgba(255,255,255,0.4)" }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
