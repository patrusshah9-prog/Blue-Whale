"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import StatusBadge from "@/components/StatusBadge";
import { LoadingSpinner } from "@/components/Feedback";
import type { Profile, Submission, CustomerRequest, AppNotification } from "@/types/database";

export default function AdminCustomersPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [emails, setEmails] = useState<Record<string, string | null>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Profile | null>(null);
  const [detail, setDetail] = useState<{
    submissions: Submission[];
    requests: CustomerRequest[];
    notifications: AppNotification[];
  } | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [{ data }, emailResponse] = await Promise.all([
  supabase
    .from("profiles")
    .select("*")
    .eq("role", "customer")
    .order("created_at", { ascending: false }),
  fetch("/api/admin/customers"),
]);
const {
  data: { user },
} = await supabase.auth.getUser();

if (user) {
  const { data: profileData } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  setIsAdmin(profileData?.role === "admin");
}
setCustomers((data as Profile[]) ?? []);

if (emailResponse.ok) {
  const emailData = await emailResponse.json();
  setEmails(emailData.emails ?? {});
}
      setLoading(false);
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.username.toLowerCase().includes(q) || (c.display_name ?? "").toLowerCase().includes(q)
    );
  }, [customers, search]);

  function downloadCustomers() {
  if (!isAdmin) return;

  const headers = ["Username", "Display Name", "Email", "Joined"];

  const rows = customers.map((c) => [
    c.username,
    c.display_name ?? "",
    emails[c.user_id] ?? "",
    new Date(c.created_at).toLocaleDateString(),
  ]);

  const csv = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}
  
  async function openDetail(c: Profile) {
    setSelected(c);
    const [{ data: subs }, { data: reqs }, { data: notifs }] = await Promise.all([
      supabase.from("submissions").select("*").eq("user_id", c.user_id).order("created_at", { ascending: false }),
      supabase.from("requests").select("*").eq("user_id", c.user_id).order("created_at", { ascending: false }),
      supabase.from("notifications").select("*").eq("user_id", c.user_id).order("created_at", { ascending: false }),
    ]);
    setDetail({
      submissions: (subs as Submission[]) ?? [],
      requests: (reqs as CustomerRequest[]) ?? [],
      notifications: (notifs as AppNotification[]) ?? [],
    });
  }

  if (loading) return <LoadingSpinner label="Loading customers…" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
  <h1 className="text-2xl font-bold text-white">Customers</h1>

  {isAdmin && (
    <button
      onClick={downloadCustomers}
      className="btn-primary"
    >
      ⬇️ Download Customers
    </button>
  )}
</div>

      <input
        className="input-field max-w-xs"
        placeholder="Search customers…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <AdminTable<Profile>
        rows={filtered}
        emptyMessage="No customers found."
        columns={[
          { header: "Username", render: (c) => c.username },
          { header: "Display name", render: (c) => c.display_name ?? "—" },
          { header: "Email", render: (c) => emails[c.user_id] ?? "—" },
          { header: "Joined", render: (c) => new Date(c.created_at).toLocaleDateString() },
          { header: "", render: (c) => <button onClick={() => openDetail(c)} className="text-accent-400 hover:underline">View</button> },
        ]}
      />

      <Modal open={!!selected} onClose={() => { setSelected(null); setDetail(null); }} title={selected?.username ?? ""}>
        {selected && detail && (
          <div className="space-y-5">
            <div className="text-sm text-gray-400">
              Joined {new Date(selected.created_at).toLocaleDateString()}
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-gray-200">Submissions ({detail.submissions.length})</h3>
              <div className="space-y-1">
                {detail.submissions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-sm">
                    <span className="font-mono text-accent-400">{s.reference_number}</span>
                    <StatusBadge status={s.status} />
                  </div>
                ))}
                {detail.submissions.length === 0 && <p className="text-sm text-gray-500">None</p>}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-gray-200">Requests ({detail.requests.length})</h3>
              <div className="space-y-1">
                {detail.requests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-sm">
                    <span className="font-mono text-accent-400">{r.reference_number}</span>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
                {detail.requests.length === 0 && <p className="text-sm text-gray-500">None</p>}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-gray-200">Notifications ({detail.notifications.length})</h3>
              <div className="space-y-1">
                {detail.notifications.slice(0, 5).map((n) => (
                  <p key={n.id} className="text-sm text-gray-400">{n.title}</p>
                ))}
                {detail.notifications.length === 0 && <p className="text-sm text-gray-500">None</p>}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
