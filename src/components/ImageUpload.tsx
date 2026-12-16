"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import imageCompression from "browser-image-compression";

const MAX_SIZE_MB = 20;
// iPhones default to HEIC/HEIF for photos, which browsers don't always
// report with a populated `file.type` — validation below falls back to
// the filename extension for exactly that reason.
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/heic", "image/heif"];
const ACCEPTED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".heic", ".heif"];

function isAcceptedImage(file: File) {
  if (ACCEPTED_TYPES.includes(file.type.toLowerCase())) return true;
  const name = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

type Status = "idle" | "uploading" | "success" | "error";

export default function ImageUpload({
  bucket,
  pathPrefix,
  currentUrl,
  onUploaded,
  label = "Upload image",
}: {
  bucket: string;
  /** Folder path prefix, e.g. `${userId}` for private buckets that key on ownership. */
  pathPrefix?: string;
  currentUrl?: string | null;
  onUploaded: (publicUrl: string, path: string) => void;
  label?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  async function handleFile(file: File) {
    setError(null);

    if (!isAcceptedImage(file)) {
      setStatus("error");
      setError("Please upload a photo (JPG, PNG, HEIC, WEBP, or GIF).");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setStatus("error");
      setError(`File is too large. Max size is ${MAX_SIZE_MB}MB.`);
      return;
    }

    setStatus("uploading");
    setPreview(URL.createObjectURL(file));

    const compressedFile = await imageCompression(file, {
  maxSizeMB: 0.8,
  maxWidthOrHeight: 1600,
  useWebWorker: true,
});

const filename = `${Date.now()}-${Math.random()
  .toString(36)
  .slice(2)}.jpg`;

const path = pathPrefix ? `${pathPrefix}/${filename}` : filename;

const { error: uploadError } = await supabase.storage
  .from(bucket)
  .upload(path, compressedFile, {
    upsert: false,
    contentType: "image/jpeg",
  });

    if (uploadError) {
      setStatus("error");
      setError(uploadError.message || "Upload failed. Please try again.");
      return;
    }

    // For the private submission-screenshots bucket, callers should store
    // the storage `path` and generate a signed URL when displaying it.
    // For public buckets we can resolve the public URL immediately.
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    setStatus("success");
    onUploaded(data.publicUrl, path);
  }

  return (
    <div>
      <label className="label-text">{label}</label>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-base-600 bg-base-900">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <span className="text-2xl text-gray-600">🖼️</span>
          )}
        </div>

        <div className="flex-1">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-secondary text-sm"
            disabled={status === "uploading"}
          >
            {status === "uploading" ? "Uploading…" : "Choose file"}
          </button>

          {status === "success" && (
            <p className="mt-1 text-xs text-green-400">Upload complete.</p>
          )}
          {status === "error" && error && (
            <p className="mt-1 text-xs text-red-400">{error}</p>
          )}
          <p className="mt-1 text-xs text-gray-500">JPG, PNG, HEIC (iPhone), WEBP, or GIF up to {MAX_SIZE_MB}MB.</p>
        </div>
      </div>
    </div>
  );
}
