"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import { LoadingSpinner, ErrorState, SuccessState } from "@/components/Feedback";
import { SUB_AGENT_PERMISSIONS, type SubAgent, type SubAgentPermission } from "@/types/database";

const PERMISSION_LABELS: Record<SubAgentPermission, string> = {
  manage_offers: "Manage Offers",
  manage_products: "Manage Platforms",
  manage_games: "Manage Games",
  manage_requests: "Manage Requests",
  manage_notifications: "Manage Notifications",
  manage_messages: "Manage Messages",
  manage_submissions: "Manage Submissions",
  manage_offer_claims: "Manage Special Offers",
  manage_payment_methods: "Manage Payment Methods",
  manage_backend_details: "Manage Backend Details",
};

const emptyForm = {
  id: "",
  name: "",
  description: "",
  instructions: "",
  email: "",
  password: "",
  enabled: true,
  permissions: [] as SubAgentPermission[],
};

const emptyPasswordForm = { id: "", password: "" };

export default function AdminSubAgentsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [agents, setAgents] = useState<SubAgent[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("sub_agents").select("*").order("created_at", { ascending: false });
    setAgents((data as SubAgent[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAdd() {
    setForm(emptyForm);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(a: SubAgent) {
    setForm({
      id: a.id,
      name: a.name,
      description: a.description ?? "",
      instructions: a.instructions ?? "",
      email: a.email ?? "",
      password: "",
      enabled: a.enabled,
      permissions: a.permissions,
    });
    setError(null);
    setModalOpen(true);
  }

  function togglePermission(p: SubAgentPermission) {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(p)
        ? prev.permissions.filter((x) => x !== p)
        : [...prev.permissions, p],
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    if (form.id) {
      // Editing name/description/instructions/enabled/permissions is a
      // plain table update, protected by the existing admin-only RLS
      // policy — no service-role access needed for this part.
      const { error } = await supabase
        .from("sub_agents")
        .update({
          name: form.name,
          description: form.description || null,
          instructions: form.instructions || null,
          enabled: form.enabled,
          permissions: form.permissions,
        })
        .eq("id", form.id);

      setSaving(false);
      if (error) {
        setError(error.message);
        return;
      }
      setModalOpen(false);
      load();
      return;
    }

    // Creating a sub-agent requires a real Supabase Auth account, which
    // can only be created server-side with the service-role key — done
    // via this API route, never directly from the browser.
    const res = await fetch("/api/admin/sub-agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        description: form.description,
        instructions: form.instructions,
        email: form.email,
        password: form.password,
        enabled: form.enabled,
        permissions: form.permissions,
      }),
    });

    const json = await res.json().catch(() => ({ error: `Server returned an unexpected response (status ${res.status}).` }));
    setSaving(false);

    if (!res.ok) {
      setError(json.error ?? "Could not create sub-agent.");
      return;
    }

    setModalOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this sub-agent? This also removes their login account and cannot be undone.")) return;

    const res = await fetch(`/api/admin/sub-agents/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      alert(json.error ?? "Could not delete sub-agent.");
      return;
    }
    load();
  }

  async function toggleEnabled(a: SubAgent) {
    await supabase.from("sub_agents").update({ enabled: !a.enabled }).eq("id", a.id);
    load();
  }

  function openPasswordReset(a: SubAgent) {
    setPasswordForm({ id: a.id, password: "" });
    setPasswordError(null);
    setPasswordSuccess(false);
    setPasswordModalOpen(true);
  }

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    setResettingPassword(true);
    setPasswordError(null);
    setPasswordSuccess(false);

    const res = await fetch(`/api/admin/sub-agents/${passwordForm.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: passwordForm.password }),
    });

    const json = await res
      .json()
      .catch(() => ({ error: `Server returned an unexpected response (status ${res.status}).` }));
    setResettingPassword(false);

    if (!res.ok) {
      setPasswordError(json.error ?? "Could not reset password.");
      return;
    }

    setPasswordSuccess(true);
  }

  if (loading) return <LoadingSpinner label="Loading sub-agents…" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Sub Agents</h1>
        <button onClick={openAdd} className="btn-primary">+ Add sub-agent</button>
      </div>

      <p className="text-sm text-gray-500">
        Sub-agents are real, separately authenticated work-only accounts. Permissions are
        enforced by the database (RLS), not just hidden in the UI. No AI provider is
        connected — "instructions" are stored but never sent anywhere or executed.
      </p>

      <AdminTable<SubAgent>
        rows={agents}
        emptyMessage="No sub-agents yet. Add your first one."
        columns={[
          { header: "Name", render: (a) => a.name },
          { header: "Login email", render: (a) => a.email ?? "—" },
          {
            header: "Permissions",
            render: (a) =>
              a.permissions.length === 0 ? (
                <span className="text-gray-600">None</span>
              ) : (
                <span className="text-xs text-ocean-400">
                  {a.permissions.map((p) => PERMISSION_LABELS[p] ?? p).join(", ")}
                </span>
              ),
          },
          {
            header: "Enabled",
            render: (a) => (
              <button onClick={() => toggleEnabled(a)} className={a.enabled ? "text-ocean-400" : "text-gray-500"}>
                {a.enabled ? "Enabled" : "Disabled"}
              </button>
            ),
          },
          {
            header: "Actions",
            render: (a) => (
              <div className="flex flex-wrap gap-3">
                <button onClick={() => openEdit(a)} className="text-accent-400 hover:underline">Edit</button>
                <button onClick={() => openPasswordReset(a)} className="text-accent-400 hover:underline">Reset password</button>
                <button onClick={() => handleDelete(a.id)} className="text-red-400 hover:underline">Delete</button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? "Edit sub-agent" : "Add sub-agent"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Name</label>
            <input
              required
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Description / purpose</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Instructions / system prompt</label>
            <textarea
              rows={4}
              className="input-field"
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            />
          </div>

          {!form.id && (
            <>
              <div>
                <label className="label-text">Login email</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Initial password</label>
                <div className="relative">
  <input
    type={showPassword ? "text" : "password"}
    required
    minLength={8}
    className="input-field pr-12"
    value={form.password}
    onChange={(e) => setForm({ ...form, password: e.target.value })}
  />

  <button
    type="button"
    onClick={() => setShowPassword((current) => !current)}
    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
    aria-label={showPassword ? "Hide password" : "Show password"}
  >
    {showPassword ? "🙈" : "👁️"}
  </button>
</div>
                <p className="mt-1 text-xs text-gray-500">At least 8 characters. The sub-agent can't change this themselves — use "Reset password" later if needed.</p>
              </div>
            </>
          )}

          <div>
            <label className="label-text">Permissions</label>
            <div className="space-y-1.5 rounded-xl border border-base-600 p-3">
              {SUB_AGENT_PERMISSIONS.map((p) => (
                <label key={p} className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={form.permissions.includes(p)}
                    onChange={() => togglePermission(p)}
                  />
                  {PERMISSION_LABELS[p]}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-gray-500">
              A sub-agent can only perform actions covered by a checked permission — enforced
              by the database, not just this checklist.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
            />
            Enabled
          </label>

          {error && <ErrorState message={error} />}

          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? "Saving…" : "Save sub-agent"}
          </button>
        </form>
      </Modal>

      <Modal open={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} title="Reset sub-agent password">
        <form onSubmit={handlePasswordReset} className="space-y-4">
          <div>
            <label className="label-text">New password</label>
            <div className="relative">
  <input
    type={showPasswordForm ? "text" : "password"}
    required
    minLength={8}
    className="input-field pr-12"
    value={passwordForm.password}
    onChange={(e) =>
      setPasswordForm({
        ...passwordForm,
        password: e.target.value,
      })
    }
  />

  <button
    type="button"
    onClick={() => setShowPasswordForm((current) => !current)}
    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
    aria-label={showPasswordForm ? "Hide password" : "Show password"}
  >
    {showPasswordForm ? "🙈" : "👁️"}
  </button>
</div>
          </div>

          {passwordError && <ErrorState message={passwordError} />}
          {passwordSuccess && <SuccessState message="Password updated." />}

          <button type="submit" disabled={resettingPassword} className="btn-primary w-full">
            {resettingPassword ? "Updating…" : "Update password"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
