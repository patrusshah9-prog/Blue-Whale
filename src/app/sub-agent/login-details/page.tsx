import LoginDetailsManager from "@/components/LoginDetailsManager";
import { getCurrentSubAgent } from "@/lib/supabase/subAgentAuth";

export default async function SubAgentLoginDetailsPage() {
  const agent = await getCurrentSubAgent();

  if (
    !agent ||
    !agent.enabled ||
    !agent.permissions.includes("manage_submissions")
  ) {
    return null;
  }

  return <LoginDetailsManager />;
}
