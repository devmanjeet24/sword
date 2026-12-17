import PublicShell from "@/components/site/PublicShell";

// Shared shell for every public page. /admin and /login live outside this
// route group, so they get no navbar, footer, floating buttons or cart.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
