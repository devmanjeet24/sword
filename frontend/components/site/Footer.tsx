import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { telLink, type SiteData } from "@/lib/site";
import CurrentYear from "./CurrentYear";
import styles from "./Footer.module.css";

const PAGES = [
  { slug: "our-story", href: "/our-story", label: "Our Story" },
  { slug: "about", href: "/about", label: "About Us" },
  { slug: "refund-policy", href: "/refund-policy", label: "Refund Policy" },
  { slug: "privacy-policy", href: "/privacy-policy", label: "Privacy Policy" },
  { slug: "terms", href: "/terms", label: "Terms & Conditions" },
  { slug: "shipping-policy", href: "/shipping-policy", label: "Shipping Policy" },
];

// Server component (CurrentYear needs it); the store data is passed in by PublicShell.
export default function Footer({ site }: { site: SiteData }) {
  const { store, contact, pages } = site;
  const links = PAGES.filter((p) => pages[p.slug]); // only pages that have content
  const tel = telLink(contact);
  const hasContact = Boolean(contact.email || tel);

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          {store.name && <p className={styles.brand}>{store.name}</p>}
          {(store.footer_text || store.description) && <p className={styles.text}>{store.footer_text || store.description}</p>}
        </div>

        {links.length > 0 && (
          <div>
            <h2 className={styles.heading}>Information</h2>
            <ul className={styles.list}>
              {links.map((l) => (
                <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </div>
        )}

        {hasContact && (
          <div>
            <h2 className={styles.heading}>Contact</h2>
            <ul className={styles.list}>
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className={styles.contactRow}>
                    <Mail size={20} strokeWidth={2} aria-hidden="true" /> {contact.email}
                  </a>
                </li>
              )}
              {tel && (
                <li>
                  <a href={tel} className={styles.contactRow}>
                    <Phone size={20} strokeWidth={2} aria-hidden="true" /> {contact.phone}
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className={styles.copy}>
        <div className="container">© <CurrentYear /> {store.name}{store.name ? ". " : ""}All rights reserved.</div>
      </div>
    </footer>
  );
}
