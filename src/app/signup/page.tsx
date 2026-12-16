"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ErrorState, SuccessState } from "@/components/Feedback";

export default function SignupPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    const cleanUsername = username.trim();

    if (password !== confirmPassword) {
      setLoading(false);
      setError("Passwords do not match.");
      return;
    }

    // Check username before creating the account
    const { data: usernameAvailable, error: usernameCheckError } =
      await supabase.rpc("check_username_available", {
        check_username: cleanUsername,
      });

    if (usernameCheckError) {
      setLoading(false);
      setError("Unable to check username. Please try again.");
      return;
    }

    if (!usernameAvailable) {
      setLoading(false);
      setError("This username is already used. Please choose another username.");
      return;
    }

    // Create account
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
        data: {
          username: cleanUsername,
          display_name: cleanUsername,
        },
      },
    });

    setLoading(false);

    if (error) {
      const message = error.message.toLowerCase();

      if (
        message.includes("already registered") ||
        message.includes("already exists") ||
        message.includes("user already")
      ) {
        setError(
          'This email is already registered. If you forgot your password, click "Forgot password?" on the login page to recover your account.'
        );
      } else {
        setError(error.message);
      }

      return;
    }

    if (data.user && data.user.identities?.length === 0) {
      setError(
        'This email is already registered. If you forgot your password, click "Forgot password?" on the login page to recover your account.'
      );
      return;
    }

    setSuccess(true);
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="card animate-fade-in p-6 sm:p-8">
        <h1 className="mb-6 text-xl font-semibold text-gray-100">
          Sign up
        </h1>

        {error && (
          <div className="mb-4">
            <ErrorState message={error} />
          </div>
        )}

        {success && (
          <div className="mb-4">
            <SuccessState message="Account created! Please check your email INBOX/SPAM and click the verification link to activate your account." />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              required
              minLength={3}
              className="input-field"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="label-text" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Password */}
          <div>
            <label className="label-text" htmlFor="password">
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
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

          {/* Confirm Password */}
          <div>
            <label className="label-text" htmlFor="confirmPassword">
              Confirm Password
            </label>

            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={6}
                className="input-field pr-12"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((current) => !current)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? "Creating account…" : "Sign up"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link href="/login" className="text-accent-400 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}