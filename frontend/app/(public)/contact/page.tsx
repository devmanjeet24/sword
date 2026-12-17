import type { Metadata } from "next";
import ContactForm from "@/components/site/ContactForm";
import PageShell from "@/components/site/PageShell";
import { siteConfig, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <PageShell title="Contact" intro="Questions about a blade or an order? Get in touch.">
      <h2>Reach us directly</h2>
      <ul>
        <li>Email: <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a></li>
        <li>Phone: <a href={`tel:${siteConfig.phoneNumber}`}>{siteConfig.phoneNumber}</a></li>
      </ul>
      <p>
        <a className="btn btn-outline" style={{ textDecoration: "none" }} href={whatsappLink()} target="_blank" rel="noopener noreferrer">
          Chat on WhatsApp
        </a>
      </p>
      <h2>Send a message</h2>
      <ContactForm />
    </PageShell>
  );
}
