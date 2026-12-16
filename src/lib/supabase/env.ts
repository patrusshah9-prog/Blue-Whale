/**
 * Central place to read the public Supabase credentials.
 *
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is the primary name used in this
 * project (the new Supabase "publishable" key). Hosting dashboards or older
 * setups sometimes only define the legacy name NEXT_PUBLIC_SUPABASE_ANON_KEY,
 * so we accept that as a fallback instead of crashing the whole site.
 *
 * Note: every `process.env.NEXT_PUBLIC_*` access must stay a static property
 * access so Next.js can inline the value into the browser bundle.
 */
export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return {
    url: url || "",
    key: key || "",
    isConfigured: Boolean(url && key),
  };
}

export const SUPABASE_ENV_HELP =
  "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (anon/publishable key) in your hosting dashboard (e.g. Vercel → Project → Settings → Environment Variables) and redeploy.";
