import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ImagePlaceholder from "@/components/site/ImagePlaceholder";
import ProductCard from "@/components/site/ProductCard";
import Reveal from "@/components/site/Reveal";
import Stars from "@/components/site/Stars";
import { getBestsellers } from "@/lib/products";
import { categories } from "@/lib/site";
import styles from "./home.module.css";

const variants = ["maroon", "gold", "charcoal", "maroon", "gold"] as const;

// Placeholder quotes (original text, not real customers).
const testimonials = [
  { name: "Customer name", place: "City", rating: 5, quote: "The sword was the centrepiece of our wedding procession. The finish was lovely and it felt perfectly balanced in hand." },
  { name: "Customer name", place: "City", rating: 5, quote: "Packed with care and delivered on time. The engraving is sharper and cleaner than I expected." },
  { name: "Customer name", place: "City", rating: 4.5, quote: "A thoughtful piece with real weight to it. It now hangs in our hall and gets noticed by every guest." },
];

export default function Home() {
  const bestsellers = getBestsellers();

  return (
    <>
      {/* 1. Hero */}
      <section className={styles.hero}>
        <div className={styles.heroBg}><ImagePlaceholder ratio="auto" variant="maroon" /></div>
        <div className={styles.heroShade} />
        <div className={styles.heroSheen} aria-hidden="true" />
        <div className={`container ${styles.heroInner}`}>
          <p className="eyebrow fade-up">Hand-forged blades</p>
          <h1 className="fade-up" style={{ animationDelay: "0.1s" }}>
            Forged by hand, carried with pride
          </h1>
          <p className={`${styles.heroText} fade-up`} style={{ animationDelay: "0.2s" }}>
            Ceremonial and heritage swords for weddings and tradition, shaped one at a time by skilled craftsmen.
          </p>
          <div className={`${styles.heroBtns} fade-up`} style={{ animationDelay: "0.3s" }}>
            <Link href="/products" className="btn btn-gold">Explore Collection</Link>
            <Link href="/our-story" className="btn btn-light">Our Craft</Link>
          </div>
        </div>
      </section>

      {/* 2. Categories */}
      <section className="section">
        <div className="container">
          <Reveal className="section-title">
            <h2>Choose your blade</h2>
            <p>Five collections, one standard of craft.</p>
          </Reveal>
          <div className={styles.catGrid}>
            {categories.map((c, i) => (
              <Reveal key={c.slug} delay={i * 70}>
                <Link href={`/category/${c.slug}`} className={styles.catCard}>
                  <div className={styles.catImg}><ImagePlaceholder ratio="4 / 5" variant={variants[i]} /></div>
                  <h3>{c.name}</h3>
                  <span className={styles.shop}>Shop now <ArrowRight size={20} strokeWidth={2} aria-hidden="true" /></span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Bestsellers */}
      <section className="section section--alt">
        <div className="container">
          <Reveal className="section-title">
            <h2>Bestselling blades</h2>
            <p>The pieces our customers choose most often.</p>
          </Reveal>
          <div className={styles.productGrid}>
            {bestsellers.map((p, i) => (
              <Reveal key={p.id} delay={i * 80}><ProductCard product={p} /></Reveal>
            ))}
          </div>
          <div className={styles.center}>
            <Link href="/products" className="btn btn-outline">View all products</Link>
          </div>
        </div>
      </section>

      {/* 4. Craft story */}
      <section className="section">
        <div className={`container ${styles.story}`}>
          <Reveal>
            <ImagePlaceholder ratio="4 / 3" variant="charcoal" label="The forge" />
          </Reveal>
          <Reveal delay={100} className={styles.storyCopy}>
            <p className="eyebrow">Our craft</p>
            <h2>Shaped by fire, finished by hand</h2>
            <p className={styles.storyText}>
              Every blade begins as a bar of steel, heated until it glows and hammered into shape over hours.
              It is then ground, polished and fitted with its hilt by hand, never rushed and never made in bulk.
              The methods are the ones passed down through generations, kept alive because they still work best.
              What you receive is a piece made with patience.
            </p>
            <Link href="/our-story" className="btn btn-outline">Read our story</Link>
          </Reveal>
        </div>
      </section>

      {/* 5. Testimonials */}
      <section className="section section--alt">
        <div className="container">
          <Reveal className="section-title"><h2>Kind words</h2></Reveal>
          <div className={styles.quotes}>
            {testimonials.map((t, i) => (
              <Reveal key={i} delay={i * 90}>
                <figure className={styles.quote}>
                  <Stars rating={t.rating} size={24} />
                  <blockquote>“{t.quote}”</blockquote>
                  <figcaption>{t.name}, {t.place}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
