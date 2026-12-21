"use client";

import { useState } from "react";
import { Field, Loading, PageHead, useAction, useLoad } from "@/components/admin/ui";
import { patch, post, put, type User } from "@/lib/api";

const MIN = 10;

function ChangePassword() {
  const { busy, run } = useAction();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  return (
    <form
      className="adm-card"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          if (next.length < MIN) throw new Error(`New password must be at least ${MIN} characters`);
          if (next !== again) throw new Error("The two new passwords do not match");
          if (next === cur) throw new Error("New password must be different from the current one");
          await put("/admin/me/password", { current_password: cur, new_password: next });
          setCur(""); setNext(""); setAgain("");
        }, "Password changed").then(() => undefined);
      }}
    >
      <h2>Change my password</h2>
      <p className="adm-sub">At least {MIN} characters. Use a mix of words, numbers and symbols, and do not reuse another password.</p>
      <div className="adm-grid">
        <Field label="Current password"><input className="adm-input" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required maxLength={128} /></Field>
        <Field label="New password"><input className="adm-input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={MIN} maxLength={128} /></Field>
        <Field label="New password again"><input className="adm-input" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required minLength={MIN} maxLength={128} /></Field>
      </div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Saving…" : "Change password"}</button></div>
    </form>
  );
}

function AddAdmin({ onAdded }: { onAdded: () => void }) {
  const { busy, run } = useAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form
      className="adm-card"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          if (password.length < MIN) throw new Error(`Password must be at least ${MIN} characters`);
          await post("/admin/users", { email: email.trim(), password });
          setEmail(""); setPassword("");
          onAdded();
        }, "Admin added").then(() => undefined);
      }}
    >
      <h2>Add a new admin</h2>
      <p className="adm-sub">They can log in at /login and manage the whole website. Tell them the password in person, not by chat.</p>
      <div className="adm-grid">
        <Field label="Email"><input className="adm-input" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} placeholder="name@example.com" /></Field>
        <Field label="Password" hint={`At least ${MIN} characters`}><input className="adm-input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={MIN} maxLength={128} /></Field>
      </div>
      <div className="adm-actions"><button className="adm-btn primary" disabled={busy}>{busy ? "Adding…" : "Add admin"}</button></div>
    </form>
  );
}

export default function UsersPage() {
  const users = useLoad<User[]>("/admin/users");
  const me = useLoad<User>("/auth/me");
  const { busy, run } = useAction();
  const isSuper = me.data?.role === "superadmin";

  async function toggle(u: User) {
    const ok = await run(() => patch("/admin/users/" + u.id, { is_active: !u.is_active }), u.is_active ? "Admin deactivated" : "Admin activated");
    if (ok) void users.reload();
  }

  return (
    <>
      <PageHead title="Admin users" sub="People who can log in to this admin panel." />
      <ChangePassword />
      {isSuper && <AddAdmin onAdded={() => void users.reload()} />}
      {!users.data ? <Loading error={users.error} /> : (
        <div className="adm-card adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Email</th><th>Role</th><th>Status</th>{isSuper && <th aria-label="Actions" />}</tr></thead>
            <tbody>
              {users.data.map((u) => (
                <tr key={u.id}>
                  <td>{u.email}{u.id === me.data?.id ? " (you)" : ""}</td>
                  <td>{u.role}</td>
                  <td>{u.is_active ? "Active" : "Deactivated"}</td>
                  {isSuper && (
                    <td>
                      {u.id !== me.data?.id && (
                        <button type="button" className={`adm-btn ${u.is_active ? "danger" : ""}`} disabled={busy} onClick={() => void toggle(u)}>
                          {u.is_active ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!isSuper && me.data && <p className="adm-sub" style={{ marginTop: 12 }}>Only a super admin can add admins or deactivate them.</p>}
        </div>
      )}
    </>
  );
}
