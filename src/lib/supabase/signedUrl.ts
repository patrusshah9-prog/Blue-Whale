import { createClient } from "./client";

/**
 * submission_screenshots is a private bucket. Never use getPublicUrl for
 * it — generate a short-lived signed URL instead, scoped by RLS to the
 * owner or an admin.
 */
export async function getScreenshotSignedUrl(path: string): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from("submission-screenshots")
    .createSignedUrl(path, 60 * 10); // 10 minutes

  if (error) return null;
  return data.signedUrl;
}
