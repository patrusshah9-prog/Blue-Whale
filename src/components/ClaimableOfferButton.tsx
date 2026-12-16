"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { Product } from "@/types/database";

interface ClaimableOfferButtonProps {
  offerId: string;
  buttonText: string;
  title: string;
  description: string | null;
}

type Claim = {
  id: string;
  status: "pending" | "approved" | "rejected" | "completed";
  product_id: string | null;
  approval_message: string | null;
  completion_message: string | null;
};

export default function ClaimableOfferButton({
  offerId,
  buttonText,
  title,
  description,
}: ClaimableOfferButtonProps) {
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [claim, setClaim] = useState<Claim | null>(null);

  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [facebookUrl, setFacebookUrl] = useState<string | null>(null);

  useEffect(() => {
    async function loadClaim() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("offer_claims")
        .select(
          "id, status, product_id, approval_message, completion_message"
        )
        .eq("claimable_offer_id", offerId)
        .eq("user_id", user.id)
        .maybeSingle();

      setClaim(data ?? null);
      setLoading(false);
    }

    async function loadFacebookLink() {
      const { data } = await supabase
        .from("social_links")
        .select("url, platform_name")
        .eq("enabled", true)
        .ilike("platform_name", "facebook")
        .order("display_order", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (data?.url) {
        setFacebookUrl(data.url);
      }
    }

    loadClaim();
    loadFacebookLink();

    const channel = supabase
      .channel(`offer-claim-${offerId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "offer_claims",
          filter: `claimable_offer_id=eq.${offerId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newClaim = payload.new as Claim;
            setClaim(newClaim);
          }

          if (payload.eventType === "UPDATE") {
            const updatedClaim = payload.new as Claim;
            setClaim(updatedClaim);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerId]);

  async function submitClaim() {
    setSubmitting(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSubmitting(false);
      router.push("/login");
      return;
    }

    const { data, error } = await supabase
      .from("offer_claims")
      .insert({
        claimable_offer_id: offerId,
        user_id: user.id,
        product_id: null,
        status: "pending",
      })
      .select(
        "id, status, product_id, approval_message, completion_message"
      )
      .single();

    if (error) {
      if (error.code === "23505") {
        setError("You have already claimed this offer.");
      } else {
        setError(error.message);
      }

      setSubmitting(false);
      return;
    }

    if (data) {
      setClaim({
        id: data.id,
        status: data.status as Claim["status"],
        product_id: data.product_id ?? null,
        approval_message: data.approval_message ?? null,
        completion_message: data.completion_message ?? null,
      });
    }

    // Close the long task instructions.
    setOpen(false);
    setSubmitting(false);

    // Keep the customer on this page and bring them directly
    // back to the Special Offer section.
    requestAnimationFrame(() => {
      const offerSection = document.getElementById(
        "claimable-offers"
      );

      if (offerSection) {
        offerSection.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    });

    // Refresh server-rendered data without navigating away.
    router.refresh();
  }

  async function openPlatformSelector() {
    setError(null);
    setLoadingProducts(true);
    setOpen(true);

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("enabled", true)
      .order("display_order", { ascending: true });

    if (error) {
      setError("Could not load games. Please try again.");
    } else {
      setProducts((data as Product[]) ?? []);
    }

    setLoadingProducts(false);
  }

  async function handlePlatformSelect(productId: string) {
    if (!claim) return;

    setSubmitting(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Please log in again.");
      setSubmitting(false);
      return;
    }

    const { error } = await supabase
      .from("offer_claims")
      .update({
        product_id: productId,
      })
      .eq("id", claim.id)
      .eq("user_id", user.id);

    if (error) {
      setError(error.message);
      setSubmitting(false);
      return;
    }

    setClaim((current) =>
      current
        ? {
            ...current,
            product_id: productId,
          }
        : current
    );

    setOpen(false);
    setSubmitting(false);
    router.refresh();

    requestAnimationFrame(() => {
      const offerSection = document.getElementById(
        "claimable-offers"
      );

      if (offerSection) {
        offerSection.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    });
  }

  if (loading) {
    return null;
  }

  /*
   * PENDING
   */
  if (claim?.status === "pending") {
    return (
      <div className="mt-5 text-center">
        <div className="text-lg font-extrabold text-base-950">
          ⏳ Claim Submitted
        </div>

        <p className="mt-2 text-sm font-medium text-base-950/80">
          Your FREEPLAY tasks are being verified.
        </p>

        <p className="mt-2 text-xs font-medium text-base-950/70">
          Please wait for approval.
        </p>
      </div>
    );
  }

  /*
   * APPROVED — GAME NOT SELECTED
   */
  if (claim?.status === "approved" && !claim.product_id) {
    if (open) {
      return (
        <div className="mt-5 text-center">
          <h2 className="text-2xl font-black tracking-tight text-yellow-500">
            Choose Your Game
          </h2>

          <p className="mt-2 text-sm font-medium text-white/80">
            Select the game you want for your FREEPLAY.
          </p>

          {loadingProducts || submitting ? (
            <div className="py-8 text-sm text-white/70">
              {submitting ? "Saving…" : "Loading games…"}
            </div>
          ) : products.length === 0 ? (
            <div className="py-8 text-sm text-white/70">
              No games are available right now.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-3">
              {products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => handlePlatformSelect(product.id)}
                  className="rounded-xl bg-yellow-500/10 px-4 py-3 text-sm font-bold text-yellow-400 transition hover:bg-yellow-500/20 hover:text-yellow-300"
                >
                  {product.name}
                </button>
              ))}
            </div>
          )}

          {error && (
            <p className="mt-4 text-sm text-red-400">
              {error}
            </p>
          )}

          {!submitting && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
              className="mt-6 rounded-xl bg-black/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-black/40"
            >
              Cancel
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="mt-5 text-center">
        <div className="text-lg font-extrabold text-base-950">
          ✅ Approved
        </div>

        {claim.approval_message && (
          <p className="mt-2 text-sm font-medium text-base-950/80">
            {claim.approval_message}
          </p>
        )}

        <p className="mt-2 text-sm font-medium text-base-950/80">
          Your FREEPLAY has been approved.
        </p>

        <button
          type="button"
          onClick={openPlatformSelector}
          className="mt-5 rounded-xl bg-yellow-500 px-6 py-3 text-sm font-extrabold text-base-950 shadow-[0_0_15px_rgba(234,179,8,0.3)] transition hover:bg-yellow-400"
        >
          Choose Game
        </button>
      </div>
    );
  }

  /*
   * APPROVED — GAME ALREADY SELECTED
   */
  if (claim?.status === "approved" && claim.product_id) {
    return (
      <div className="mt-5 text-center">
        <div className="text-lg font-extrabold text-base-950">
          ✅ Approved
        </div>

        {claim.approval_message && (
          <p className="mt-2 text-sm font-medium text-base-950/80">
            {claim.approval_message}
          </p>
        )}

        <p className="mt-3 text-sm font-semibold text-base-950/80">
          Your FREEPLAY is being processed.
        </p>

        <p className="mt-1 text-xs font-medium text-base-950/70">
          Please wait for the completion message and login details.
        </p>
      </div>
    );
  }

  /*
   * REJECTED
   */
  if (claim?.status === "rejected") {
    return (
      <div className="mt-5 text-center">
        <div className="text-lg font-extrabold text-base-950">
          ❌ Claim Not Approved
        </div>

        <p className="mt-2 text-sm font-medium text-base-950/80">
          Your FREEPLAY claim was not approved.
        </p>

        <p className="mt-1 text-xs font-medium text-base-950/70">
          Please check your notifications for more information.
        </p>
      </div>
    );
  }

  /*
   * COMPLETED
   */
  if (claim?.status === "completed") {
    return (
      <div className="mt-5 text-center">
        <div className="text-lg font-extrabold text-base-950">
          🎉 FREEPLAY Completed
        </div>

        {claim.completion_message && (
          <div className="mt-3 rounded-xl bg-black/10 p-4 text-sm font-medium text-base-950/90">
            {claim.completion_message}
          </div>
        )}
      </div>
    );
  }

  /*
   * INITIAL OFFER — TASK INSTRUCTIONS
   */
  if (open) {
    return (
      <div className="mt-5 text-center">
        <h2 className="text-2xl font-black tracking-tight text-yellow-500">
          🎁 $5 FREEPLAY TASK
        </h2>

        <p className="mt-2 text-sm font-medium text-white/80">
          Complete the tasks below to qualify for your FREEPLAY.
        </p>

        <div className="mx-auto mt-6 max-w-xl space-y-4 text-left">
          <div className="rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="font-bold text-white">
              1. Follow our Facebook page
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="font-bold text-white">
              2. Like & comment on our pinned post.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="font-bold text-white">
              3. Share the pinned post & tag 5 friends.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="font-bold text-white">
              4. Leave us a Facebook review.
            </p>
          </div>

          <div className="rounded-xl border border-accent-400/20 bg-accent-500/10 p-4">
            <p className="font-bold text-white">
              📸 5. Send a screenshot of your completed tasks
              to our Facebook Messenger.
            </p> <br />
            <p className="font-bold text-white">
              6. After submitting the screenshot, return to the website and click “Submit Completed.” Then wait for approval before choosing games.
            </p>

            {facebookUrl ? (
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-sm font-semibold text-yellow-400 hover:text-yellow-300 hover:underline"
              >
                Open Facebook Page →
              </a>
            ) : (
              <p className="mt-2 text-xs text-white/50">
                Facebook link is currently unavailable.
              </p>
            )}
          </div>
          
        </div>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-white/70">
          ✅ Once verified and approved, you’ll be eligible to
          claim your <strong className="text-white">$5 FREEPLAY</strong>.
        </p>

        {error && (
          <p className="mt-4 text-sm font-semibold text-red-400">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={submitClaim}
          disabled={submitting}
          className="mt-6 rounded-xl bg-yellow-500 px-7 py-3 text-sm font-extrabold text-base-950 shadow-[0_0_15px_rgba(234,179,8,0.3)] transition hover:bg-yellow-400 disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit Completed Tasks"}
        </button>

        {!submitting && (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setError(null);
            }}
            className="ml-3 mt-6 rounded-xl bg-black/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-black/40"
          >
            Back
          </button>
        )}
      </div>
    );
  }

  /*
   * INITIAL OFFER
   */
  return (
    <>
      <h3 className="relative z-50 text-4xl font-black tracking-tight text-yellow-500 sm:text-5xl">
        {title || "Welcome Offer"}
      </h3>

      <p className="relative z-50 mx-auto mt-3 max-w-md text-sm font-semibold leading-relaxed text-white/90 sm:text-base">
        {description || "Available for new players"}
      </p>

      <button
        type="button"
        onClick={async () => {
          setError(null);

          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (!user) {
            setError("Please sign up and log in to claim this offer.");
            return;
          }

          setOpen(true);
        }}
        className="relative z-50 mt-5 rounded-xl bg-yellow-500 px-6 py-3 text-sm font-extrabold text-base-950 shadow-[0_0_15px_rgba(234,179,8,0.3)] transition hover:bg-yellow-400"
      >
        {buttonText || "Claim Now"}
      </button>

      {error && (
        <p className="relative z-50 mt-4 text-sm font-semibold text-yellow-300">
          {error}
        </p>
      )}
    </>
  );
}