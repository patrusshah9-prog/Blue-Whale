import { redirect } from "next/navigation";
import {
  getCurrentSubAgent,
  subAgentHasPermission,
} from "@/lib/supabase/subAgentAuth";
import OfferClaimsManager from "@/components/OfferClaimsManager";

export default async function SubAgentOfferClaimsPage() {
  const agent = await getCurrentSubAgent();

  if (!subAgentHasPermission(agent, "manage_offer_claims")) {
    redirect("/sub-agent/dashboard");
  }

  return <OfferClaimsManager />;
}