"use client";

import { useEffect, useState } from "react";
import { api, type User } from "@/lib/api";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<User[]>("/admin/users").then(setUsers).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <h1>Users</h1>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      <table cellPadding={6} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr><th>ID</th><th>Email</th><th>Role</th><th>Active</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}><td>{u.id}</td><td>{u.email}</td><td>{u.role}</td><td>{String(u.is_active)}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
