import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/supabase/authz";

export async function GET() {
  const profile = await getCurrentProfile();

  // Only the main admin can access customer emails.
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = createAdminClient();

  // Use the Supabase Admin API server-side to read auth emails.
  const { data, error } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const emails = Object.fromEntries(
    data.users.map((u) => [u.id, u.email ?? null])
  );

  return NextResponse.json({ emails });
}