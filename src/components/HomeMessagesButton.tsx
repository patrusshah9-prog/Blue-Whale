import Link from "next/link";
import { getCurrentProfile } from "@/lib/supabase/authz";
import HomeMessagesUnreadBadge from "@/components/HomeMessagesUnreadBadge";

export default async function HomeMessagesButton() {
  const profile = await getCurrentProfile();

  if (profile?.role !== "customer") {
    return null;
  }

  return (
    <div className="mt-3 h-[42px]">
      <Link
        href="/messages"
        className="btn-secondary inline-flex items-center gap-2 px-8 text-base"
      >
        💬 Messages
        <HomeMessagesUnreadBadge />
      </Link>
    </div>
  );
}