import OffersManager from "@/components/OffersManager";

export default function AdminOffersPage() {
  // Auth is already enforced by src/app/admin/layout.tsx (requireAdmin());
  // RLS on the offers table enforces it again at the database level.
  return <OffersManager />;
}
