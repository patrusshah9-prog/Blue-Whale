import Link from "next/link";
import type { Product } from "@/types/database";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/submit?product=${product.id}`}
      className="card block cursor-pointer overflow-hidden transition hover:border-accent-500/40 hover:shadow-accent-500/10 hover:-translate-y-0.5"
    >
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
      <div className="p-4">
        <h3 className="font-semibold text-gray-100">{product.name}</h3>
        {product.offer && (
          <p className="mt-1 text-sm text-accent-400">{product.offer}</p>
        )}
      </div>
    </Link>
  );
}
