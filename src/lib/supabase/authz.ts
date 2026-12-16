import { createClient } from "./server";
import type { Profile } from "@/types/database";

/**
 * Returns the current authenticated user's profile, or null if not
 * logged in. This always reads the role from the database (RLS-protected
 * `profiles` table) — never from a client-supplied value — so it cannot
 * be spoofed by the browser.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  // Fails closed: any Supabase problem (missing env vars, network error)
  // simply means "no logged-in profile" instead of crashing every page
  // that renders the root layout.
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    return (profile as Profile) ?? null;
  } catch (error) {
    console.error("[authz] getCurrentProfile failed:", error);
    return null;
  }
}

/**
 * Server-side guard for admin-only pages and route handlers. Throws by
 * redirecting semantics are left to the caller (server components use
 * `redirect()` from next/navigation after calling this). This function
 * is the real security boundary — RLS policies in Postgres enforce the
 * same rule at the data layer, so even if this check were bypassed, the
 * database itself would refuse admin-only reads/writes to non-admins.
 */
export async function requireAdmin(): Promise<Profile | null> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") return null;
  return profile;
}
