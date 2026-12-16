import { redirect } from "next/navigation";
import { getCurrentSubAgent, subAgentHasPermission } from "@/lib/supabase/subAgentAuth";
import OffersManager from "@/components/OffersManager";

export default async function SubAgentOffersPage() {
  const agent = await getCurrentSubAgent();

  // The (protected) layout already guarantees `agent` is non-null here,
  // but a sub-agent without the 'manage_offers' permission must still
  // be turned away from this page — the database will also reject any
  // write they attempt directly, but redirecting is better UX and
  // defense in depth.
  if (!subAgentHasPermission(agent, "manage_offers")) {
    redirect("/sub-agent/dashboard");
  }

  return <OffersManager />;
}
