import SubmissionsManager from "@/components/SubmissionsManager";

export default function AdminSubmissionsPage() {
  // Auth is already enforced by src/app/admin/layout.tsx (requireAdmin());
  // RLS on submissions/submission_items enforces it again at the database level.
  return <SubmissionsManager />;
}
