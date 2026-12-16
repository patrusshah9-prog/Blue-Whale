"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useNotifications } from "@/components/notifications/NotificationProvider";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import StatusBadge from "@/components/StatusBadge";
import { LoadingSpinner, ErrorState } from "@/components/Feedback";
import ImageUpload from "@/components/ImageUpload";
import type {
  CustomerRequest,
  RequestMethod,
  RequestStatus,
} from "@/types/database";

type Row = CustomerRequest & {
  methodName?: string;
  completion_screenshot_url?: string | null;
};

export default function RequestsManager() {
  const supabase = createClient();
  const { markCategoryRead } = useNotifications();

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selected, setSelected] = useState<Row | null>(null);
  const [status, setStatus] = useState<RequestStatus>("pending");
  const [adminResponse, setAdminResponse] = useState("");

  const [completionScreenshotUrl, setCompletionScreenshotUrl] =
    useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);

    const { data: reqs } = await supabase
      .from("requests")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: methods } = await supabase
      .from("request_methods")
      .select("*");

    const merged: Row[] = ((reqs as CustomerRequest[]) ?? []).map((r) => ({
      ...r,
      methodName: ((methods as RequestMethod[]) ?? []).find(
        (m) => m.id === r.request_method_id
      )?.name,
      completion_screenshot_url:
        (r as CustomerRequest & {
          completion_screenshot_url?: string | null;
        }).completion_screenshot_url ?? null,
    }));

    setRows(merged);
    setLoading(false);
  }

  useEffect(() => {
    load();
    markCategoryRead("requests");

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const matchesStatus =
        statusFilter === "all" || r.status === statusFilter;

      const q = search.toLowerCase();

      const matchesSearch =
        !q ||
        r.reference_number.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [rows, search, statusFilter]);

  function openDetail(row: Row) {
    setSelected(row);
    setStatus(row.status);
    setAdminResponse(row.admin_response ?? "");
    setCompletionScreenshotUrl(
      row.completion_screenshot_url ?? null
    );
    setError(null);
  }

  async function handleSave() {
    if (!selected) return;

    setSaving(true);
    setError(null);

    const previousStatus = selected.status;

    let responseToSave = adminResponse.trim();

    if (
      status === "approved" &&
      previousStatus !== "approved" &&
      !responseToSave
    ) {
      responseToSave =
        "Your winning amount will be sent to your provided tag/account once the cashout is completed. Please wait for the completion notification.";
    }

    const { error } = await supabase
      .from("requests")
      .update({
        status,
        admin_response: responseToSave || null,
        completion_screenshot_url:
          status === "completed"
            ? completionScreenshotUrl || null
            : null,
      })
      .eq("id", selected.id);

    if (error) {
      setSaving(false);
      setError(error.message);
      return;
    }

    /*
     * Approval notification
     */
    if (
      status === "approved" &&
      previousStatus !== "approved"
    ) {
      const { error: notificationError } = await supabase
        .from("notifications")
        .insert({
          user_id: selected.user_id,
          title: "Cashout Approved ✅",
          message:
            "Your winning amount will be sent to your provided tag/account once the cashout is completed. Please wait for the completion notification.",
        });

      if (notificationError) {
        console.error(
          "Approval notification failed:",
          notificationError
        );
      }
    }

    /*
     * Completion notification
     */
    if (
      status === "completed" &&
      previousStatus !== "completed"
    ) {
      let completionMessage =
        "Your winning amount has been sent to your provided tag/account.";

      if (completionScreenshotUrl) {
        completionMessage +=
          " Payment proof is attached below.";
      }

      const { error: notificationError } = await supabase
  .from("notifications")
  .insert({
    user_id: selected.user_id,
    title: "Cashout Completed 🎉",
    message: completionMessage,
    image_url: completionScreenshotUrl || null,
  });

      if (notificationError) {
        console.error(
          "Completion notification failed:",
          notificationError
        );
      }
    }

    setSaving(false);
    setSelected(null);

    await load();
  }

  if (loading) {
    return <LoadingSpinner label="Loading requests…" />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">
        Requests
      </h1>

      <div className="flex flex-wrap gap-3">
        <input
          className="input-field max-w-xs"
          placeholder="Search reference, username…"
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
        />

        <select
          className="input-field max-w-[160px]"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value)
          }
        >
          <option value="all">
            All statuses
          </option>
          <option value="pending">
            Pending
          </option>
          <option value="approved">
            Approved
          </option>
          <option value="rejected">
            Rejected
          </option>
          <option value="completed">
            Completed
          </option>
        </select>
      </div>

      <AdminTable<Row>
        rows={filtered}
        emptyMessage="No requests found."
        columns={[
          {
            header: "Reference",
            render: (r) => (
              <span className="font-mono text-accent-400">
                {r.reference_number}
              </span>
            ),
          },
          {
            header: "Customer",
            render: (r) => r.username,
          },
          {
            header: "Amount",
            render: (r) => `$${r.amount}`,
          },
          {
            header: "Tip",
            render: (r) => `$${r.tip ?? 0}`,
          },
          {
            header: "Method",
            render: (r) =>
              r.methodName ?? "—",
          },
          {
            header: "Status",
            render: (r) => (
              <StatusBadge status={r.status} />
            ),
          },
          {
            header: "Date",
            render: (r) =>
              new Date(
                r.created_at
              ).toLocaleDateString(),
          },
          {
            header: "",
            render: (r) => (
              <button
                onClick={() =>
                  openDetail(r)
                }
                className="text-accent-400 hover:underline"
              >
                Open
              </button>
            ),
          },
        ]}
      />

      <Modal
        open={!!selected}
        onClose={() =>
          setSelected(null)
        }
        title={`Request ${
          selected?.reference_number ?? ""
        }`}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-500">
                  Customer
                </p>
                <p className="text-gray-200">
                  {selected.username}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Amount
                </p>
                <p className="text-gray-200">
                  ${selected.amount}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Tip
                </p>
                <p className="text-gray-200">
                  ${selected.tip ?? 0}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Method
                </p>
                <p className="text-gray-200">
                  {selected.methodName ??
                    "—"}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Account/tag/details
                </p>
                <p className="text-gray-200">
                  {selected.account_details}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Date
                </p>
                <p className="text-gray-200">
                  {new Date(
                    selected.created_at
                  ).toLocaleString()}
                </p>
              </div>
            </div>

            {selected.message && (
              <div>
                <p className="text-sm text-gray-500">
                  Game Details
                </p>

                <div className="mt-1 whitespace-pre-line text-sm text-gray-200">
                  {selected.message}
                </div>
              </div>
            )}

            {selected.payment_qr_image_url && (
              <div>
                <p className="text-sm text-gray-500">
                  Payment QR
                </p>

                <a
                  href={
                    selected.payment_qr_image_url
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      selected.payment_qr_image_url
                    }
                    alt="Payment QR"
                    className="max-h-56 w-auto rounded-lg border border-base-700 bg-white p-2"
                  />
                </a>
              </div>
            )}

            <div>
              <label className="label-text">
                Status
              </label>

              <select
                className="input-field"
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target
                      .value as RequestStatus
                  )
                }
              >
                <option value="pending">
                  Pending
                </option>
                <option value="approved">
                  Approved
                </option>
                <option value="rejected">
                  Rejected
                </option>
                <option value="completed">
                  Completed
                </option>
              </select>
            </div>

            <div>
              <label className="label-text">
                Admin response
              </label>

              <textarea
                rows={3}
                className="input-field"
                placeholder="Optional message to customer"
                value={adminResponse}
                onChange={(e) =>
                  setAdminResponse(
                    e.target.value
                  )
                }
              />
            </div>

            {status === "completed" && (
              <div className="rounded-xl border border-accent-500/20 bg-accent-500/5 p-4">
                <p className="mb-3 text-sm font-semibold text-gray-200">
                  📸 Completion Payment Screenshot
                </p>

                <ImageUpload
                  bucket="request-payment-qr"
                  currentUrl={
                    completionScreenshotUrl
                  }
                  onUploaded={(url) =>
                    setCompletionScreenshotUrl(
                      url
                    )
                  }
                  label="Attach payout screenshot (Optional)"
                />

                {completionScreenshotUrl && (
                  <a
                    href={
                      completionScreenshotUrl
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-sm font-medium text-accent-400 hover:underline"
                  >
                    View attached screenshot →
                  </a>
                )}
              </div>
            )}

            {error && (
              <ErrorState message={error} />
            )}

            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary w-full"
            >
              {saving
                ? "Saving…"
                : "Save changes"}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}