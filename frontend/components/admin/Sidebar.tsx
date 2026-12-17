import Link from "next/link";

export default function Sidebar() {
  return (
    <nav style={{ width: 200, padding: 16, borderRight: "1px solid #ddd", display: "flex", flexDirection: "column", gap: 8 }}>
      <strong>Admin</strong>
      <Link href="/admin">Dashboard</Link>
      <Link href="/admin/users">Users</Link>
      <Link href="/">← Back to site</Link>
    </nav>
  );
}
