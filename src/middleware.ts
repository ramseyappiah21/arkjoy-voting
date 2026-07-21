import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "arkjoy_session";
const EVENT_SESSION_COOKIE = "arkjoy_event_session";

function hasSupabaseAuthCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"),
    );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const adminToken = request.cookies.get(SESSION_COOKIE)?.value;
  const eventToken = request.cookies.get(EVENT_SESSION_COOKIE)?.value;
  const supabaseAuth = hasSupabaseAuthCookie(request);

  // Admin console — separate from the public voting site
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") {
      if (adminToken || supabaseAuth) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return NextResponse.next();
    }
    // Soft gate: page-level getCurrentUser enforces role.
    if (!adminToken && !supabaseAuth) {
      const login = new URL("/admin/login", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
    return NextResponse.next();
  }

  if (pathname === "/login") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (pathname.startsWith("/dashboard")) {
    if (pathname === "/dashboard/login") {
      return NextResponse.next();
    }
    if (!eventToken) {
      return NextResponse.redirect(new URL("/dashboard/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login"],
};
