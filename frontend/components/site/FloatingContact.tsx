"use client";

import { Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { useCart } from "@/lib/cart";
import { useSite } from "@/lib/SiteContext";
import { telLink, whatsappLink } from "@/lib/site";
import styles from "./FloatingContact.module.css";

// Two round buttons fixed at the bottom-right, stacked vertically.
// Hidden while the cart drawer is open (and while the mobile menu is open: see the CSS).
export default function FloatingContact() {
  const { isOpen } = useCart();
  const { contact } = useSite();
  const wa = whatsappLink(contact);
  const tel = telLink(contact);
  if (isOpen || (!wa && !tel)) return null;

  return (
    <div className={styles.wrap}>
      {wa && <a
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
        className={`${styles.btn} ${styles.whatsapp}`}
        aria-label="Chat on WhatsApp"
      >
        <span className={styles.tip} aria-hidden="true">Chat on WhatsApp</span>
        <FaWhatsapp size={30} aria-hidden="true" />
      </a>}
      {tel && <a href={tel} className={`${styles.btn} ${styles.call}`} aria-label="Call us">
        <span className={styles.tip} aria-hidden="true">Call us</span>
        <Phone size={30} strokeWidth={2} aria-hidden="true" />
      </a>}
    </div>
  );
}
