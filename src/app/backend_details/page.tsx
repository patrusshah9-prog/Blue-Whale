"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type BackendDetail = {
  id: string;
  platform_name: string;
  backend_id: string;
  backend_password: string;
  backend_link: string | null;
  created_at: string;
  updated_at: string;
};

const emptyForm = {
  id: "",
  platform_name: "",
  backend_id: "",
  backend_password: "",
  backend_link: "",
};

export default function BackendDetailsPage() {
  const supabase = createClient();

  const [items, setItems] = useState<BackendDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>(
    {}
  );
  const [showFormPassword, setShowFormPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);

  async function loadItems() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("backend_details")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setItems([]);
    } else {
      setItems((data as BackendDetail[]) ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAdd() {
    setForm(emptyForm);
    setShowFormPassword(false);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(item: BackendDetail) {
    setForm({
      id: item.id,
      platform_name: item.platform_name,
      backend_id: item.backend_id,
      backend_password: item.backend_password,
      backend_link: item.backend_link ?? "",
    });

    setShowFormPassword(false);
    setError(null);
    setModalOpen(true);
  }

  function togglePassword(id: string) {
    setShowPasswords((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    if (!form.platform_name.trim()) {
      setError("Platform name is required.");
      return;
    }

    if (!form.backend_id.trim()) {
      setError("Backend ID is required.");
      return;
    }

    if (!form.backend_password.trim()) {
      setError("Backend password is required.");
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      platform_name: form.platform_name.trim(),
      backend_id: form.backend_id.trim(),
      backend_password: form.backend_password,
      backend_link: form.backend_link.trim() || null,
    };

    const result = form.id
      ? await supabase
          .from("backend_details")
          .update(payload)
          .eq("id", form.id)
      : await supabase.from("backend_details").insert(payload);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setModalOpen(false);
    await loadItems();
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this backend detail?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("backend_details")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    await loadItems();
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Backend Details</h1>
          <p className="mt-1 text-sm text-gray-400">
            Manage backend login details for your platforms.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="btn-primary"
        >
          + Add Backend
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card p-6 text-sm text-gray-400">
          Loading backend details…
        </div>
      ) : items.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-gray-300">No backend details added yet.</p>

          <button
            type="button"
            onClick={openAdd}
            className="btn-primary mt-4"
          >
            + Add Backend
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-base-700">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-base-900">
                <tr className="border-b border-base-700">
                  <th className="px-4 py-3 font-semibold text-gray-300">
                    Platform Name
                  </th>
                  <th className="px-4 py-3 font-semibold text-gray-300">
                    Backend ID
                  </th>
                  <th className="px-4 py-3 font-semibold text-gray-300">
                    Backend Password
                  </th>
                  <th className="px-4 py-3 font-semibold text-gray-300">
                    Backend Link
                  </th>
                  <th className="px-4 py-3 font-semibold text-gray-300">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => {
                  const passwordVisible = showPasswords[item.id] ?? false;

                  return (
                    <tr
                      key={item.id}
                      className="border-b border-base-800 last:border-0"
                    >
                      <td className="px-4 py-4 font-medium text-white">
                        {item.platform_name}
                      </td>

                      <td className="px-4 py-4 text-gray-300">
                        {item.backend_id}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-gray-300">
                            {passwordVisible
                              ? item.backend_password
                              : "••••••••"}
                          </span>

                          <button
                            type="button"
                            onClick={() => togglePassword(item.id)}
                            className="text-gray-400 hover:text-white"
                            aria-label={
                              passwordVisible
                                ? "Hide password"
                                : "Show password"
                            }
                          >
                            {passwordVisible ? "🙈" : "👁️"}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {item.backend_link ? (
                          <a
                            href={item.backend_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-accent-400 hover:underline"
                          >
                            Open Backend ↗️
                          </a>
                        ) : (
                          <span className="text-gray-500">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="rounded-lg border border-base-600 px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-base-800"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-base-700 bg-base-950 p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">
                {form.id ? "Edit Backend" : "Add Backend"}
              </h2>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-xl text-gray-400 hover:text-white"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="label-text">Platform Name</label>
                <input
                  className="input-field"
                  value={form.platform_name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      platform_name: e.target.value,
                    })
                  }
                  placeholder="e.g. Freeplay"
                  required
                />
              </div>

              <div>
                <label className="label-text">Backend ID</label>
                <input
                  className="input-field"
                  value={form.backend_id}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      backend_id: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div>
                <label className="label-text">Backend Password</label>

                <div className="relative">
                  <input
                    type={showFormPassword ? "text" : "password"}
                    className="input-field pr-12"
                    value={form.backend_password}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        backend_password: e.target.value,
                      })
                    }
                    required
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowFormPassword((current) => !current)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                    aria-label={
                      showFormPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showFormPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              <div>
                <label className="label-text">Backend Link</label>
                <input
                  type="url"
                  className="input-field"
                  value={form.backend_link}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      backend_link: e.target.value,
                    })
                  }
                  placeholder="https://..."
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-base-600 px-4 py-3 text-sm font-medium text-gray-300 hover:bg-base-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary flex-1"
                >
                  {saving ? "Saving…" : "Save Backend"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}