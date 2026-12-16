"use client";

import Link from "next/link";
import AdminTable from "@/components/AdminTable";
import StatusBadge from "@/components/StatusBadge";
import type { SubmissionStatus } from "@/types/database";

type SubmissionRow = {
  id: string;
  reference_number: string;
  username: string;
  amount_paid: number;
  status: SubmissionStatus;
  created_at: string;
  admin_response?: string | null;
};

type Props = {
  submissions: SubmissionRow[];
};

export default function DashboardRecentSubmissions({
  submissions,
}: Props) {
  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <div className="min-w-0">
        <AdminTable<SubmissionRow>
          rows={submissions}
          emptyMessage="No deposits yet."
          columns={[
            {
              header: "Reference",
              render: (s) => (
                <span className="font-mono text-accent-400">
                  {s.reference_number}
                </span>
              ),
            },
            {
              header: "Customer",
              render: (s) => s.username,
            },
            {
              header: "Amount",
              render: (s) => s.amount_paid,
            },
            {
              header: "Status",
              render: (s) => (
                <StatusBadge status={s.status} />
              ),
            },
            {
              header: "Date",
              render: (s) =>
                new Date(s.created_at).toLocaleDateString("en-US")
            },
            {
              header: "",
              render: () => (
                <Link
                  href="/sub-agent/submissions"
                  className="text-accent-400 hover:underline"
                >
                  Open
                </Link>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}