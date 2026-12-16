"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function DashboardTotalsSettings() {
  const supabase = createClient();

  const [submissionsTotal, setSubmissionsTotal] = useState(0);
  const [cashoutsTotal, setCashoutsTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function loadTotals() {
    const { data, error } = await supabase
      .from("dashboard_totals")
      .select(
        "approved_submissions_total, completed_cashouts_total"
      )
      .eq("id", 1)
      .single();

    if (!error && data) {
      setSubmissionsTotal(
        Number(data.approved_submissions_total) || 0
      );

      setCashoutsTotal(
        Number(data.completed_cashouts_total) || 0
      );
    }

    setLoading(false);
  }

  useEffect(() => {
    loadTotals();
  }, []);

  async function resetTotal(type: string) {
    const confirmed = window.confirm(
      "Are you sure you want to reset this total to 0?"
    );

    if (!confirmed) return;

    setResetting(type);
    setMessage("");

    const { error } = await supabase.rpc(
      "reset_dashboard_total",
      {
        p_total_type: type,
      }
    );

    if (error) {
      setMessage(error.message);
      setResetting(null);
      return;
    }

    if (type === "approved_submissions") {
      setSubmissionsTotal(0);
    }

    if (type === "completed_cashouts") {
      setCashoutsTotal(0);
    }

    setMessage("Total reset successfully.");
    setResetting(null);
  }

  if (loading) {
    return (
      <div className="card p-5">
        <p className="text-sm text-gray-400">
          Loading dashboard totals...
        </p>
      </div>
    );
  }

  return (
    <div className="card space-y-5 p-5">
      <div>
        <h2 className="text-lg font-bold text-white">
          Dashboard Totals
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          These totals automatically increase when transactions are
          approved or completed. Only the Admin can reset them.
        </p>
      </div>

      <div className="rounded-xl border border-base-700 bg-base-950/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-gray-200">
              Approved Submissions
            </p>

            <p className="mt-1 text-2xl font-bold text-accent-400">
              Rs {submissionsTotal.toLocaleString()}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              resetTotal("approved_submissions")
            }
            disabled={resetting !== null}
            className="btn-secondary shrink-0 px-4 text-xs"
          >
            {resetting === "approved_submissions"
              ? "Resetting..."
              : "Reset to 0"}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-base-700 bg-base-950/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-gray-200">
              Completed Cashouts
            </p>

            <p className="mt-1 text-2xl font-bold text-accent-400">
              Rs {cashoutsTotal.toLocaleString()}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              resetTotal("completed_cashouts")
            }
            disabled={resetting !== null}
            className="btn-secondary shrink-0 px-4 text-xs"
          >
            {resetting === "completed_cashouts"
              ? "Resetting..."
              : "Reset to 0"}
          </button>
        </div>
      </div>

      {message && (
        <p className="text-sm text-ocean-400">
          {message}
        </p>
      )}
    </div>
  );
}