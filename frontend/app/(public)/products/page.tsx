import type { Metadata } from "next";
import PageHeader from "@/components/site/PageHeader";
import ProductListing from "@/components/site/ProductListing";
import { getAllProducts } from "@/lib/products";

export const metadata: Metadata = { title: "All Products" };

// Server component: it fetches the list and hands it to the client listing.
export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="All Products"
        intro="Every blade in the collection, from wedding swords to wall pieces."
        crumbs={[{ label: "Home", href: "/" }, { label: "All Products" }]}
      />
      <ProductListing products={getAllProducts()} />
    </>
  );
}
