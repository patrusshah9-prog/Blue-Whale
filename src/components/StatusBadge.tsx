import clsx from "clsx";

const STYLES: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  approved: "bg-green-500/15 text-green-400 border-green-500/30",
  completed: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  rejected: "bg-red-500/15 text-red-400 border-red-500/30",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={clsx(
        "inline-block rounded-full border px-2.5 py-1 text-xs font-medium capitalize",
        STYLES[status] ?? "bg-gray-500/15 text-gray-400 border-gray-500/30"
      )}
    >
      {status}
    </span>
  );
}
