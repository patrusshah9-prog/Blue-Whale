import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicConfig, SUPABASE_ENV_HELP } from "@/lib/supabase/env";

/**
 * Creates a Supabase client for Server Components, Route Handlers, and
 * Server Actions. Uses the anon/publishable key only — the service_role
 * key is never used here and never reaches the client bundle.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key, isConfigured } = getSupabasePublicConfig();

  if (!isConfigured) {
    throw new Error(`Supabase is not configured. ${SUPABASE_ENV_HELP}`);
  }

  return createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options as CookieOptions)
            );
          } catch {
            // setAll called from a Server Component without a mutable
            // response — safe to ignore because middleware refreshes
            // the session on every request.
          }
        },
      },
    }
  );
}
