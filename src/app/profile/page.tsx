"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LoadingSpinner, ErrorState, SuccessState } from "@/components/Feedback";
import type { Profile } from "@/types/database";

export default function ProfilePage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      const { data } = await supabase.from("profiles").select("*").eq("user_id", user.id).single();
      setProfile((data as Profile) ?? null);
      setDisplayName((data as Profile)?.display_name ?? "");
      setLoading(false);
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);
    setSuccess(false);

    // Only display_name is editable — username and role are not, by
    // design (see request_rules / spec section 32).
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName })
      .eq("id", profile.id);

    setSaving(false);
    if (error) {
      setError("Could not save changes.");
      return;
    }
    setSuccess(true);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (loading) return <LoadingSpinner label="Loading profile…" />;
  if (!profile) return <ErrorState message="Please log in to view your profile." />;

  return (
    <div className="mx-auto max-w-md space-y-6 pb-10">
      <h1 className="text-2xl font-bold text-white">Profile</h1>

      <form onSubmit={handleSave} className="card space-y-4 p-5">
        <div>
          <label className="label-text">Username</label>
          <input className="input-field" value={profile.username} disabled />
        </div>

        <div>
          <label className="label-text" htmlFor="displayName">Display name</label>
          <input
            id="displayName"
            className="input-field"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <div>
          <label className="label-text">Account created</label>
          <input
            className="input-field"
            value={new Date(profile.created_at).toLocaleDateString()}
            disabled
          />
        </div>

        {error && <ErrorState message={error} />}
        {success && <SuccessState message="Profile updated." />}

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </form>

      <button onClick={handleLogout} className="btn-secondary w-full">
        Logout
      </button>
    </div>
  );
}
