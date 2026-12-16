"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { LoadingSpinner, ErrorState } from "@/components/Feedback";
import type { RequestRule } from "@/types/database";

export default function AdminRequestRulesPage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [rule, setRule] = useState<RequestRule | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [minimumAmount, setMinimumAmount] = useState("");
  const [maximumAmount, setMaximumAmount] = useState("");
  const [instructions, setInstructions] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadRule() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("request_rules")
      .select("*")
      .eq("enabled", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      setError(error.message);
    } else if (data) {
      const loadedRule = data as RequestRule;

      setRule(loadedRule);
      setTitle(loadedRule.title || "");
      setContent(loadedRule.content || "");
      setMinimumAmount(
        loadedRule.minimum_amount != null
          ? String(loadedRule.minimum_amount)
          : ""
      );
      setMaximumAmount(
        loadedRule.maximum_amount != null
          ? String(loadedRule.maximum_amount)
          : ""
      );
      setInstructions(loadedRule.instructions || "");
    }

    setLoading(false);
  }

  useEffect(() => {
    loadRule();
  }, []);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        title,
        content: content || null,
        minimum_amount:
          minimumAmount.trim() === "" ? null : Number(minimumAmount),
        maximum_amount:
          maximumAmount.trim() === "" ? null : Number(maximumAmount),
        instructions: instructions || null,
        enabled: true,
        updated_at: new Date().toISOString(),
      };

      if (rule) {
        const { data, error: updateError } = await supabase
          .from("request_rules")
          .update(payload)
          .eq("id", rule.id)
          .select()
          .single();

        if (updateError) {
          throw updateError;
        }

        setRule(data as RequestRule);
      } else {
        const { data, error: insertError } = await supabase
          .from("request_rules")
          .insert(payload)
          .select()
          .single();

        if (insertError) {
          throw insertError;
        }

        setRule(data as RequestRule);
      }

      setSuccess("Request Rules updated successfully.");
      await loadRule();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save Request Rules."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError(null);
    setSuccess(null);

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    setUploading(true);

    try {
      const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

      const fileName = `request-rules-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("request-rules")
        .upload(fileName, file, {
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        throw uploadError;
      }

      const {
        data: { publicUrl },
      } = supabase.storage
        .from("request-rules")
        .getPublicUrl(fileName);

      if (rule) {
        const { error: updateError } = await supabase
          .from("request_rules")
          .update({
            image_url: publicUrl,
            updated_at: new Date().toISOString(),
          })
          .eq("id", rule.id);

        if (updateError) {
          throw updateError;
        }
      } else {
        const { data: newRule, error: insertError } = await supabase
          .from("request_rules")
          .insert({
            title: "Request Rules",
            image_url: publicUrl,
            enabled: true,
          })
          .select()
          .single();

        if (insertError) {
          throw insertError;
        }

        setRule(newRule as RequestRule);
      }

      setSuccess("Request Rules image updated successfully.");
      await loadRule();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to upload image."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleDelete() {
    if (!rule?.image_url) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove the current Request Rules image?"
    );

    if (!confirmed) return;

    setDeleting(true);
    setError(null);
    setSuccess(null);

    try {
      const { error: updateError } = await supabase
        .from("request_rules")
        .update({
          image_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", rule.id);

      if (updateError) {
        throw updateError;
      }

      setSuccess("Request Rules image removed.");
      await loadRule();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to remove image."
      );
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading request rules…" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Request Rules
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Manage the existing text rules and the Request Rules image.
        </p>
      </div>

      {/* OLD MANUAL RULES EDITOR */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-5 text-lg font-semibold text-white">
          Request Rules Details
        </h2>

        <div className="space-y-4">
          <div>
            <label className="label-text">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input mt-1 w-full"
              placeholder="Request Rules"
            />
          </div>

          <div>
            <label className="label-text">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="input mt-1 min-h-[100px] w-full"
              placeholder="Enter the request rules..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">
                Minimum Amount
              </label>
              <input
                type="number"
                value={minimumAmount}
                onChange={(e) => setMinimumAmount(e.target.value)}
                className="input mt-1 w-full"
                placeholder="Optional"
              />
            </div>

            <div>
              <label className="label-text">
                Maximum Amount
              </label>
              <input
                type="number"
                value={maximumAmount}
                onChange={(e) => setMaximumAmount(e.target.value)}
                className="input mt-1 w-full"
                placeholder="Optional"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Instructions</label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="input mt-1 min-h-[120px] w-full"
              placeholder="Enter instructions..."
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary"
          >
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      {/* NEW IMAGE SYSTEM */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-5">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">
            Request Rules Image
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Upload the image customers will see on the Request Rules page.
          </p>
        </div>

        {rule?.image_url ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
              <img
                src={rule.image_url}
                alt="Request Rules"
                className="mx-auto max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="btn-primary cursor-pointer">
                {uploading ? "Uploading…" : "Replace Image"}

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUpload}
                  disabled={uploading}
                />
              </label>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
              >
                {deleting ? "Removing…" : "Remove Image"}
              </button>
            </div>
          </div>
        ) : (
          <label className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-6 text-center hover:bg-white/[0.05]">
            <span className="text-lg font-medium text-white">
              {uploading
                ? "Uploading…"
                : "Upload Request Rules Image"}
            </span>

            <span className="mt-2 text-sm text-gray-400">
              Select an image from your device.
            </span>

            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
        )}
      </div>

      {error && <ErrorState message={error} />}

      {success && (
        <div className="rounded-lg border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">
          {success}
        </div>
      )}
    </div>
  );
}