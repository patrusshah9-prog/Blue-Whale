"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import ImageUpload from "@/components/ImageUpload";
import { LoadingSpinner, ErrorState } from "@/components/Feedback";
import type { Product } from "@/types/database";

const emptyForm = {
  id: "",
  name: "",
  description: "",
  offer: "",
  image_url: "",
  enabled: true,
  display_order: 0,
};

export default function ProductsManager() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("products").select("*").order("display_order");
    setProducts((data as Product[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAdd() {
    setForm({ ...emptyForm, display_order: products.length });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setForm({
      id: p.id,
      name: p.name,
      description: p.description ?? "",
      offer: p.offer ?? "",
      image_url: p.image_url ?? "",
      enabled: p.enabled,
      display_order: p.display_order,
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
      description: form.description || null,
      offer: form.offer || null,
      image_url: form.image_url || null,
      enabled: form.enabled,
      display_order: form.display_order,
    };

    const { error } = form.id
      ? await supabase.from("products").update(payload).eq("id", form.id)
      : await supabase.from("products").insert(payload);

    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setModalOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this platform? This cannot be undone.")) return;
    await supabase.from("products").delete().eq("id", id);
    load();
  }

  async function toggleEnabled(p: Product) {
    await supabase.from("products").update({ enabled: !p.enabled }).eq("id", p.id);
    load();
  }

  async function move(p: Product, direction: -1 | 1) {
    const sorted = [...products].sort((a, b) => a.display_order - b.display_order);
    const idx = sorted.findIndex((x) => x.id === p.id);
    const swapWith = sorted[idx + direction];
    if (!swapWith) return;

    await Promise.all([
      supabase.from("products").update({ display_order: swapWith.display_order }).eq("id", p.id),
      supabase.from("products").update({ display_order: p.display_order }).eq("id", swapWith.id),
    ]);
    load();
  }

  if (loading) return <LoadingSpinner label="Loading platforms…" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Platforms</h1>
        <button onClick={openAdd} className="btn-primary">+ Add platform</button>
      </div>

      <AdminTable<Product>
        rows={products}
        emptyMessage="No platforms yet. Add your first one."
        columns={[
          {
            header: "Image",
            render: (p) =>
              p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt={p.name} className="h-12 w-12 rounded-lg object-cover" />
              ) : (
                <span className="text-gray-600">—</span>
              ),
          },
          { header: "Name", render: (p) => p.name },
          { header: "Offer", render: (p) => p.offer ?? "—" },
          {
            header: "Enabled",
            render: (p) => (
              <button
                onClick={() => toggleEnabled(p)}
                className={p.enabled ? "text-green-400" : "text-gray-500"}
              >
                {p.enabled ? "Enabled" : "Disabled"}
              </button>
            ),
          },
          {
            header: "Order",
            render: (p) => (
              <div className="flex gap-1">
                <button onClick={() => move(p, -1)} className="text-gray-400 hover:text-white">↑</button>
                <button onClick={() => move(p, 1)} className="text-gray-400 hover:text-white">↓</button>
              </div>
            ),
          },
          {
            header: "Actions",
            render: (p) => (
              <div className="flex gap-3">
                <button onClick={() => openEdit(p)} className="text-accent-400 hover:underline">Edit</button>
                <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:underline">Delete</button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? "Edit platform" : "Add platform"}>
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
            <label className="label-text">Description</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Offer</label>
            <input
              className="input-field"
              placeholder="Special Offer Available"
              value={form.offer}
              onChange={(e) => setForm({ ...form, offer: e.target.value })}
            />
          </div>
          <ImageUpload
            bucket="product-images"
            currentUrl={form.image_url}
            onUploaded={(url) => setForm({ ...form, image_url: url })}
            label="Platform image"
          />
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
            {saving ? "Saving…" : "Save platform"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
