import { redirect } from "next/navigation";
import { getCurrentSubAgent, subAgentHasPermission } from "@/lib/supabase/subAgentAuth";
import ProductsManager from "@/components/ProductsManager";

export default async function SubAgentProductsPage() {
  const agent = await getCurrentSubAgent();

  if (!subAgentHasPermission(agent, "manage_products")) {
    redirect("/sub-agent/dashboard");
  }

  return <ProductsManager />;
}
