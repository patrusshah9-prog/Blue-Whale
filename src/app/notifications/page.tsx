"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { LoadingSpinner, EmptyState } from "@/components/Feedback";
import type { AppNotification } from "@/types/database";
import clsx from "clsx";

type NotificationWithImage = AppNotification & {
  image_url?: string | null;
};

export default function NotificationsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<NotificationWithImage[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setItems((data as NotificationWithImage[]) ?? []);
      setLoading(false);

      channel = supabase
        .channel(`notifications-page-${user.id}-${Date.now()}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            const newNotification =
              payload.new as NotificationWithImage;

            setItems((prev) => {
              if (prev.some((item) => item.id === newNotification.id)) {
                return prev;
              }

              return [newNotification, ...prev];
            });
          }
        )
        .subscribe();
    }

    load();

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function markRead(id: string) {
    setOpenId((prev) => (prev === id ? null : id));

    const item = items.find((i) => i.id === id);

    if (item && !item.is_read) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id);

      setItems((prev) =>
        prev.map((i) =>
          i.id === id ? { ...i, is_read: true } : i
        )
      );
    }
  }

  async function markAllRead() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (!error) {
      setItems((prev) =>
        prev.map((item) => ({
          ...item,
          is_read: true,
        }))
      );
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading notifications…" />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-white">
          Notifications
        </h1>

        {items.some((item) => !item.is_read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="btn-secondary whitespace-nowrap px-3 py-2 text-sm"
          >
            Mark all as read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="You'll see updates here about your submissions and requests."
        />
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => markRead(n.id)}
              className={clsx(
                "card block w-full p-4 text-left transition",
                !n.is_read && "border-accent-500/50"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <p
                  className={clsx(
                    "font-medium",
                    n.is_read ? "text-gray-300" : "text-white"
                  )}
                >
                  {n.title}
                </p>

                {!n.is_read && (
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent-500" />
                )}
              </div>

              <p className="mt-1 text-xs text-gray-500">
                {new Date(n.created_at).toLocaleString()}
              </p>

              {openId === n.id && (
                <div className="mt-2 space-y-3">
                  <p className="whitespace-pre-line text-sm text-gray-400">
                    {n.message}
                  </p>

                  {n.image_url && (
                    <div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={n.image_url}
                        alt="Payment proof"
                        className="max-h-96 w-full rounded-xl border border-base-700 object-contain bg-base-900"
                      />
                    </div>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}