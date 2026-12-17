import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { siteConfig } from "@/lib/site";
import CurrentYear from "./CurrentYear";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={styles.brand}>{siteConfig.logoText}</p>
          <p className={styles.text}>{siteConfig.description}</p>
        </div>

        <div>
          <h2 className={styles.heading}>Information</h2>
          <ul className={styles.list}>
            {siteConfig.footerLinks.map((l) => (
              <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={styles.heading}>Contact</h2>
          <ul className={styles.list}>
            <li>
              <a href={`mailto:${siteConfig.email}`} className={styles.contactRow}>
                <Mail size={20} strokeWidth={2} aria-hidden="true" /> {siteConfig.email}
              </a>
            </li>
            <li>
              <a href={`tel:${siteConfig.phoneNumber}`} className={styles.contactRow}>
                <Phone size={20} strokeWidth={2} aria-hidden="true" /> {siteConfig.phoneNumber}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className={styles.copy}>
        <div className="container">© <CurrentYear /> {siteConfig.name}. All rights reserved.</div>
      </div>
    </footer>
  );
}
