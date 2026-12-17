import type { Metadata } from "next";
import NotFoundContent from "@/components/site/NotFoundContent";
import PublicShell from "@/components/site/PublicShell";

export const metadata: Metadata = { title: "Page not found" };

// Global 404 for URLs that match no route. These pages have no layout from the
// (public) group, so the shell is added here. 404s thrown from inside (public)
// use app/(public)/not-found.tsx instead (the shell comes from that layout).
export default function NotFound() {
  return (
    <PublicShell>
      <NotFoundContent />
    </PublicShell>
  );
}
