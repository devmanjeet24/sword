import Link from "next/link";

export default function Header() {
  return (
    <header style={{ display: "flex", gap: 16, padding: 16, borderBottom: "1px solid #ddd" }}>
      <strong>Sword</strong>
      <Link href="/">Home</Link>
      <Link href="/about">About</Link>
      <Link href="/login" style={{ marginLeft: "auto" }}>Login</Link>
    </header>
  );
}
