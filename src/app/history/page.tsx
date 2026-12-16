"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getScreenshotSignedUrl } from "@/lib/supabase/signedUrl";
import { LoadingSpinner, EmptyState } from "@/components/Feedback";
import StatusBadge from "@/components/StatusBadge";
import type {
  Submission,
  SubmissionItem,
  CustomerRequest,
  PaymentMethod,
  RequestMethod,
} from "@/types/database";
type SubmissionWithItems = Submission & {
  items: SubmissionItem[];
  paymentMethodName?: string;
};
type RequestWithMethod = CustomerRequest & {
  methodName?: string;
};
export default function HistoryPage() {
  const supabase = createClient();
  const [tab, setTab] = useState<"submissions" | "requests">("submissions");
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState<SubmissionWithItems[]>([]);
  const [requests, setRequests] = useState<RequestWithMethod[]>([]);
  const [screenshotUrls, setScreenshotUrls] = useState<Record<string, string>>(
    {}
  );
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    async function loadHistory(userId: string) {
      const { data: subs } = await supabase
        .from("submissions")
        .select(
          "id, user_id, created_at, reference_number, status, payment_method_id, amount_paid, transaction_reference, note, admin_response, screenshot_url"
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      const { data: items } = await supabase
        .from("submission_items")
        .select("submission_id, product_name_snapshot")
        .in(
          "submission_id",
          (subs ?? []).map((s: any) => s.id) as string[]
        );
      const { data: methods } = await supabase
        .from("payment_methods")
        .select("id, name");
      const merged: SubmissionWithItems[] = ((subs as Submission[]) ?? []).map(
        (s) => ({
          ...s,
          items: ((items as SubmissionItem[]) ?? []).filter(
            (i) => i.submission_id === s.id
          ),
          paymentMethodName: ((methods as PaymentMethod[]) ?? []).find(
            (m) => m.id === s.payment_method_id
          )?.name,
        })
      );
      setSubmissions(merged);
      const { data: reqs } = await supabase
        .from("requests")
        .select(
          "id, user_id, created_at, reference_number, status, amount, request_method_id, account_details, message, admin_response"
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      const { data: reqMethods } = await supabase
        .from("request_methods")
        .select("id, name");
      const mergedReqs: RequestWithMethod[] = (
        (reqs as CustomerRequest[]) ?? []
      ).map((r) => ({
        ...r,
        methodName: ((reqMethods as RequestMethod[]) ?? []).find(
          (m) => m.id === r.request_method_id
        )?.name,
      }));
      setRequests(mergedReqs);
    }
    async function setup() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      await loadHistory(user.id);
      setLoading(false);
      channel = supabase
        .channel(`history-${user.id}-${Date.now()}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "submissions",
            filter: `user_id=eq.${user.id}`,
          },
          async () => {
            await loadHistory(user.id);
          }
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "requests",
            filter: `user_id=eq.${user.id}`,
          },
          async () => {
            await loadHistory(user.id);
          }
        )
        .subscribe();
    }
    setup();
    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function viewScreenshot(id: string, path: string) {
    if (screenshotUrls[id]) return;
    const url = await getScreenshotSignedUrl(path);
    if (url) {
      setScreenshotUrls((prev) => ({
        ...prev,
        [id]: url,
      }));
    }
  }
  if (loading) {
    return <LoadingSpinner label="Loading history…" />;
  }
  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <h1 className="text-2xl font-bold text-white">History</h1>
      <div className="flex gap-2">
        <button
          onClick={() => setTab("submissions")}
          className={
            tab === "submissions"
              ? "btn-primary text-sm"
              : "btn-secondary text-sm"
          }
        >
          Submissions
        </button>
        <button
          onClick={() => setTab("requests")}
          className={
            tab === "requests"
              ? "btn-primary text-sm"
              : "btn-secondary text-sm"
          }
        >
          Requests
        </button>
      </div>
      {tab === "submissions" &&
        (submissions.length === 0 ? (
          <EmptyState title="No submissions yet" />
        ) : (
          <div className="space-y-3">
            {submissions.map((s) => (
              <div key={s.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm text-accent-400">
                    {s.reference_number}
                  </p>
                  <StatusBadge status={s.status} />
                </div>
                <p className="mt-2 text-sm text-gray-300">
                  Products:{" "}
                  {s.items
                    .map((i) => i.product_name_snapshot)
                    .join(", ") || "—"}
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Amount paid: {s.amount_paid} ·{" "}
                  {s.paymentMethodName ?? "Payment method removed"}
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Transaction ref: {s.transaction_reference}
                </p>
                {s.note && (
                  <p className="mt-1 text-sm text-gray-500">
                    Note: {s.note}
                  </p>
                )}
                {s.admin_response && (
                  <p className="mt-1 text-sm text-accent-400">
                    Admin: {s.admin_response}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-600">
                  {new Date(s.created_at).toLocaleString()}
                </p>
                {s.screenshot_url && (
                  <div className="mt-2">
                    {screenshotUrls[s.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={screenshotUrls[s.id]}
                        alt="Payment screenshot"
                        className="max-h-48 rounded-lg border border-base-600"
                      />
                    ) : (
                      <button
                        onClick={() =>
                          viewScreenshot(s.id, s.screenshot_url!)
                        }
                        className="text-xs text-accent-400 hover:underline"
                      >
                        View screenshot
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      {tab === "requests" &&
        (requests.length === 0 ? (
          <EmptyState title="No requests yet" />
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm text-accent-400">
                    {r.reference_number}
                  </p>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-2 text-sm text-gray-300">
                  Amount: {r.amount} ·{" "}
                  {r.methodName ?? "Method removed"}
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Details: {r.account_details}
                </p>
                {r.message && (
                  <p className="mt-1 text-sm text-gray-500">
                    Note: {r.message}
                  </p>
                )}
                {r.admin_response && (
                  <p className="mt-1 text-sm text-accent-400">
                    Admin: {r.admin_response}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-600">
                  {new Date(r.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}