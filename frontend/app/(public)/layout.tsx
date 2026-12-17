import Header from "@/components/site/Header";

// Wraps only the public pages with the site header.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main style={{ padding: 24 }}>{children}</main>
    </>
  );
}
