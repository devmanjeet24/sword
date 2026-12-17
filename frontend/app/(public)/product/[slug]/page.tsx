import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/site/Breadcrumbs";
import ProductCard from "@/components/site/ProductCard";
import ProductGallery from "@/components/site/ProductGallery";
import ProductPurchase from "@/components/site/ProductPurchase";
import Reveal from "@/components/site/Reveal";
import Stars from "@/components/site/Stars";
import { getAllProducts, getProductBySlug, getProductsByCategory } from "@/lib/products";
import { categories, formatPrice } from "@/lib/site";
import styles from "./product.module.css";

// Every known slug is prerendered by generateStaticParams. We opt out of the
// "instant navigation" check because wrapping the page in <Suspense> would make
// unknown slugs return a streamed 200 instead of a real 404 status code.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProductBySlug((await params).slug);
  return product ? { title: product.name, description: product.description } : { title: "Product not found" };
}

export default async function ProductPage({ params }: Props) {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();

  const category = categories.find((c) => c.slug === product.category);
  const save = product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;
  const related = getProductsByCategory(product.category).filter((p) => p.id !== product.id).slice(0, 4);
  const shortDescription = product.description.split(". ")[0].replace(/\.$/, "") + ".";

  return (
    <>
      <div className="container" style={{ paddingTop: "var(--space-4)" }}>
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            ...(category ? [{ label: category.name, href: `/category/${category.slug}` }] : []),
            { label: product.name },
          ]}
        />
      </div>

      <section className={`container ${styles.top}`}>
        <div className="fade-up"><ProductGallery name={product.name} images={product.images} /></div>

        <div className={`${styles.info} fade-up`} style={{ animationDelay: "0.1s" }}>
          <h1 className={styles.title}>{product.name}</h1>

          <div className={styles.rating}>
            <Stars rating={product.rating} size={18} />
            <span>{product.rating} · {product.reviewCount} reviews</span>
          </div>

          <p className={styles.price}>
            <strong>{formatPrice(product.price)}</strong>
            {product.originalPrice && <s>{formatPrice(product.originalPrice)}</s>}
            {save > 0 && <span className={styles.save}>Save {save}%</span>}
          </p>

          <p className={product.inStock ? styles.inStock : styles.outStock}>
            <span aria-hidden="true" /> {product.inStock ? "In stock" : "Out of stock"}
          </p>

          <p className={styles.short}>{shortDescription}</p>

          <ul className={styles.features}>
            {product.features.map((f) => <li key={f}>{f}</li>)}
          </ul>

          <ProductPurchase product={product} />
        </div>
      </section>

      <section className={`section ${styles.descSection}`}>
        <div className="container">
          <Reveal>
            <h2 className={styles.h2}>Description</h2>
            <p className={styles.desc}>{product.description}</p>
          </Reveal>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section section--alt">
          <div className="container">
            <Reveal className="section-title"><h2>You may also like</h2></Reveal>
            <div className={styles.related}>
              {related.map((p, i) => <Reveal key={p.id} delay={i * 80}><ProductCard product={p} /></Reveal>)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
