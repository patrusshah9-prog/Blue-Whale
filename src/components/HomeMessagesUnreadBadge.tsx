"use client";
import { useNotifications } from "@/components/notifications/NotificationProvider";
export default function HomeMessagesUnreadBadge() {
  const { unreadMessages } = useNotifications();
  if (unreadMessages <= 0) {
    return null;
  }
  return (
    <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-base-950">
      {unreadMessages} New
    </span>
  );
}