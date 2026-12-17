"use client";

import { useState } from "react";
import styles from "./ContactForm.module.css";

// Design-only form: nothing is sent anywhere yet.
export default function ContactForm() {
  const [notice, setNotice] = useState("");

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        setNotice("Form not connected yet");
      }}
    >
      <label>
        Name
        <input name="name" type="text" autoComplete="name" required />
      </label>
      <label>
        Phone
        <input name="phone" type="tel" autoComplete="tel" required />
      </label>
      <label>
        Message
        <textarea name="message" rows={5} required />
      </label>
      <button type="submit" className="btn btn-primary">Send message</button>
      <p className={styles.notice} role="status">{notice}</p>
    </form>
  );
}
