import type { Metadata } from "next";
import PageHeader from "@/components/site/PageHeader";
import ProductListing from "@/components/site/ProductListing";
import { getProducts } from "@/lib/data";

export const metadata: Metadata = { title: "All Products" };

// Server component: it fetches the list and hands it to the client listing.
export default async function ProductsPage() {
  const products = await getProducts();
  return (
    <>
      <PageHeader title="All Products" crumbs={[{ label: "Home", href: "/" }, { label: "All Products" }]} />
      <ProductListing products={products} />
    </>
  );
}
