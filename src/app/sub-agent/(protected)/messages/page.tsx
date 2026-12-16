import { redirect } from "next/navigation";
import { getCurrentSubAgent, subAgentHasPermission } from "@/lib/supabase/subAgentAuth";
import MessageThreadManager from "@/components/MessageThreadManager";

export default async function SubAgentMessagesPage() {
  const agent = await getCurrentSubAgent();

  if (!subAgentHasPermission(agent, "manage_messages")) {
    redirect("/sub-agent/dashboard");
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Messages</h1>
      <MessageThreadManager />
    </div>
  );
}
