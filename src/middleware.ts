import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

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

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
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
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
