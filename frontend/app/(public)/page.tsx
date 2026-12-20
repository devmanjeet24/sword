import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import HeroSlider from "@/components/site/HeroSlider";
import ImagePlaceholder from "@/components/site/ImagePlaceholder";
import ProductCard from "@/components/site/ProductCard";
import Reveal from "@/components/site/Reveal";
import Stars from "@/components/site/Stars";
import { getHome, getSite } from "@/lib/data";
import styles from "./home.module.css";

const variants = ["maroon", "gold", "charcoal", "maroon", "gold"] as const;

// Every piece of text and every image here comes from the admin panel.
// A section with nothing to show is simply left out.
export default async function Home() {
  const [home, site] = await Promise.all([getHome(), getSite()]);
  const { banners = [], sections = {}, featured = [], testimonials = [] } = home ?? {};
  const cats = site.categories;
  const sec = (key: string) => sections[key];
  const catSec = sec("categories");
  const featSec = sec("featured");
  const craft = sec("craft");
  const testSec = sec("testimonials");

  const heading = (s: { eyebrow: string; title: string; subtitle: string } | undefined) =>
    s && (s.title || s.subtitle) ? (
      <Reveal className="section-title">
        {s.title && <h2>{s.title}</h2>}
        {s.subtitle && <p>{s.subtitle}</p>}
      </Reveal>
    ) : null;

  const nothing = banners.length === 0 && cats.length === 0 && featured.length === 0 && testimonials.length === 0 && !(craft?.is_visible && (craft.title || craft.body));

  return (
    <>
      {/* The navbar floats over the page, so without a hero we leave room for it. */}
      {banners.length > 0 ? <HeroSlider banners={banners} /> : <div style={{ height: "var(--nav-h)" }} aria-hidden="true" />}

      {nothing && (
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <h1>{site.store.name || "Coming soon"}</h1>
            <p style={{ color: "var(--charcoal-soft)", marginTop: "var(--space-3)" }}>Our collection is being prepared. Please check back soon.</p>
          </div>
        </section>
      )}

      {/* Categories */}
      {cats.length > 0 && catSec?.is_visible !== false && (
        <section className="section">
          <div className="container">
            {heading(catSec)}
            <div className={styles.catGrid}>
              {cats.map((c, i) => (
                <Reveal key={c.id} delay={i * 70}>
                  <Link href={`/category/${c.slug}`} className={styles.catCard}>
                    <div className={styles.catImg}>
                      {c.image_url ? (
                        <div style={{ position: "relative", aspectRatio: "4 / 5" }}>
                          <Image src={c.image_url} alt="" fill sizes="(min-width: 1100px) 20vw, (min-width: 768px) 33vw, 50vw" style={{ objectFit: "cover" }} />
                        </div>
                      ) : (
                        <ImagePlaceholder ratio="4 / 5" variant={variants[i % variants.length]} />
                      )}
                    </div>
                    <h3>{c.name}</h3>
                    <span className={styles.shop}>Shop now <ArrowRight size={20} strokeWidth={2} aria-hidden="true" /></span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured products */}
      {featured.length > 0 && featSec?.is_visible !== false && (
        <section className="section section--alt">
          <div className="container">
            {heading(featSec)}
            <div className={styles.productGrid}>
              {featured.map((p, i) => (
                <Reveal key={p.id} delay={i * 80}><ProductCard product={p} /></Reveal>
              ))}
            </div>
            <div className={styles.center}>
              <Link href="/products" className="btn btn-outline">{featSec?.button_text || "View all products"}</Link>
            </div>
          </div>
        </section>
      )}

      {/* Craft story */}
      {craft?.is_visible && (craft.title || craft.body) && (
        <section className="section">
          <div className={`container ${styles.story}`} style={craft.image_url ? undefined : { gridTemplateColumns: "1fr", maxWidth: 800 }}>
            {craft.image_url && (
              <Reveal>
                <div style={{ position: "relative", aspectRatio: "4 / 3", overflow: "hidden", borderRadius: "var(--radius-lg)" }}>
                  <Image src={craft.image_url} alt="" fill sizes="(min-width: 900px) 50vw, 100vw" style={{ objectFit: "cover" }} />
                </div>
              </Reveal>
            )}
            <Reveal delay={100} className={styles.storyCopy}>
              {craft.eyebrow && <p className="eyebrow">{craft.eyebrow}</p>}
              {craft.title && <h2>{craft.title}</h2>}
              {craft.body && <p className={styles.storyText} style={{ whiteSpace: "pre-line" }}>{craft.body}</p>}
              {craft.button_text && craft.button_link && (
                <Link href={craft.button_link} className="btn btn-outline">{craft.button_text}</Link>
              )}
            </Reveal>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && testSec?.is_visible !== false && (
        <section className="section section--alt">
          <div className="container">
            {heading(testSec)}
            <div className={styles.quotes}>
              {testimonials.map((t, i) => (
                <Reveal key={t.id} delay={i * 90}>
                  <figure className={styles.quote}>
                    <Stars rating={t.rating} size={24} />
                    <blockquote>“{t.review}”</blockquote>
                    <figcaption style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      {t.photo_url && (
                        <Image src={t.photo_url} alt="" width={44} height={44} style={{ borderRadius: "50%", objectFit: "cover", width: 44, height: 44 }} />
                      )}
                      <span>{t.name}{t.place ? `, ${t.place}` : ""}</span>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
