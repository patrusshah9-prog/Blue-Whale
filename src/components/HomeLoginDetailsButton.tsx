"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function HomeLoginDetailsButton() {
  const supabase = createClient();

  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    let channel:
      | ReturnType<typeof supabase.channel>
      | null = null;

    async function loadUnread(userId: string) {
      const { count, error } = await supabase
        .from("customer_login_details")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq("user_id", userId)
        .eq("is_read", false);

      if (!active) return;

      if (error) {
        console.error(
          "Login Details unread error:",
          error
        );
        return;
      }

      setUnreadCount(count ?? 0);
    }

    async function setup() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !active) {
        setUnreadCount(0);
        return;
      }

      await loadUnread(user.id);

      channel = supabase
        .channel(`login-details-realtime-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "customer_login_details",
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            console.log(
              "🔐 LOGIN DETAILS REALTIME EVENT:",
              payload
            );

            loadUnread(user.id);
          }
        )
        .subscribe((status) => {
          console.log(
            "🔐 LOGIN DETAILS REALTIME STATUS:",
            status
          );
        });
    }

    setup();

    return () => {
      active = false;

      if (channel) {
        supabase.removeChannel(channel);
      }
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex justify-center">
      <Link
        href="/login-details"
        className="relative inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-base-900/80 px-5 py-2.5 text-sm font-semibold text-gray-200 shadow-lg transition-all duration-200 hover:border-accent-400 hover:bg-base-800 hover:text-accent-400"
      >
        <span>🔐</span>

        <span>Login Details</span>

        {unreadCount > 0 && (
          <span className="min-w-6 rounded-full bg-accent-500 px-2 py-0.5 text-center text-xs font-black text-base-950">
            {unreadCount}
          </span>
        )}
      </Link>
    </div>
  );
}