import { createClient } from "./server";
import type { SubAgent, SubAgentPermission } from "@/types/database";

/**
 * Returns the currently authenticated Sub-Agent record, or null if the
 * signed-in user (if any) is not a linked, enabled sub-agent. This is
 * the real security boundary for /sub-agent/* pages and any server
 * logic gated on sub-agent identity:
 *
 * - It derives identity from the authenticated Supabase session only
 *   (never a browser-supplied ID).
 * - It relies on the "sub_agents_self_select" RLS policy, so even if
 *   this function were bypassed, the database itself only returns the
 *   caller's own row.
 * - A disabled sub-agent is treated as unauthenticated.
 * - A customer or admin (who has no sub_agents row linked to their
 *   auth id) always gets null here — an admin is never treated as a
 *   sub-agent just by being logged in.
 */
export async function getCurrentSubAgent(): Promise<SubAgent | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("sub_agents")
    .select("*")
    .eq("auth_user_id", user.id)
    .single();

  if (!data) return null;

  const agent = data as SubAgent;
  if (!agent.enabled) return null;

  return agent;
}

/** Convenience check for a specific permission on the current sub-agent. */
export function subAgentHasPermission(
  agent: SubAgent | null,
  permission: SubAgentPermission
): boolean {
  return !!agent?.enabled && agent.permissions.includes(permission);
}
