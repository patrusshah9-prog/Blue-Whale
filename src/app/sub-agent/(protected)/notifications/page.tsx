import { redirect } from "next/navigation";
import { getCurrentSubAgent, subAgentHasPermission } from "@/lib/supabase/subAgentAuth";
import SendNotificationManager from "@/components/SendNotificationManager";

export default async function SubAgentSendNotificationsPage() {
  const agent = await getCurrentSubAgent();

  if (!subAgentHasPermission(agent, "manage_notifications")) {
    redirect("/sub-agent/dashboard");
  }

  return <SendNotificationManager />;
}
