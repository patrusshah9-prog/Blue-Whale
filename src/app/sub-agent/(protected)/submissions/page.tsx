import { redirect } from "next/navigation";
import { getCurrentSubAgent, subAgentHasPermission } from "@/lib/supabase/subAgentAuth";
import SubmissionsManager from "@/components/SubmissionsManager";

export default async function SubAgentSubmissionsPage() {
  const agent = await getCurrentSubAgent();

  // The (protected) layout already guarantees `agent` is non-null here,
  // but a sub-agent without 'manage_submissions' must still be turned
  // away — the database rejects any read/write they attempt directly
  // via the submissions_subagent_* / screenshots_subagent_read RLS
  // policies regardless, so this redirect is UX + defense in depth,
  // not the actual security boundary.
  if (!subAgentHasPermission(agent, "manage_submissions")) {
    redirect("/sub-agent/dashboard");
  }

  return <SubmissionsManager />;
}
