"use client";

import { PageHead, Loading, useLoad } from "@/components/admin/ui";
import type { User } from "@/lib/api";

export default function UsersPage() {
  const { data, error } = useLoad<User[]>("/admin/users");
  return (
    <>
      <PageHead title="Admin users" sub="People who can log in. New admins are created from the command line (see the guide)." />
      {!data ? <Loading error={error} /> : (
        <div className="adm-card adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Email</th><th>Role</th><th>Active</th></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}><td>{u.email}</td><td>{u.role}</td><td>{u.is_active ? "Yes" : "No"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
