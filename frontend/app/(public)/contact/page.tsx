import type { Metadata } from "next";
import ContactForm from "@/components/site/ContactForm";
import PageShell from "@/components/site/PageShell";
import { getSite } from "@/lib/data";
import { telLink, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default async function Contact() {
  const { contact } = await getSite();
  const tel = telLink(contact);
  const wa = whatsappLink(contact);
  return (
    <PageShell title="Contact" intro="Questions about a product or an order? Get in touch.">
      {(contact.email || tel) && (
        <>
          <h2>Reach us directly</h2>
          <ul>
            {contact.email && <li>Email: <a href={`mailto:${contact.email}`}>{contact.email}</a></li>}
            {tel && <li>Phone: <a href={tel}>{contact.phone}</a></li>}
          </ul>
        </>
      )}
      {wa && (
        <p>
          <a className="btn btn-outline" style={{ textDecoration: "none" }} href={wa} target="_blank" rel="noopener noreferrer">
            Chat on WhatsApp
          </a>
        </p>
      )}
      {(wa || contact.email) && (
        <>
          <h2>Send a message</h2>
          <ContactForm />
        </>
      )}
    </PageShell>
  );
}
