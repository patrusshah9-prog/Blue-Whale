"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
};

export default function ReferralSection() {
  const supabase = createClient();

  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [platforms, setPlatforms] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollYBeforeSubmit = useRef<number | null>(null);

  useEffect(() => {
    async function loadPlatforms() {
      const { data } = await supabase
        .from("products")
        .select("id, name")
        .eq("enabled", true)
        .order("display_order", { ascending: true });

      setPlatforms(data ?? []);
    }

    loadPlatforms();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const cleanUsername = username.trim();

    if (!cleanUsername || !platformId) {
      setMessage("Please enter the username and select a platform.");
      return;
    }

    // Remember exactly where the customer was before submitting.
    scrollYBeforeSubmit.current = window.scrollY;

    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      setMessage("Please log in to submit a referral.");
      return;
    }

    const { error } = await supabase.from("referrals").insert({
      referrer_user_id: user.id,
      referred_username: cleanUsername,
      platform_id: platformId,
    });

    if (error) {
      setLoading(false);
      setMessage(error.message);
      return;
    }

    setUsername("");
    setPlatformId("");
    setLoading(false);
    setOpen(false);
    setSubmitted(true);

    // Keep the customer at the same place on the page.
    requestAnimationFrame(() => {
      if (scrollYBeforeSubmit.current !== null) {
        window.scrollTo({
          top: scrollYBeforeSubmit.current,
          behavior: "instant",
        });
      }
    });
  }

  return (
    <section ref={sectionRef} className="text-center">
      {submitted ? (
        <p className="text-lg font-bold text-accent-400">
          Thank you for your referral! ❤️‍🔥 <br />
          Your bonus will be added after your referral’s first deposit, and you’ll be notified 🔔
        </p>
      ) : !open ? (
        <div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-2xl bg-accent-500 px-10 py-4 font-black text-base-950 shadow-[0_0_25px_rgba(234,179,8,0.25)] transition hover:bg-accent-400 sm:px-14 sm:py-5"
          >
            <span className="block text-sm font-semibold">
              Click to
            </span>
            <span className="block text-xl sm:text-2xl">
              Refer a Friend
            </span>
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-md">
          <h2 className="text-2xl font-black text-white sm:text-3xl">
            Refer a Friend
          </h2>

          <p className="mt-2 text-base font-medium text-gray-300">
            🤖 Your referral must sign up first.
            <br />
            🤖 Claim your referral bonus once they make their first deposit.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="text-left">
              <label
                className="mb-2 block text-base font-bold text-gray-200"
                htmlFor="referral-username"
              >
                Referral Username
              </label>

              <input
                id="referral-username"
                type="text"
                required
                className="input-field text-base"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="text-left">
              <label
                className="mb-2 block text-base font-bold text-gray-200"
                htmlFor="referral-platform"
              >
                Which platform do you want to play?
              </label>

              <select
                id="referral-platform"
                required
                className="input-field text-base"
                value={platformId}
                onChange={(e) => setPlatformId(e.target.value)}
              >
                <option value="">Select platform</option>

                {platforms.map((platform) => (
                  <option key={platform.id} value={platform.id}>
                    {platform.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 text-base font-bold"
            >
              {loading ? "Submitting…" : "Submit Referral"}
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-sm text-gray-500 hover:text-gray-300"
            >
              Cancel
            </button>
          </form>

          {message && (
            <p className="mt-4 text-base font-medium text-accent-400">
              {message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}