import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/site/Breadcrumbs";
import ProductCard from "@/components/site/ProductCard";
import ProductGallery from "@/components/site/ProductGallery";
import ProductPurchase from "@/components/site/ProductPurchase";
import Reveal from "@/components/site/Reveal";
import { getProduct, getSite } from "@/lib/data";
import { discountPercent, formatPrice } from "@/lib/site";
import styles from "./product.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getProduct((await params).slug);
  return data ? { title: data.product.name, description: data.product.description.slice(0, 160) || undefined } : { title: "Product not found" };
}

export default async function ProductPage({ params }: Props) {
  const [data, site] = await Promise.all([getProduct((await params).slug), getSite()]);
  if (!data) notFound();
  const { product, related } = data;
  const money = (n: number) => formatPrice(n, site.store.currency);
  const category = product.category;
  const save = discountPercent(product);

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

          <p className={styles.price}>
            <strong>{money(product.price)}</strong>
            {product.original_price && <s>{money(product.original_price)}</s>}
            {save > 0 && <span className={styles.save}>Save {save}%</span>}
          </p>

          <p className={product.in_stock ? styles.inStock : styles.outStock}>
            <span aria-hidden="true" /> {product.in_stock ? "In stock" : "Out of stock"}
          </p>

          {product.features.length > 0 && (
            <ul className={styles.features}>
              {product.features.map((f) => <li key={f}>{f}</li>)}
            </ul>
          )}

          <ProductPurchase product={product} />
        </div>
      </section>

      {product.description && (
        <section className={`section ${styles.descSection}`}>
          <div className="container">
            <Reveal>
              <h2 className={styles.h2}>Description</h2>
              <p className={styles.desc} style={{ whiteSpace: "pre-line" }}>{product.description}</p>
            </Reveal>
          </div>
        </section>
      )}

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
