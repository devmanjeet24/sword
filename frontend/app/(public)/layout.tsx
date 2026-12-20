import type { Metadata } from "next";
import PublicShell from "@/components/site/PublicShell";
import { getSite } from "@/lib/data";

// Store name, tagline, description and favicon come from the admin panel.
export async function generateMetadata(): Promise<Metadata> {
  const { store } = await getSite();
  const name = store.name || "Store";
  return {
    title: { default: store.tagline ? `${name} | ${store.tagline}` : name, template: `%s | ${name}` },
    description: store.description || undefined,
    icons: store.favicon_url ? { icon: store.favicon_url } : undefined,
  };
}

// Shared shell for every public page. /admin and /login live outside this
// route group, so they get no navbar, footer, floating buttons or cart.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
