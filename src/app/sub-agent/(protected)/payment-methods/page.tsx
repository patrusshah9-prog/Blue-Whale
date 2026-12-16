"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import ImageUpload from "@/components/ImageUpload";
import { LoadingSpinner, ErrorState } from "@/components/Feedback";
import type { PaymentMethod } from "@/types/database";

const emptyForm = {
  id: "",
  name: "",
  account_reference: "",
  instructions: "",
  qr_image_url: "",
  enabled: true,
  display_order: 0,
};

export default function SubAgentPaymentMethodsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);

    const { data } = await supabase
      .from("payment_methods")
      .select("*")
      .order("display_order");

    setMethods((data as PaymentMethod[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setForm({
      ...emptyForm,
      display_order: methods.length,
    });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(m: PaymentMethod) {
    setForm({
      id: m.id,
      name: m.name,
      account_reference: m.account_reference,
      instructions: m.instructions ?? "",
      qr_image_url: m.qr_image_url ?? "",
      enabled: m.enabled,
      display_order: m.display_order,
    });

    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name,
      account_reference: form.account_reference,
      instructions: form.instructions || null,
      qr_image_url: form.qr_image_url || null,
      enabled: form.enabled,
      display_order: form.display_order,
    };

    const { error } = form.id
      ? await supabase
          .from("payment_methods")
          .update(payload)
          .eq("id", form.id)
      : await supabase
          .from("payment_methods")
          .insert(payload);

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setModalOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this payment method?")) return;

    const { error } = await supabase
      .from("payment_methods")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    load();
  }

  async function toggleEnabled(m: PaymentMethod) {
    const { error } = await supabase
      .from("payment_methods")
      .update({ enabled: !m.enabled })
      .eq("id", m.id);

    if (error) {
      setError(error.message);
      return;
    }

    load();
  }

  async function move(m: PaymentMethod, direction: -1 | 1) {
    const sorted = [...methods].sort(
      (a, b) => a.display_order - b.display_order
    );

    const idx = sorted.findIndex((x) => x.id === m.id);
    const swapWith = sorted[idx + direction];

    if (!swapWith) return;

    await Promise.all([
      supabase
        .from("payment_methods")
        .update({
          display_order: swapWith.display_order,
        })
        .eq("id", m.id),

      supabase
        .from("payment_methods")
        .update({
          display_order: m.display_order,
        })
        .eq("id", swapWith.id),
    ]);

    load();
  }

  if (loading) {
    return <LoadingSpinner label="Loading payment methods…" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Payment Methods
        </h1>

        <button onClick={openAdd} className="btn-primary">
          + Add method
        </button>
      </div>

      <AdminTable<PaymentMethod>
        rows={methods}
        emptyMessage="No payment methods yet."
        columns={[
          {
            header: "QR",
            render: (m) =>
              m.qr_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.qr_image_url}
                  alt={m.name}
                  className="h-12 w-12 rounded-lg bg-white object-contain p-1"
                />
              ) : (
                <span className="text-gray-600">—</span>
              ),
          },
          {
            header: "Name",
            render: (m) => m.name,
          },
          {
            header: "Reference",
            render: (m) => m.account_reference,
          },
          {
            header: "Enabled",
            render: (m) => (
              <button
                onClick={() => toggleEnabled(m)}
                className={
                  m.enabled
                    ? "text-green-400"
                    : "text-gray-500"
                }
              >
                {m.enabled ? "Enabled" : "Disabled"}
              </button>
            ),
          },
          {
            header: "Order",
            render: (m) => (
              <div className="flex gap-1">
                <button
                  onClick={() => move(m, -1)}
                  className="text-gray-400 hover:text-white"
                >
                  ↑
                </button>

                <button
                  onClick={() => move(m, 1)}
                  className="text-gray-400 hover:text-white"
                >
                  ↓
                </button>
              </div>
            ),
          },
          {
            header: "Actions",
            render: (m) => (
              <div className="flex gap-3">
                <button
                  onClick={() => openEdit(m)}
                  className="text-accent-400 hover:underline"
                >
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(m.id)}
                  className="text-red-400 hover:underline"
                >
                  Delete
                </button>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          form.id
            ? "Edit payment method"
            : "Add payment method"
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Name</label>

            <input
              required
              className="input-field"
              value={form.name}
              onChange={(e) =>
                setForm({
                  ...form,
                  name: e.target.value,
                })
              }
            />
          </div>

          <div>
            <label className="label-text">
              Account / reference / tag
            </label>

            <input
              required
              className="input-field"
              value={form.account_reference}
              onChange={(e) =>
                setForm({
                  ...form,
                  account_reference: e.target.value,
                })
              }
            />
          </div>

          <div>
            <label className="label-text">
              Instructions
            </label>

            <textarea
              rows={3}
              className="input-field"
              value={form.instructions}
              onChange={(e) =>
                setForm({
                  ...form,
                  instructions: e.target.value,
                })
              }
            />
          </div>

          <ImageUpload
            bucket="payment-qr"
            currentUrl={form.qr_image_url}
            onUploaded={(url) =>
              setForm({
                ...form,
                qr_image_url: url,
              })
            }
            label="QR code image"
          />

          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  enabled: e.target.checked,
                })
              }
            />
            Enabled
          </label>

          {error && <ErrorState message={error} />}

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full"
          >
            {saving
              ? "Saving…"
              : "Save payment method"}
          </button>
        </form>
      </Modal>
    </div>
  );
}