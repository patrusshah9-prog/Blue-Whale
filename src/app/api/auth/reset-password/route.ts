import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTransporter, getMailFrom, getSupportEmail } from "@/lib/mailer";
import { resetPasswordEmail, setPasswordEmail } from "@/lib/email-templates";
import { findUserByEmail } from "@/lib/auth-users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  return new URL(request.url).origin;
}

/**
 * Sends the "Reset your password" email ourselves (Blue Whale Casino branding,
 * from admin@bluewhaleslots.com) instead of using Supabase's template.
 * Always answers { ok: true } for a well-formed address so the response does
 * not reveal whether an account exists for that email.
 */
export async function POST(request: Request) {
  let payload: { email?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json(
      { ok: false, message: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.error("[reset-password] SMTP is not configured (SMTP_HOST / SMTP_USER / SMTP_PASS).");
    return NextResponse.json({ ok: true });
  }

  try {
    const admin = createAdminClient();
    const user = await findUserByEmail(admin, email);

    if (user) {
      const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
        type: "recovery",
        email,
      });
      const hashedToken = linkData?.properties?.hashed_token;

      if (linkError || !hashedToken) {
        console.error("[reset-password] generateLink failed:", linkError?.message);
        return NextResponse.json({ ok: true });
      }

      const origin = getOrigin(request);
      const resetUrl = `${origin}/auth/confirm?token_hash=${encodeURIComponent(hashedToken)}&type=recovery`;
      const username =
        (user.user_metadata?.username as string | undefined) ||
        (user.user_metadata?.display_name as string | undefined) ||
        email.split("@")[0];

      // Accounts that have never signed in (e.g. a freshly created admin
      // login) get a friendly "set your password" email instead of the
      // "you asked to reset" wording.
      const template = user.last_sign_in_at
        ? resetPasswordEmail(username, resetUrl)
        : setPasswordEmail(username, resetUrl);
      const { subject, html, text } = template;
      const info = await transporter.sendMail({
        from: getMailFrom(),
        to: email,
        replyTo: getSupportEmail(),
        subject,
        html,
        text,
      });
      if (info.rejected && info.rejected.length > 0) {
        console.error("[reset-password] sendMail rejected:", info.rejected);
      }
    }
  } catch (err) {
    console.error("[reset-password] error:", err);
  }

  return NextResponse.json({ ok: true });
}
