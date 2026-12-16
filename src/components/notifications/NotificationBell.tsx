"use client";

import Link from "next/link";
import { useNotifications } from "./NotificationProvider";

export default function NotificationBell({
  className = "",
}: {
  className?: string;
}) {
  const { unreadCount } = useNotifications();

  return (
    <Link
      href="/notifications"
      className={`relative inline-flex text-gray-300 hover:text-white ${className}`}
    >
      <span aria-hidden>🔔</span>

      {unreadCount !== null && unreadCount > 0 && (
        <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-base-950">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}