import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/authz";
import { createAdminClient } from "@/lib/supabase/admin";
import { SUB_AGENT_PERMISSIONS } from "@/types/database";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    // Real server-side authorization check — never trust the browser.
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const { name, description, instructions, email, password, enabled, permissions } = body as {
      name?: string;
      description?: string;
      instructions?: string;
      email?: string;
      password?: string;
      enabled?: boolean;
      permissions?: string[];
    };

    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json(
        { error: "Name, login email, and initial password are required." },
        { status: 400 }
      );
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    const safePermissions = Array.isArray(permissions)
      ? permissions.filter((p): p is (typeof SUB_AGENT_PERMISSIONS)[number] =>
          (SUB_AGENT_PERMISSIONS as readonly string[]).includes(p)
        )
      : [];

    // createAdminClient() throws a clear error if SUPABASE_SERVICE_ROLE_KEY
    // isn't configured — caught below so the browser gets a real message
    // instead of a raw 500/HTML response.
    const adminClient = createAdminClient();

    // Create the real Supabase Auth account server-side. The
    // service-role key never leaves this route handler.
    const { data: authUser, error: authError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { account_type: "sub_agent", display_name: name },
    });

    if (authError || !authUser?.user) {
      const message = authError?.message?.toLowerCase().includes("already")
        ? "That email is already in use by another account."
        : authError?.message ?? "Could not create the sub-agent's login account.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { data: row, error: insertError } = await adminClient
      .from("sub_agents")
      .insert({
        name: name.trim(),
        description: description?.trim() || null,
        instructions: instructions?.trim() || null,
        enabled: enabled ?? true,
        auth_user_id: authUser.user.id,
        email,
        permissions: safePermissions,
      })
      .select()
      .single();

    if (insertError) {
      // Roll back the auth account so we don't leave an orphaned login
      // with no matching sub-agent record.
      await adminClient.auth.admin.deleteUser(authUser.user.id);

      // Most common cause: 06_major_update.sql hasn't been run yet, so
      // auth_user_id/email/permissions don't exist on sub_agents.
      const message = insertError.message.includes("column")
        ? `${insertError.message} — has supabase/06_major_update.sql been run in the SQL Editor?`
        : insertError.message;

      return NextResponse.json({ error: message }, { status: 400 });
    }

    return NextResponse.json({ data: row });
  } catch (err) {
    // Guarantees the browser always gets valid JSON with a real message
    // (e.g. "SUPABASE_SERVICE_ROLE_KEY is not set...") instead of an
    // unhandled 500 that fails res.json() on the client.
    const message = err instanceof Error ? err.message : "Unexpected server error while creating the sub-agent.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
