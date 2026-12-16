import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/authz";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // This is the real security boundary: role is read from the
  // `profiles` table on the server, never trusted from the browser.
  // RLS policies enforce the same rule again at the database layer, so
  // even a direct API/database call from a non-admin is rejected.
  const admin = await requireAdmin();

  if (!admin) {
    redirect("/");
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-accent-500/30 bg-accent-500/10 px-4 py-2 text-sm text-accent-400">
        🐋 Blue Whale Casino Admin — signed in as {admin.username}
      </div>
      {children}
    </div>
  );
}
