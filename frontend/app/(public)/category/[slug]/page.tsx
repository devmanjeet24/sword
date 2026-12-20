import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/site/PageHeader";
import ProductListing from "@/components/site/ProductListing";
import { getCategory, getProducts } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  return category ? { title: category.name, description: category.description || undefined } : { title: "Category not found" };
}

export default async function CategoryPage({ params }: Props) {
  const slug = (await params).slug;
  const category = await getCategory(slug);
  if (!category) notFound();
  const products = await getProducts(slug);

  return (
    <>
      <PageHeader
        title={category.name}
        intro={category.description || undefined}
        crumbs={[{ label: "Home", href: "/" }, { label: "All Products", href: "/products" }, { label: category.name }]}
      />
      <ProductListing products={products} showFilters={false} />
    </>
  );
}
