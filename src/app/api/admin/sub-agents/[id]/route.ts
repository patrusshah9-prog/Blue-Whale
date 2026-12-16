import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/authz";
export const dynamic = "force-dynamic";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const password = body?.password as string | undefined;

    if (!password || password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    const adminClient = createAdminClient();

    const { data: agent, error: fetchError } = await adminClient
      .from("sub_agents")
      .select("auth_user_id")
      .eq("id", params.id)
      .single();

    if (fetchError || !agent?.auth_user_id) {
      return NextResponse.json(
        { error: "This sub-agent has no linked login account to reset." },
        { status: 400 }
      );
    }

    const { error } = await adminClient.auth.admin.updateUserById(agent.auth_user_id, { password });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error while resetting the password.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    const adminClient = createAdminClient();

    const { data: agent } = await adminClient
      .from("sub_agents")
      .select("auth_user_id")
      .eq("id", params.id)
      .single();

    // Remove the Auth account first (if the account was already deleted
    // from the Supabase dashboard directly, this simply no-ops).
    if (agent?.auth_user_id) {
      await adminClient.auth.admin.deleteUser(agent.auth_user_id);
    }

    const { error } = await adminClient.from("sub_agents").delete().eq("id", params.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error while deleting the sub-agent.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
