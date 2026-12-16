import clsx from "clsx";
import type { Product } from "@/types/database";

export default function ProductSelectionRow({
  product,
  selected,
  onToggle,
}: {
  product: Product;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={clsx(
        "card flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition",
        selected ? "border-accent-500 ring-1 ring-accent-500" : "hover:border-base-500"
      )}
    >
      <div className="min-w-0">
        <p className="truncate font-medium text-gray-100">{product.name}</p>
        {product.offer && (
          <p className="mt-0.5 truncate text-xs text-accent-400">{product.offer}</p>
        )}
      </div>

      <span
        className={clsx(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs",
          selected
            ? "border-accent-500 bg-accent-500 text-white"
            : "border-base-500 text-transparent"
        )}
      >
        ✓
      </span>
    </button>
  );
}
