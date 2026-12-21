import type { Metadata } from "next";

export const metadata: Metadata = { title: "About & Story" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
