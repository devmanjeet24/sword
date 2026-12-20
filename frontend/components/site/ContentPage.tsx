import Image from "next/image";
import { getAbout, getPolicy } from "@/lib/data";
import PageShell from "./PageShell";
import styles from "./PageShell.module.css";

type Props = { kind: "about" | "policy"; slug: string; fallbackTitle: string };

// A page whose text (rich HTML, already cleaned on the server when saved) and image come from the admin panel.
export default async function ContentPage({ kind, slug, fallbackTitle }: Props) {
  const page = kind === "about" ? await getAbout(slug) : await getPolicy(slug);
  const html = (kind === "about" ? page?.body_html : page?.content_html) ?? "";
  const title = page?.title || fallbackTitle;
  return (
    <PageShell title={title} intro={page?.intro || undefined}>
      {page?.image_url && (
        <div className={styles.hero}>
          <Image src={page.image_url} alt="" fill sizes="800px" style={{ objectFit: "cover" }} />
        </div>
      )}
      {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className={styles.empty}>This page has no content yet.</p>}
    </PageShell>
  );
}

export async function pageTitle(kind: "about" | "policy", slug: string, fallback: string) {
  const page = kind === "about" ? await getAbout(slug) : await getPolicy(slug);
  return page?.title || fallback;
}
