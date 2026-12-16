import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/env";

// Routes that require a logged-in customer (or admin) session.
const PROTECTED_CUSTOMER_ROUTES = [
  "/submit",
  "/request",
  "/notifications",
  "/history",
  "/profile",
  "/messages",
];

// Sub-agent routes that require a logged-in session, redirecting to the
// sub-agent login page rather than the customer one. /sub-agent/login
// itself must stay public.
const PROTECTED_SUB_AGENT_ROUTES = ["/sub-agent/dashboard", "/sub-agent/offers"];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const { url, key, isConfigured } = getSupabasePublicConfig();

  // If the Supabase env vars are not set on the host, NEVER let the
  // middleware throw: an uncaught error here fails every single route with
  // "MIDDLEWARE_INVOCATION_FAILED" (HTTP 500), even the static pages.
  // Instead we skip the session refresh and still apply the simple
  // "must be logged in" redirects.
  if (!isConfigured) {
    return guardRoutes(request, null);
  }

  const supabase = createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: this refreshes the session cookie so it doesn't expire
  // unexpectedly on the client. Do not remove.
  let user: { id: string } | null = null;
  try {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    user = authUser;
  } catch (error) {
    // Network hiccup or a wrong Supabase URL: treat the visitor as logged
    // out instead of crashing the request.
    console.error("[middleware] supabase.auth.getUser failed:", error);
  }

  const guarded = guardRoutes(request, user);
  if (guarded) return guarded;

  return response;
}

/**
 * Applies the "must be logged in" redirects. Returns a redirect response
 * when the visitor has to be sent to a login page, otherwise null.
 */
function guardRoutes(
  request: NextRequest,
  user: { id: string } | null
): NextResponse | null {
  const path = request.nextUrl.pathname;

  const needsAuth = PROTECTED_CUSTOMER_ROUTES.some(
    (route) => path === route || path.startsWith(route + "/")
  );

  if (needsAuth && !user) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirectTo", path);
    return NextResponse.redirect(redirectUrl);
  }

  // Redirect unauthenticated users away from /admin. The REAL admin
  // authorization (role === 'admin') is enforced in the admin layout
  // (server component, reads role from DB) and by RLS policies — this
  // middleware check only handles "must be logged in at all".
  if (path.startsWith("/admin") && !user) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirectTo", path);
    return NextResponse.redirect(redirectUrl);
  }

  const needsSubAgentAuth = PROTECTED_SUB_AGENT_ROUTES.some(
    (route) => path === route || path.startsWith(route + "/")
  );

  if (needsSubAgentAuth && !user) {
    const redirectUrl = new URL("/sub-agent/login", request.url);
    redirectUrl.searchParams.set("redirectTo", path);
    return NextResponse.redirect(redirectUrl);
  }

  return null;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
