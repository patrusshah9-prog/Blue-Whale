"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import { LoadingSpinner, ErrorState } from "@/components/Feedback";
import type { RequestMethod } from "@/types/database";

const emptyForm = { id: "", name: "", instructions: "", enabled: true, display_order: 0 };

export default function AdminRequestMethodsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<RequestMethod[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("request_methods").select("*").order("display_order");
    setMethods((data as RequestMethod[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAdd() {
    setForm({ ...emptyForm, display_order: methods.length });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(m: RequestMethod) {
    setForm({ id: m.id, name: m.name, instructions: m.instructions ?? "", enabled: m.enabled, display_order: m.display_order });
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name,
      instructions: form.instructions || null,
      enabled: form.enabled,
      display_order: form.display_order,
    };
    const { error } = form.id
      ? await supabase.from("request_methods").update(payload).eq("id", form.id)
      : await supabase.from("request_methods").insert(payload);
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setModalOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this request method?")) return;
    await supabase.from("request_methods").delete().eq("id", id);
    load();
  }

  async function toggleEnabled(m: RequestMethod) {
    await supabase.from("request_methods").update({ enabled: !m.enabled }).eq("id", m.id);
    load();
  }

  async function move(m: RequestMethod, direction: -1 | 1) {
    const sorted = [...methods].sort((a, b) => a.display_order - b.display_order);
    const idx = sorted.findIndex((x) => x.id === m.id);
    const swapWith = sorted[idx + direction];
    if (!swapWith) return;
    await Promise.all([
      supabase.from("request_methods").update({ display_order: swapWith.display_order }).eq("id", m.id),
      supabase.from("request_methods").update({ display_order: m.display_order }).eq("id", swapWith.id),
    ]);
    load();
  }

  if (loading) return <LoadingSpinner label="Loading request methods…" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Request Methods</h1>
        <button onClick={openAdd} className="btn-primary">+ Add method</button>
      </div>

      <AdminTable<RequestMethod>
        rows={methods}
        emptyMessage="No request methods yet."
        columns={[
          { header: "Name", render: (m) => m.name },
          { header: "Instructions", render: (m) => m.instructions ?? "—" },
          {
            header: "Enabled",
            render: (m) => (
              <button onClick={() => toggleEnabled(m)} className={m.enabled ? "text-green-400" : "text-gray-500"}>
                {m.enabled ? "Enabled" : "Disabled"}
              </button>
            ),
          },
          {
            header: "Order",
            render: (m) => (
              <div className="flex gap-1">
                <button onClick={() => move(m, -1)} className="text-gray-400 hover:text-white">↑</button>
                <button onClick={() => move(m, 1)} className="text-gray-400 hover:text-white">↓</button>
              </div>
            ),
          },
          {
            header: "Actions",
            render: (m) => (
              <div className="flex gap-3">
                <button onClick={() => openEdit(m)} className="text-accent-400 hover:underline">Edit</button>
                <button onClick={() => handleDelete(m.id)} className="text-red-400 hover:underline">Delete</button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? "Edit request method" : "Add request method"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Name</label>
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label-text">Instructions</label>
            <textarea rows={3} className="input-field" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
            Enabled
          </label>
          {error && <ErrorState message={error} />}
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? "Saving…" : "Save method"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
