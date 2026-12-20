// Server-side data loading for the public site. Every call goes to the FastAPI
// backend with cache: "no-store", so changes saved in the admin panel show up on
// the very next page load.
import { emptySite, type Category, type HomeData, type Product, type SiteData } from "./site";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

type Page = { slug: string; title: string; intro?: string; body_html?: string; content_html?: string; image_url?: string };

/** Returns the parsed JSON, `null` for a 404, and throws for anything else. */
async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BACKEND_URL}/api/public${path}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} failed (${res.status})`);
  return res.json();
}

/** Never throws: if the backend is unreachable the site still renders (empty) instead of crashing. */
export async function getSite(): Promise<SiteData> {
  try {
    return (await get<SiteData>("/site")) ?? emptySite;
  } catch (e) {
    // Next.js uses special errors to mark "this needs request time"; they must pass through untouched.
    if ((e as { digest?: string }).digest?.includes("HANGING_PROMISE")) throw e;
    console.error("Could not load site data from the API:", e);
    return emptySite;
  }
}

export const getHome = () => get<HomeData>("/home");
export const getProducts = async (category?: string) =>
  (await get<Product[]>(`/products${category ? `?category=${encodeURIComponent(category)}` : ""}`)) ?? [];
export const getProduct = (slug: string) => get<{ product: Product; related: Product[] }>(`/products/${encodeURIComponent(slug)}`);
export const getCategory = (slug: string) => get<Category>(`/categories/${encodeURIComponent(slug)}`);
export const getAbout = (slug: string) => get<Page>(`/about/${slug}`);
export const getPolicy = (slug: string) => get<Page>(`/policies/${slug}`);
