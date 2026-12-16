import { createClient } from "@/lib/supabase/server";
import AdminTable from "@/components/AdminTable";
import type { AuditLog } from "@/types/database";

export default async function AdminAuditLogsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  const logs = (data as AuditLog[]) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Audit Logs</h1>
      <p className="text-sm text-gray-500">
        Automatic record of admin/sub-agent changes to products, payment methods, offers,
        sub-agents, and submission/request status. Read-only — written directly by the
        database, never by client code, so it can't be tampered with from the browser.
      </p>

      <AdminTable<AuditLog>
        rows={logs}
        emptyMessage="No audit events yet."
        columns={[
          { header: "When", render: (l) => new Date(l.created_at).toLocaleString() },
          { header: "Actor role", render: (l) => l.actor_role ?? "—" },
          { header: "Action", render: (l) => <span className="capitalize">{l.action}</span> },
          { header: "Entity", render: (l) => l.entity },
          { header: "Entity ID", render: (l) => <span className="font-mono text-xs">{l.entity_id ?? "—"}</span> },
        ]}
      />
    </div>
  );
}
