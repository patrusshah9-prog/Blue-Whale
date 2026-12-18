import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const PAGE_SIZE = 200;
const MAX_PAGES = 50; // up to 10,000 users

/**
 * Look up an auth user by email using the service-role client.
 * (The admin API has no direct "get by email", so we page through listUsers.)
 */
export async function findUserByEmail(
  admin: SupabaseClient,
  email: string
): Promise<User | null> {
  const target = email.trim().toLowerCase();

  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: PAGE_SIZE,
    });

    if (error) throw error;

    const users = (data?.users ?? []) as User[];
    const match = users.find((u) => (u.email ?? "").toLowerCase() === target);
    if (match) return match;
    if (users.length < PAGE_SIZE) return null;
  }

  return null;
}
