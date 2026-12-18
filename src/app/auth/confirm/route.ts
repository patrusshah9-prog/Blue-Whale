import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // "recovery" links (forgot password) -> /reset-password.
  // Everything else (signup confirmation, email change, magic link) -> /login.
  const isRecovery = type === "recovery";
  const successPath = isRecovery ? "/reset-password" : "/login?verified=1";
  const errorPath = isRecovery
    ? "/reset-password?error=invalid_or_expired"
    : "/login?error=verification_failed";

  if (token_hash && type) {
    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });

    if (error) {
      console.error("VERIFY OTP ERROR:", error.message);
    }

    if (!error) {
      return NextResponse.redirect(new URL(successPath, request.url));
    }
  }

  return NextResponse.redirect(new URL(errorPath, request.url));
}
