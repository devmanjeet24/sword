import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getAbout, getPolicy } from "@/lib/data";
import PageShell from "./PageShell";
import styles from "./PageShell.module.css";

type Props = { kind: "about" | "policy"; slug: string; fallbackTitle: string };

// A page whose text (rich HTML, already cleaned on the server when saved) and image come from the admin panel.
export default async function ContentPage({ kind, slug, fallbackTitle }: Props) {
  const page = kind === "about" ? await getAbout(slug) : await getPolicy(slug);
  const html = (kind === "about" ? page?.body_html : page?.content_html) ?? "";
  // A page with no text is not published: visitors get the normal "not found" page (and search engines are told not to index it).
  if (!html.trim()) notFound();
  const title = page?.title || fallbackTitle;
  return (
    <PageShell title={title} intro={page?.intro || undefined}>
      {page?.image_url && (
        <div className={styles.hero}>
          <Image src={page.image_url} alt="" fill sizes="800px" style={{ objectFit: "cover" }} />
        </div>
      )}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </PageShell>
  );
}

export async function pageMeta(kind: "about" | "policy", slug: string, fallback: string): Promise<Metadata> {
  const page = kind === "about" ? await getAbout(slug) : await getPolicy(slug);
  const html = (kind === "about" ? page?.body_html : page?.content_html) ?? "";
  return { title: page?.title || fallback, ...(html.trim() ? {} : { robots: { index: false, follow: false } }) };
}
