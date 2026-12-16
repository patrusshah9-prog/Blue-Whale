"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  LoadingSpinner,
  ErrorState,
} from "@/components/Feedback";

type LoginDetail = {
  id: string;
  game_name: string;
  login_id: string;
  login_password: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
};

export default function LoginDetailsPage() {
  const supabase = createClient();

  const [loading, setLoading] =
    useState(true);

  const [details, setDetails] =
    useState<LoginDetail[]>([]);

  const [error, setError] =
    useState<string | null>(null);

  const [copied, setCopied] =
    useState<string | null>(null);

  async function loadDetails(
    userId: string,
    markUnreadAsRead = true
  ) {
    const { data, error: detailsError } =
      await supabase
        .from("customer_login_details")
        .select(
          "id, game_name, login_id, login_password, is_read, created_at, updated_at"
        )
        .eq("user_id", userId)
        .order("updated_at", {
          ascending: false,
        });

    if (detailsError) {
      setError(detailsError.message);
      return;
    }

    let loadedDetails =
      (data as LoginDetail[]) ?? [];

    /*
     * Mark unread records as read BEFORE
     * displaying them.
     *
     * This prevents NEW from flashing.
     */
    if (
      markUnreadAsRead &&
      loadedDetails.length > 0
    ) {
      const unreadIds =
        loadedDetails
          .filter(
            (detail) =>
              !detail.is_read
          )
          .map(
            (detail) => detail.id
          );

      if (unreadIds.length > 0) {
        const { error: readError } =
          await supabase.rpc(
            "mark_customer_login_details_read",
            {
              detail_ids: unreadIds,
            }
          );

        if (readError) {
          console.error(
            "Could not mark login details as read:",
            readError
          );
        } else {
          loadedDetails =
            loadedDetails.map(
              (detail) =>
                unreadIds.includes(
                  detail.id
                )
                  ? {
                      ...detail,
                      is_read: true,
                    }
                  : detail
            );
        }
      }
    }

    setDetails(
      loadedDetails
    );
  }

  useEffect(() => {
    let active = true;

    let channel:
      | ReturnType<typeof supabase.channel>
      | null = null;

    async function setup() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (active) {
          setError(
            "Please log in to view your login details."
          );
          setLoading(false);
        }

        return;
      }

      /*
       * Initial load.
       */
      await loadDetails(
        user.id,
        true
      );

      if (!active) return;

      setLoading(false);

      /*
       * Realtime updates.
       */
      channel = supabase
        .channel(
          `customer-login-details-${user.id}`
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "customer_login_details",
            filter: `user_id=eq.${user.id}`,
          },
          async () => {
            if (!active) return;

            /*
             * New credentials are unread.
             * Load them and immediately mark them
             * read because the customer is already
             * viewing Login Details.
             */
            await loadDetails(
              user.id,
              true
            );
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "customer_login_details",
            filter: `user_id=eq.${user.id}`,
          },
          async () => {
            if (!active) return;

            /*
             * Credential changes appear immediately.
             */
            await loadDetails(
              user.id,
              true
            );
          }
        )
        .subscribe();
    }

    setup();

    return () => {
      active = false;

      if (channel) {
        supabase.removeChannel(
          channel
        );
      }
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function copyValue(
    value: string,
    type: string
  ) {
    try {
      await navigator.clipboard.writeText(
        value
      );

      setCopied(type);

      setTimeout(() => {
        setCopied(null);
      }, 1500);
    } catch {
      setCopied(null);
    }
  }

  if (loading) {
    return (
      <LoadingSpinner
        label="Loading login details…"
      />
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <ErrorState
          message={error}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-white">
          🔐 Login Details
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Your current game login details are shown below.
        </p>
      </div>

      {details.length === 0 ? (
        <div className="card p-6 text-center">
          <div className="text-3xl">
            🔐
          </div>

          <h2 className="mt-3 font-semibold text-gray-200">
            No Login Details Yet
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Your game login details will appear here once
            they are provided.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {details.map(
            (detail) => (
              <div
                key={detail.id}
                className="overflow-hidden rounded-2xl border border-accent-500/20 bg-base-900/80 shadow-lg"
              >
                <div className="flex items-center justify-between border-b border-white/10 bg-accent-500/5 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">
                      🎮
                    </span>

                    <h2 className="font-bold text-white">
                      {
                        detail.game_name
                      }
                    </h2>
                  </div>

                  {!detail.is_read && (
                    <span className="rounded-full bg-accent-500 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-base-950">
                      NEW
                    </span>
                  )}
                </div>

                <div className="space-y-4 p-5">
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Login ID
                    </p>

                    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-2">
                      <p className="min-w-0 flex-1 break-all px-2 text-sm font-semibold text-gray-100">
                        {
                          detail.login_id
                        }
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          copyValue(
                            detail.login_id,
                            `id-${detail.id}`
                          )
                        }
                        className="shrink-0 rounded-lg bg-accent-500/15 px-3 py-2 text-xs font-bold text-accent-400 transition hover:bg-accent-500/25"
                      >
                        {copied ===
                        `id-${detail.id}`
                          ? "Copied!"
                          : "Copy"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Password
                    </p>

                    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-2">
                      <p className="min-w-0 flex-1 break-all px-2 text-sm font-semibold text-gray-100">
                        {
                          detail.login_password
                        }
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          copyValue(
                            detail.login_password,
                            `password-${detail.id}`
                          )
                        }
                        className="shrink-0 rounded-lg bg-accent-500/15 px-3 py-2 text-xs font-bold text-accent-400 transition hover:bg-accent-500/25"
                      >
                        {copied ===
                        `password-${detail.id}`
                          ? "Copied!"
                          : "Copy"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}