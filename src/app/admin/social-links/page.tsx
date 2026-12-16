"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ErrorState, LoadingSpinner } from "@/components/Feedback";

interface SocialLink {
  id: string;
  platform_name: string;
  url: string;
  icon: string;
  enabled: boolean;
  display_order: number;
}

const ICON_OPTIONS = [
  "facebook",
  "instagram",
  "twitter",
  "x",
  "tiktok",
  "telegram",
  "discord",
  "youtube",
  "whatsapp",
];

export default function SocialLinksPage() {
  const supabase = createClient();

  const [links, setLinks] = useState<SocialLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [platformName, setPlatformName] = useState("");
  const [url, setUrl] = useState("");
  const [icon, setIcon] = useState("instagram");
  const [displayOrder, setDisplayOrder] = useState("0");

  async function loadLinks() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("social_links")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setLinks((data as SocialLink[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadLinks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!platformName.trim() || !url.trim()) {
      return;
    }

    setSaving(true);
    setError(null);

    const { error } = await supabase.from("social_links").insert({
      platform_name: platformName.trim(),
      url: url.trim(),
      icon,
      enabled: true,
      display_order: Number(displayOrder) || 0,
    });

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setPlatformName("");
    setUrl("");
    setIcon("instagram");
    setDisplayOrder("0");

    setSaving(false);
    await loadLinks();
  }

  async function updateLink(
    id: string,
    field: keyof SocialLink,
    value: string | boolean | number
  ) {
    setError(null);

    const { error } = await supabase
      .from("social_links")
      .update({ [field]: value })
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    setLinks((prev) =>
      prev.map((link) =>
        link.id === id ? { ...link, [field]: value } : link
      )
    );
  }

  async function deleteLink(id: string) {
    const confirmed = window.confirm(
      "Delete this social media link?"
    );

    if (!confirmed) return;

    setError(null);

    const { error } = await supabase
      .from("social_links")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    setLinks((prev) => prev.filter((link) => link.id !== id));
  }

  if (loading) {
    return <LoadingSpinner label="Loading social links…" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Social Links
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Manage the social media links shown on the Home page.
        </p>
      </div>

      {error && (
        <div>
          <ErrorState message={error} />
        </div>
      )}

      <form
        onSubmit={addLink}
        className="card space-y-4 p-5"
      >
        <h2 className="text-lg font-semibold text-white">
          Add Social Link
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">
              Platform Name
            </label>

            <input
              className="input-field"
              placeholder="Instagram"
              value={platformName}
              onChange={(e) =>
                setPlatformName(e.target.value)
              }
              required
            />
          </div>

          <div>
            <label className="label-text">
              Icon
            </label>

            <select
              className="input-field"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
            >
              {ICON_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="label-text">
              Social Media URL
            </label>

            <input
              type="url"
              className="input-field"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label-text">
              Display Order
            </label>

            <input
              type="number"
              className="input-field"
              value={displayOrder}
              onChange={(e) =>
                setDisplayOrder(e.target.value)
              }
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary"
        >
          {saving ? "Adding…" : "Add Social Link"}
        </button>
      </form>

      <div className="card overflow-hidden">
        <div className="border-b border-base-700 p-5">
          <h2 className="text-lg font-semibold text-white">
            Your Social Links
          </h2>
        </div>

        {links.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            No social links added yet.
          </p>
        ) : (
          <div className="divide-y divide-base-700">
            {links.map((link) => (
              <div
                key={link.id}
                className="space-y-4 p-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">
                      Platform
                    </label>

                    <input
                      className="input-field"
                      value={link.platform_name}
                      onChange={(e) =>
                        setLinks((prev) =>
                          prev.map((item) =>
                            item.id === link.id
                              ? {
                                  ...item,
                                  platform_name:
                                    e.target.value,
                                }
                              : item
                          )
                        )
                      }
                      onBlur={() =>
                        updateLink(
                          link.id,
                          "platform_name",
                          link.platform_name
                        )
                      }
                    />
                  </div>

                  <div>
                    <label className="label-text">
                      Icon
                    </label>

                    <select
                      className="input-field"
                      value={link.icon}
                      onChange={(e) =>
                        updateLink(
                          link.id,
                          "icon",
                          e.target.value
                        )
                      }
                    >
                      {ICON_OPTIONS.map((option) => (
                        <option
                          key={option}
                          value={option}
                        >
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="label-text">
                      URL
                    </label>

                    <input
                      type="url"
                      className="input-field"
                      value={link.url}
                      onChange={(e) =>
                        setLinks((prev) =>
                          prev.map((item) =>
                            item.id === link.id
                              ? {
                                  ...item,
                                  url: e.target.value,
                                }
                              : item
                          )
                        )
                      }
                      onBlur={() =>
                        updateLink(
                          link.id,
                          "url",
                          link.url
                        )
                      }
                    />
                  </div>

                  <div>
                    <label className="label-text">
                      Display Order
                    </label>

                    <input
                      type="number"
                      className="input-field"
                      value={link.display_order}
                      onChange={(e) =>
                        setLinks((prev) =>
                          prev.map((item) =>
                            item.id === link.id
                              ? {
                                  ...item,
                                  display_order:
                                    Number(e.target.value),
                                }
                              : item
                          )
                        )
                      }
                      onBlur={() =>
                        updateLink(
                          link.id,
                          "display_order",
                          link.display_order
                        )
                      }
                    />
                  </div>

                  <div className="flex items-end">
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                      <input
                        type="checkbox"
                        checked={link.enabled}
                        onChange={(e) =>
                          updateLink(
                            link.id,
                            "enabled",
                            e.target.checked
                          )
                        }
                        className="h-4 w-4"
                      />
                      Show on Home page
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => deleteLink(link.id)}
                  className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}