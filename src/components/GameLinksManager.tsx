"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import ImageUpload from "@/components/ImageUpload";
import { LoadingSpinner, ErrorState } from "@/components/Feedback";

type GameLink = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  game_url: string;
  enabled: boolean;
  display_order: number;
  created_at: string;
};

const emptyForm = {
  id: "",
  name: "",
  description: "",
  image_url: "",
  game_url: "",
  enabled: true,
  display_order: 0,
};

export default function GameLinksManager() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [games, setGames] = useState<GameLink[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);

    const { data } = await supabase
      .from("game_links")
      .select("*")
      .order("display_order")
      .order("created_at", { ascending: false });

    setGames((data as GameLink[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAdd() {
    setForm({
      ...emptyForm,
      display_order: games.length,
    });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(game: GameLink) {
    setForm({
      id: game.id,
      name: game.name,
      description: game.description ?? "",
      image_url: game.image_url ?? "",
      game_url: game.game_url,
      enabled: game.enabled,
      display_order: game.display_order,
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
      image_url: form.image_url || null,
      game_url: form.game_url,
      enabled: form.enabled,
      display_order: form.display_order,
      updated_at: new Date().toISOString(),
    };

    const { error } = form.id
      ? await supabase
          .from("game_links")
          .update(payload)
          .eq("id", form.id)
      : await supabase
          .from("game_links")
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
    if (!confirm("Delete this game link? This cannot be undone.")) return;

    await supabase
      .from("game_links")
      .delete()
      .eq("id", id);

    load();
  }

  async function toggleEnabled(game: GameLink) {
    await supabase
      .from("game_links")
      .update({
        enabled: !game.enabled,
        updated_at: new Date().toISOString(),
      })
      .eq("id", game.id);

    load();
  }

  async function move(game: GameLink, direction: -1 | 1) {
    const sorted = [...games].sort(
      (a, b) => a.display_order - b.display_order
    );

    const idx = sorted.findIndex((x) => x.id === game.id);
    const swapWith = sorted[idx + direction];

    if (!swapWith) return;

    await Promise.all([
      supabase
        .from("game_links")
        .update({ display_order: swapWith.display_order })
        .eq("id", game.id),

      supabase
        .from("game_links")
        .update({ display_order: game.display_order })
        .eq("id", swapWith.id),
    ]);

    load();
  }

  if (loading) {
    return <LoadingSpinner label="Loading game links…" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Game Links</h1>

        <button onClick={openAdd} className="btn-primary">
          + Add game
        </button>
      </div>

      <AdminTable<GameLink>
        rows={games}
        emptyMessage="No game links yet. Add your first game."
        columns={[
          {
            header: "Image",
            render: (game) =>
              game.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={game.image_url}
                  alt={game.name}
                  className="h-12 w-12 rounded-lg object-cover"
                />
              ) : (
                <span className="text-gray-600">—</span>
              ),
          },

          {
            header: "Name",
            render: (game) => game.name,
          },

          {
            header: "Description",
            render: (game) => game.description ?? "—",
          },

          {
            header: "URL",
            render: (game) => (
              <a
                href={game.game_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-400 hover:underline"
              >
                Open
              </a>
            ),
          },

          {
            header: "Enabled",
            render: (game) => (
              <button
                onClick={() => toggleEnabled(game)}
                className={
                  game.enabled
                    ? "text-green-400"
                    : "text-gray-500"
                }
              >
                {game.enabled ? "Enabled" : "Disabled"}
              </button>
            ),
          },

          {
            header: "Order",
            render: (game) => (
              <div className="flex gap-1">
                <button
                  onClick={() => move(game, -1)}
                  className="text-gray-400 hover:text-white"
                >
                  ↑
                </button>

                <button
                  onClick={() => move(game, 1)}
                  className="text-gray-400 hover:text-white"
                >
                  ↓
                </button>
              </div>
            ),
          },

          {
            header: "Actions",
            render: (game) => (
              <div className="flex gap-3">
                <button
                  onClick={() => openEdit(game)}
                  className="text-accent-400 hover:underline"
                >
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(game.id)}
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
        title={form.id ? "Edit game" : "Add game"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Game name</label>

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
            <label className="label-text">Description</label>

            <textarea
              rows={3}
              className="input-field"
              value={form.description}
              onChange={(e) =>
                setForm({
                  ...form,
                  description: e.target.value,
                })
              }
            />
          </div>

          <div>
            <label className="label-text">Game URL</label>

            <input
              required
              type="url"
              placeholder="https://example.com/game"
              className="input-field"
              value={form.game_url}
              onChange={(e) =>
                setForm({
                  ...form,
                  game_url: e.target.value,
                })
              }
            />
          </div>

          <ImageUpload
            bucket="game-image"
            currentUrl={form.image_url}
            onUploaded={(url) =>
              setForm({
                ...form,
                image_url: url,
              })
            }
            label="Game image"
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
            {saving ? "Saving…" : "Save game"}
          </button>
        </form>
      </Modal>
    </div>
  );
}