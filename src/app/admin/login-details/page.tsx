import LoginDetailsManager from "@/components/LoginDetailsManager";
import { requireAdmin } from "@/lib/supabase/authz";

export default async function AdminLoginDetailsPage() {
  const admin = await requireAdmin();

  if (!admin) return null;

  return <LoginDetailsManager />;
}
