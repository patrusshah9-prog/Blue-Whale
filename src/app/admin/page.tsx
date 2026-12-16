import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AdminNotificationBadge from "@/components/AdminNotificationBadge";
import { getCurrentProfile } from "@/lib/supabase/authz";
import SubmissionsRequestsQuickLinks from "@/components/SubmissionsRequestsQuickLinks";
import DashboardRecentSubmissions from "@/components/DashboardRecentSubmissions";
import DashboardCashoutRequests from "@/components/DashboardCashoutRequests";

async function getCount(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: string,
  match?: Record<string, unknown>
) {
  let query = supabase
    .from(table)
    .select("*", {
      count: "exact",
      head: true,
    });

  if (match) {
    for (const [k, v] of Object.entries(match)) {
      query = query.eq(k, v);
    }
  }

  const { count } = await query;

  return count ?? 0;
}

export default async function AdminDashboard() {
  const supabase = await createClient();
  const admin = await getCurrentProfile();

  const [
    totalCustomers,
    totalProducts,
    totalSubmissions,
    pendingSubmissions,
    totalRequests,
    pendingRequests,
    dashboardTotals,
  ] = await Promise.all([
    getCount(supabase, "profiles", {
      role: "customer",
    }),

    getCount(supabase, "products"),

    getCount(supabase, "submissions"),

    getCount(supabase, "submissions", {
      status: "pending",
    }),

    getCount(supabase, "requests"),

    getCount(supabase, "requests", {
      status: "pending",
    }),

    supabase
      .from("dashboard_totals")
      .select(
        "approved_submissions_total, completed_cashouts_total"
      )
      .eq("id", 1)
      .single(),
  ]);

  const approvedSubmissionsTotal =
    Number(
      dashboardTotals.data
        ?.approved_submissions_total
    ) || 0;

  const completedCashoutsTotal =
    Number(
      dashboardTotals.data
        ?.completed_cashouts_total
    ) || 0;

  const { data: recentSubmissions } =
    await supabase
      .from("submissions")
      .select(
        "id, reference_number, username, amount_paid, status, created_at, admin_response"
      )
      .order("created_at", {
        ascending: false,
      })
      .limit(5);

  const { data: recentRequests } =
    await supabase
      .from("requests")
      .select(
        "id, reference_number, username, amount, status, created_at, admin_response"
      )
      .order("created_at", {
        ascending: false,
      })
      .limit(5);

  const stats = [
    {
      label: "Total customers",
      value: totalCustomers,
    },
    {
      label: "Total platforms",
      value: totalProducts,
    },
    {
      label: "Total submissions",
      value: totalSubmissions,
    },
    {
      label: "Pending submissions",
      value: pendingSubmissions,
    },
    {
      label: "Total requests",
      value: totalRequests,
    },
    {
      label: "Pending requests",
      value: pendingRequests,
    },
    {
      label: "Total Amount",
      value: `Rs ${approvedSubmissionsTotal.toLocaleString()}`,
    },
    {
      label: "Completed cashouts",
      value: `Rs ${completedCashoutsTotal.toLocaleString()}`,
    },
  ];

  return (
    <div className="w-full min-w-0 overflow-x-hidden space-y-8">
      <div className="flex min-w-0 items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Dashboard
        </h1>

        <AdminNotificationBadge />
      </div>

      <div className="min-w-0">
        <SubmissionsRequestsQuickLinks
          submissionsHref="/admin/submissions"
          requestsHref="/admin/requests"
          messagesHref="/admin/messages"
          notificationsHref="/admin/notifications"
          offerClaimsHref="/admin/offer-claims"
          backendDetailsHref="/backend_details"
          showMessages
          showNotifications
          showOfferClaims
          showBackendDetails
        />
      </div>

      <div className="flex justify-center">
        <Link
          href="/admin/login-details"
          className="btn-primary inline-flex items-center gap-2 px-5"
        >
          🔐 Login Details
        </Link>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="card min-w-0 p-5"
          >
            <p className="text-2xl font-bold text-white">
              {s.value}
            </p>

            <p className="mt-1 text-sm text-gray-400">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      <div className="grid min-w-0 gap-6 md:grid-cols-2">
        <section className="min-w-0 overflow-hidden">
          <h2 className="mb-3 text-lg font-semibold text-gray-200">
            Recent Deposits
          </h2>

          <div className="min-w-0 max-w-full overflow-x-auto overscroll-x-contain">
            <DashboardRecentSubmissions
              submissions={
                recentSubmissions ?? []
              }
            />
          </div>
        </section>

        <section className="min-w-0 overflow-hidden">
          <h2 className="mb-3 text-lg font-semibold text-gray-200">
            Cashout Requests
          </h2>

          <div className="min-w-0 max-w-full overflow-x-auto overscroll-x-contain">
            <DashboardCashoutRequests
              requests={
                recentRequests ?? []
              }
            />
          </div>
        </section>
      </div>
    </div>
  );
}
