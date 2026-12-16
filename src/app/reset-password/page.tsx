"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ErrorState, SuccessState, LoadingSpinner } from "@/components/Feedback";

export default function ResetPasswordPage() {
  const supabase = createClient();
  const [checking, setChecking] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    // Clicking the emailed link causes the Supabase browser client to
    // parse the recovery token from the URL and establish a temporary
    // "recovery" session automatically. We just need to detect that it
    // succeeded before allowing a password change.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setHasRecoverySession(true);
        setChecking(false);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) setHasRecoverySession(true);
      setChecking(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);

    if (error) {
      setError("Could not update your password. The link may have expired — request a new one.");
      return;
    }

    setSuccess(true);
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="card animate-fade-in p-6 sm:p-8">
        <h1 className="mb-6 text-xl font-semibold text-gray-100">Reset password</h1>

        {checking && <LoadingSpinner label="Verifying your reset link…" />}

        {!checking && !hasRecoverySession && !success && (
          <>
            <ErrorState message="This password reset link is invalid, expired, or has already been used." />
            <p className="mt-4 text-center text-sm text-gray-400">
              <Link href="/forgot-password" className="text-accent-400 hover:underline">
                Request a new link
              </Link>
            </p>
          </>
        )}

       {!checking && hasRecoverySession && !success && (
  <form onSubmit={handleSubmit} className="space-y-4">
    <div>
      <label className="label-text" htmlFor="password">
        New password
      </label>

      <div className="relative">
        <input
          id="password"
          type={showPassword ? "text" : "password"}
          required
          minLength={8}
          className="input-field pr-12"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="button"
          onClick={() => setShowPassword((current) => !current)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? "🙈" : "👁️"}
        </button>
      </div>
    </div>

    <div>
      <label className="label-text" htmlFor="confirmPassword">
        Confirm new password
      </label>

      <div className="relative">
        <input
          id="confirmPassword"
          type={showConfirmPassword ? "text" : "password"}
          required
          minLength={8}
          className="input-field pr-12"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <button
          type="button"
          onClick={() => setShowConfirmPassword((current) => !current)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
          aria-label={showConfirmPassword ? "Hide password" : "Show password"}
        >
          {showConfirmPassword ? "🙈" : "👁️"}
        </button>
      </div>
    </div>

    {error && <ErrorState message={error} />}

    <button
      type="submit"
      disabled={saving}
      className="btn-primary w-full"
    >
      {saving ? "Updating…" : "Update password"}
    </button>
  </form>
)}

{success && (
  <>
    <SuccessState message="Your password has been updated. You can now log in with your new password." />
    <p className="mt-4 text-center text-sm text-gray-400">
      <Link href="/login" className="text-accent-400 hover:underline">
        Go to log in
      </Link>
    </p>
  </>
)}
      </div>
    </div>
  );
}