import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client. This bypasses RLS entirely, so it must
 * ONLY ever be used inside server-only code — Route Handlers or Server
 * Actions that have already independently verified the caller is an
 * authenticated admin (via requireAdmin()). It must never be imported
 * by any file that starts with "use client", and the key it reads
 * (SUPABASE_SERVICE_ROLE_KEY) must never be prefixed with
 * NEXT_PUBLIC_ or referenced from browser code.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  }
  if (!serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Add it as a server-only environment variable (never NEXT_PUBLIC_) — see README."
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
