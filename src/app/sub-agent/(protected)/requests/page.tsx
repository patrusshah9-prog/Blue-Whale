import { redirect } from "next/navigation";
import { getCurrentSubAgent, subAgentHasPermission } from "@/lib/supabase/subAgentAuth";
import RequestsManager from "@/components/RequestsManager";

export default async function SubAgentRequestsPage() {
  const agent = await getCurrentSubAgent();

  if (!subAgentHasPermission(agent, "manage_requests")) {
    redirect("/sub-agent/dashboard");
  }

  return <RequestsManager />;
}
