"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  LoadingSpinner,
  ErrorState,
  SuccessState,
} from "@/components/Feedback";
import type { Profile } from "@/types/database";

export default function SendNotificationManager() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [target, setTarget] = useState<"all" | "selected">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [customerSearch, setCustomerSearch] = useState("");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "customer")
        .order("username");

      setCustomers((data as Profile[]) ?? []);
      setLoading(false);
    }

    load();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCustomers = customers.filter((customer) =>
    customer.username.toLowerCase().includes(customerSearch.toLowerCase())
  );

  function toggle(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  function toggleAll() {
    setSelectedIds((prev) => {
      if (prev.size === customers.length) {
        return new Set();
      }

      return new Set(customers.map((c) => c.id));
    });
  }

  async function handleImageChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("Image must be smaller than 20MB.");
      e.target.value = "";
      return;
    }

    setError(null);
    setSuccess(null);
    setCompressing(true);

    try {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        URL.revokeObjectURL(objectUrl);

        const maxWidth = 1600;
        const maxHeight = 1600;

        let width = image.width;
        let height = image.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(
            maxWidth / width,
            maxHeight / height
          );

          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          setCompressing(false);
          setError("Could not process the image.");
          return;
        }

        ctx.drawImage(image, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            setCompressing(false);

            if (!blob) {
              setError("Could not compress the image.");
              return;
            }

            const compressedFile = new File(
              [blob],
              `notification-${Date.now()}.jpg`,
              {
                type: "image/jpeg",
                lastModified: Date.now(),
              }
            );

            setImageFile(compressedFile);

            if (imagePreview) {
              URL.revokeObjectURL(imagePreview);
            }

            setImagePreview(URL.createObjectURL(compressedFile));
          },
          "image/jpeg",
          0.82
        );
      };

      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        setCompressing(false);
        setError("Could not read the image.");
      };

      image.src = objectUrl;
    } catch {
      setCompressing(false);
      setError("Could not process the image.");
    }
  }

  function removeImage() {
    setImageFile(null);

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImagePreview(null);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();

    setError(null);
    setSuccess(null);

    if (!title.trim() || !message.trim()) {
      setError("Please enter a title and message.");
      return;
    }

    if (compressing) {
      setError("Please wait for the image to finish compressing.");
      return;
    }

    const recipients =
      target === "all"
        ? customers.map((c) => c.user_id)
        : customers
            .filter((c) => selectedIds.has(c.id))
            .map((c) => c.user_id);

    if (recipients.length === 0) {
      setError("Please select at least one recipient.");
      return;
    }

    setSending(true);

    try {
      let imageUrl: string | null = null;

      if (imageFile) {
        const fileName = `notification-${crypto.randomUUID()}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from("Message image")
          .upload(fileName, imageFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: "image/jpeg",
          });

        if (uploadError) {
          throw new Error(
            `Image upload failed: ${uploadError.message}`
          );
        }

        const { data: publicUrlData } = supabase.storage
          .from("Message image")
          .getPublicUrl(fileName);

        imageUrl = publicUrlData.publicUrl;
      }

      const rows = recipients.map((user_id) => ({
        user_id,
        title: title.trim(),
        message: message.trim(),
        image_url: imageUrl,
      }));

      const { error: insertError } = await supabase
        .from("notifications")
        .insert(rows);

      if (insertError) {
        throw new Error(insertError.message);
      }

      setSuccess(`Sent to ${recipients.length} customer(s).`);

      setTitle("");
      setMessage("");
      setSelectedIds(new Set());
      setCustomerSearch("");
      removeImage();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while sending the notification."
      );
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading customers…" />;
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-white">
        Send Notifications
      </h1>

      <form onSubmit={handleSend} className="card space-y-4 p-5">
        <div>
          <label className="label-text">Send to</label>

          <select
            className="input-field"
            value={target}
            onChange={(e) =>
              setTarget(e.target.value as "all" | "selected")
            }
          >
            <option value="all">All customers</option>
            <option value="selected">Selected customers</option>
          </select>
        </div>

        {target === "selected" && (
          <div className="rounded-xl border border-base-600 p-3">
            <button
              type="button"
              onClick={toggleAll}
              className="mb-3 text-sm font-bold text-accent-400 hover:text-accent-300"
            >
              {selectedIds.size === customers.length
                ? "Deselect All"
                : "Select All"}
            </button>

            <input
              type="text"
              className="input-field mb-3"
              placeholder="Search by username..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
            />

            <div className="max-h-48 space-y-1 overflow-y-auto">
              {filteredCustomers.map((c) => (
                <label
                  key={c.id}
                  className="flex items-center gap-2 text-sm text-gray-300"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(c.id)}
                    onChange={() => toggle(c.id)}
                  />

                  {c.username}
                </label>
              ))}

              {filteredCustomers.length === 0 && (
                <p className="py-2 text-sm text-gray-400">
                  No customer found.
                </p>
              )}
            </div>
          </div>
        )}

        <div>
          <label className="label-text">Title</label>

          <input
            className="input-field"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="label-text">Message</label>

          <textarea
            rows={4}
            className="input-field"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        <div>
          <label className="label-text">
            Photo (optional, max 20MB)
          </label>

          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="mt-2 block w-full text-sm text-gray-400 file:mr-3 file:rounded-lg file:border-0 file:bg-base-700 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-base-600"
          />

          {compressing && (
            <p className="mt-2 text-sm text-gray-400">
              Compressing image…
            </p>
          )}

          {imagePreview && !compressing && (
            <div className="mt-3">
              <img
                src={imagePreview}
                alt="Notification preview"
                className="max-h-64 w-full rounded-xl object-contain"
              />

              <p className="mt-2 text-xs text-gray-500">
                Compressed size:{" "}
                {(imageFile!.size / 1024 / 1024).toFixed(2)} MB
              </p>

              <button
                type="button"
                onClick={removeImage}
                className="mt-2 text-sm font-medium text-red-400 hover:text-red-300"
              >
                Remove photo
              </button>
            </div>
          )}
        </div>

        {error && <ErrorState message={error} />}
        {success && <SuccessState message={success} />}

        <button
          type="submit"
          disabled={sending || compressing}
          className="btn-primary w-full"
        >
          {sending ? "Sending…" : "Send notification"}
        </button>
      </form>
    </div>
  );
}