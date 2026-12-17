"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/products";
import { categories } from "@/lib/site";
import ProductCard from "./ProductCard";
import styles from "./ProductListing.module.css";

type Sort = "featured" | "price-asc" | "price-desc" | "rating";

const sorters: Record<Sort, (a: Product, b: Product) => number> = {
  featured: () => 0, // keep the original (server-provided) order
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
};

// The page (server component) passes the products in; filtering and sorting
// happen here with local state. Set showFilters={false} on category pages.
export default function ProductListing({ products, showFilters = true }: { products: Product[]; showFilters?: boolean }) {
  const [category, setCategory] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("featured");

  const visible = useMemo(() => {
    const list = category === "all" ? products : products.filter((p) => p.category === category);
    return [...list].sort(sorters[sort]); // sort is stable, so "featured" keeps the original order
  }, [products, category, sort]);

  return (
    <section className="section" style={{ paddingTop: "var(--space-8)" }}>
      <div className="container">
        <h2 className="sr-only">Product list</h2>
        <div className={styles.bar}>
          {showFilters && (
            <div className={styles.chips} role="group" aria-label="Filter by category">
              {[{ slug: "all", name: "All" }, ...categories].map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  className={`${styles.chip} ${category === c.slug ? styles.chipActive : ""}`}
                  aria-pressed={category === c.slug}
                  onClick={() => setCategory(c.slug)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          <div className={styles.meta}>
            <p className={styles.count} aria-live="polite">{visible.length} {visible.length === 1 ? "product" : "products"}</p>
            <label className={styles.sort}>
              <span>Sort by</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="featured">Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="rating">Top rated</option>
              </select>
            </label>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className={styles.empty}>
            <h2>No products found</h2>
            <p>Nothing matches this selection yet.</p>
            {category !== "all" && (
              <button type="button" className="btn btn-outline" onClick={() => setCategory("all")}>Show all products</button>
            )}
          </div>
        ) : (
          <div className={styles.grid}>
            {visible.map((p, i) => (
              // key includes filter + sort so cards re-run their fade-in when the list changes
              <div key={`${category}-${sort}-${p.id}`} className="fade-up" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
