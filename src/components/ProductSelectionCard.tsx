import clsx from "clsx";
import type { Product } from "@/types/database";

export default function ProductSelectionCard({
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
        "card relative overflow-hidden text-left transition",
        selected ? "border-accent-500 ring-1 ring-accent-500" : "hover:border-base-500"
      )}
    >
      <div className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold"
        style={{
          borderColor: selected ? "#7c5cff" : "#2a2a3a",
          backgroundColor: selected ? "#7c5cff" : "rgba(23,23,34,0.8)",
          color: "white",
        }}
      >
        {selected ? "✓" : ""}
      </div>
      <div className="aspect-[4/3] w-full bg-base-700">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-500">
            No image
          </div>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-medium text-gray-100">{product.name}</h3>
        {product.offer && (
          <p className="mt-0.5 text-xs text-accent-400">{product.offer}</p>
        )}
      </div>
    </button>
  );
}
