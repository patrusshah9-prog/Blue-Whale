"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminNotificationBadge() {
  const supabase = createClient();
  const [count, setCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function setup() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !mounted) return;

      const userId = user.id;

      async function loadCount() {
        if (!mounted) return;

        const { count } = await supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("is_read", false);

        if (mounted) {
          setCount(count ?? 0);
        }
      }

      await loadCount();

      if (!mounted) return;

      channel = supabase
        .channel(`admin-notification-badge-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          () => {
            loadCount();
          }
        )
        .subscribe();
    }

    setup();

    return () => {
      mounted = false;

      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  if (count === 0) return null;

  return (
    <Link
      href="/notifications"
      className="flex items-center gap-2 rounded-xl border border-accent-500/40 bg-accent-500/10 px-3 py-1.5 text-sm font-medium text-accent-400 hover:bg-accent-500/20"
    >
      🔔 {count} new notification{count === 1 ? "" : "s"} need attention
    </Link>
  );
}