"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ErrorState, SuccessState } from "@/components/Feedback";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const redirectTo = `${window.location.origin}/reset-password`;

    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

    setLoading(false);

    // Always show the same generic success message, whether or not the
    // email actually exists — this avoids revealing which emails are
    // registered.
    if (error) {
      setError("Something went wrong. Please try again in a moment.");
      return;
    }
    setSubmitted(true);
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="card animate-fade-in p-6 sm:p-8">
        <h1 className="mb-2 text-xl font-semibold text-gray-100">Forgot password</h1>
        <p className="mb-6 text-sm text-gray-500">
          Enter your account email and we&apos;ll send you a link to reset your password.
        </p>

        {error && (
          <div className="mb-4">
            <ErrorState message={error} />
          </div>
        )}

        {submitted ? (
          <SuccessState message="If an account exists for that email, a reset link is on its way. Check your inbox." />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-text" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-gray-400">
          <Link href="/login" className="text-accent-400 hover:underline">
            Back to log in
          </Link>
        </p>
      </div>
    </div>
  );
}
