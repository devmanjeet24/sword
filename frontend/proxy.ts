// First-line filter only: redirect to /login when there is no auth cookie.
// (Next.js 16 renamed "middleware.ts" to "proxy.ts".) This does NOT verify the
// token or the role - the real checks are require_admin on the backend and
// the role check in app/admin/layout.tsx.
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!request.cookies.has("access_token")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
