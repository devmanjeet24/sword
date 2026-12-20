"use client";

import { useState } from "react";
import { api, type User } from "@/lib/api";
import "../admin/admin.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      // The backend sets the httpOnly cookie on success.
      const user = await api<User>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      // Full reload so server components / proxy see the new cookie.
      window.location.href = user.role === "user" ? "/" : "/admin";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setBusy(false);
    }
  }

  return (
    <div className="adm adm-login">
      <form onSubmit={onSubmit} className="adm-card" style={{ width: "100%", maxWidth: 380, display: "grid", gap: 14, margin: 0 }}>
        <h1>Admin login</h1>
        <label className="adm-field"><span className="l">Email</span>
          <input className="adm-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="adm-field"><span className="l">Password</span>
          <input className="adm-input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit" className="adm-btn primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        {error && <p className="adm-err" role="alert">{error}</p>}
      </form>
    </div>
  );
}
