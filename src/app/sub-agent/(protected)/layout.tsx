import { redirect } from "next/navigation";
import { getCurrentSubAgent } from "@/lib/supabase/subAgentAuth";

export default async function SubAgentProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Real server-side boundary: only an authenticated user linked to an
  // enabled sub_agents row gets through. A customer, an admin with no
  // linked sub-agent row, or a disabled sub-agent are all redirected —
  // this can't be bypassed by hiding nav links in the browser.
  const agent = await getCurrentSubAgent();

  if (!agent) {
    redirect("/sub-agent/login");
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-ocean-500/30 bg-ocean-500/10 px-4 py-2 text-sm text-ocean-400">
        🐋 Sub-Agent Workspace — signed in as {agent.name}
      </div>
      {children}
    </div>
  );
}
