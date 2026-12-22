"use client";

import { useState } from "react";
import { useSite } from "@/lib/SiteContext";
import { whatsappLink } from "@/lib/site";
import styles from "./ContactForm.module.css";

// The message is sent through the shop's WhatsApp (or email if there is no WhatsApp number).
// Nothing is stored on a server, so there is no inbox to check and no spam to clean up.
export default function ContactForm() {
  const { contact } = useSite();
  const [notice, setNotice] = useState("");
  const wa = whatsappLink(contact);
  if (!wa && !contact.email) return null;

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const text = `Name: ${f.get("name")}\nPhone: ${f.get("phone")}\n\n${f.get("message")}`;
        if (wa) {
          window.open(whatsappLink(contact, text), "_blank", "noopener,noreferrer");
          setNotice("WhatsApp is opening. Press Send there to deliver your message.");
        } else {
          window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent("Message from the website")}&body=${encodeURIComponent(text)}`;
          setNotice("Your email app is opening. Press Send there to deliver your message.");
        }
      }}
    >
      <label>
        Name
        <input name="name" type="text" autoComplete="name" required maxLength={100} />
      </label>
      <label>
        Phone
        <input name="phone" type="tel" autoComplete="tel" required maxLength={30} />
      </label>
      <label>
        Message
        <textarea name="message" rows={5} required maxLength={1000} />
      </label>
      <button type="submit" className="btn btn-primary">{wa ? "Send on WhatsApp" : "Send by email"}</button>
      <p className={styles.notice} role="status">{notice}</p>
    </form>
  );
}
