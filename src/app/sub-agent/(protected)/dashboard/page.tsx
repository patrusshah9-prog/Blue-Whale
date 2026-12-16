import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  getCurrentSubAgent,
  subAgentHasPermission,
} from "@/lib/supabase/subAgentAuth";
import SubAgentLogoutButton from "@/components/SubAgentLogoutButton";
import SubmissionsRequestsQuickLinks from "@/components/SubmissionsRequestsQuickLinks";
import DashboardRecentSubmissions from "@/components/DashboardRecentSubmissions";
import DashboardCashoutRequests from "@/components/DashboardCashoutRequests";
import { SUB_AGENT_PERMISSIONS } from "@/types/database";

const PERMISSION_LABELS: Record<string, string> = {
  manage_offers: "Manage Offers",
  manage_products: "Manage Platforms",
  manage_requests: "Manage Requests",
  manage_notifications: "Manage Notifications",
  manage_messages: "Manage Messages",
  manage_submissions: "Manage Submissions",
  manage_offer_claims: "Manage Special Offers",
};

export default async function SubAgentDashboardPage() {
  const supabase = await createClient();
  const agent = await getCurrentSubAgent();

  if (!agent) return null;

  const { data: recentSubmissions } =
    agent.permissions.includes("manage_submissions")
      ? await supabase
          .from("submissions")
          .select(
            "id, reference_number, username, amount_paid, status, created_at, admin_response"
          )
          .order("created_at", {
            ascending: false,
          })
          .limit(5)
      : { data: [] };

  const { data: recentRequests } =
    agent.permissions.includes("manage_requests")
      ? await supabase
          .from("requests")
          .select(
            "id, reference_number, username, amount, status, created_at, admin_response"
          )
          .order("created_at", {
            ascending: false,
          })
          .limit(5)
      : { data: [] };

  return (
    <main className="w-full min-w-0 max-w-full overflow-x-hidden pb-10">
      <div className="w-full min-w-0 max-w-full space-y-8">
        {/* Header */}
        <div className="w-full min-w-0">
          <h1 className="break-words text-2xl font-bold text-white">
            {agent.name}
          </h1>
        </div>

        {/* Quick Links */}
        <div className="w-full min-w-0 max-w-full overflow-hidden">
          <SubmissionsRequestsQuickLinks
            submissionsHref="/sub-agent/submissions"
            requestsHref="/sub-agent/requests"
            messagesHref="/sub-agent/messages"
            notificationsHref="/sub-agent/notifications"
            offerClaimsHref="/sub-agent/offer-claims"
            backendDetailsHref="/backend_details"
            showOfferClaims={subAgentHasPermission(
              agent,
              "manage_offer_claims"
            )}
            showSubmissions={agent.permissions.includes(
              "manage_submissions"
            )}
            showRequests={agent.permissions.includes(
              "manage_requests"
            )}
            showMessages={agent.permissions.includes(
              "manage_messages"
            )}
            showNotifications={subAgentHasPermission(
              agent,
              "manage_notifications"
            )}
            showBackendDetails={subAgentHasPermission(
              agent,
              "manage_backend_details"
            )}
          />
        </div>

        {/* Login Details */}
        {agent.permissions.includes("manage_submissions") && (
          <div className="flex w-full min-w-0 justify-center">
            <Link
              href="/sub-agent/login-details"
              className="btn-primary inline-flex max-w-full items-center gap-2 px-5"
            >
              🔐 Login Details
            </Link>
          </div>
        )}

        {/* Recent Tables */}
        <div className="grid w-full min-w-0 max-w-full grid-cols-1 gap-6 md:grid-cols-2">
          {agent.permissions.includes("manage_submissions") && (
            <section className="w-full min-w-0 max-w-full overflow-hidden">
              <h2 className="mb-3 text-lg font-semibold text-gray-200">
                Recent Submissions
              </h2>

              <div className="w-full min-w-0 max-w-full overflow-x-auto">
                <div className="w-full min-w-0 max-w-full">
                  <DashboardRecentSubmissions
                    submissions={recentSubmissions ?? []}
                  />
                </div>
              </div>
            </section>
          )}

          {agent.permissions.includes("manage_requests") && (
            <section className="w-full min-w-0 max-w-full overflow-hidden">
              <h2 className="mb-3 text-lg font-semibold text-gray-200">
                Recent Requests
              </h2>

              <div className="w-full min-w-0 max-w-full overflow-x-auto">
                <div className="w-full min-w-0 max-w-full">
                  <DashboardCashoutRequests
                    requests={recentRequests ?? []}
                  />
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Agent Information */}
        <section className="card w-full min-w-0 max-w-full space-y-5 overflow-hidden p-5">
          <div className="min-w-0">
            <p className="label-text">Status</p>

            <p
              className={
                agent.enabled
                  ? "text-ocean-400"
                  : "text-red-400"
              }
            >
              {agent.enabled ? "Active" : "Disabled"}
            </p>
          </div>

          {agent.description && (
            <div className="min-w-0">
              <p className="label-text">Description</p>

              <p className="break-words text-sm text-gray-300">
                {agent.description}
              </p>
            </div>
          )}

          {agent.instructions && (
            <div className="min-w-0">
              <p className="label-text">Your instructions</p>

              <p className="whitespace-pre-wrap break-words text-sm text-gray-300">
                {agent.instructions}
              </p>
            </div>
          )}

          <div className="min-w-0">
            <p className="label-text">Assigned permissions</p>

            {agent.permissions.length === 0 ? (
              <p className="text-sm text-gray-500">
                No work permissions assigned yet. You can still view
                your account and notifications.
              </p>
            ) : (
              <ul className="flex min-w-0 flex-wrap gap-2">
                {SUB_AGENT_PERMISSIONS.filter((p) =>
                  agent.permissions.includes(p)
                ).map((p) => (
                  <li
                    key={p}
                    className="max-w-full rounded-full bg-ocean-500/15 px-3 py-1 text-xs text-ocean-400"
                  >
                    {PERMISSION_LABELS[p] ?? p}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Logout */}
        <div className="flex w-full min-w-0 justify-end">
          <SubAgentLogoutButton />
        </div>
      </div>
    </main>
  );
}