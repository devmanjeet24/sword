import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/site/PageHeader";
import ProductListing from "@/components/site/ProductListing";
import { getProductsByCategory } from "@/lib/products";
import { categories } from "@/lib/site";

// Every known slug is prerendered by generateStaticParams. We opt out of the
// "instant navigation" check because wrapping the page in <Suspense> would make
// unknown slugs return a streamed 200 instead of a real 404 status code.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

const findCategory = (slug: string) => categories.find((c) => c.slug === slug);

// Pre-render the 5 category pages at build time.
export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = findCategory((await params).slug);
  return category ? { title: category.name, description: category.blurb } : { title: "Category not found" };
}

export default async function CategoryPage({ params }: Props) {
  const category = findCategory((await params).slug);
  if (!category) notFound();

  return (
    <>
      <PageHeader
        title={category.name}
        intro={category.blurb}
        crumbs={[{ label: "Home", href: "/" }, { label: "All Products", href: "/products" }, { label: category.name }]}
      />
      <ProductListing products={getProductsByCategory(category.slug)} showFilters={false} />
    </>
  );
}
