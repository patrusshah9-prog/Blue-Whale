"use client";

import Link from "next/link";
import AdminTable from "@/components/AdminTable";
import StatusBadge from "@/components/StatusBadge";
import type { RequestStatus } from "@/types/database";

type RequestRow = {
  id: string;
  reference_number: string;
  username: string;
  amount: number;
  status: RequestStatus;
  created_at: string;
  admin_response?: string | null;
};

type Props = {
  requests: RequestRow[];
};

export default function DashboardCashoutRequests({
  requests,
}: Props) {
  return (
    <AdminTable<RequestRow>
      rows={requests}
      emptyMessage="No requests yet."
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
          render: (r) => r.amount,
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
            new Date(r.created_at).toLocaleDateString("en-US")
        },
        {
          header: "",
          render: () => (
            <Link
              href="/admin/requests"
              className="text-accent-400 hover:underline"
            >
              Open
            </Link>
          ),
        },
      ]}
    />
  );
}
