"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Friendly fallback for unexpected server errors (for example a temporary
 * database hiccup) instead of the framework's generic crash screen.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app error]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="text-5xl" aria-hidden="true">
        🐋
      </div>

      <h1 className="brand-title mt-4 text-2xl font-bold text-ocean-300">
        Something went wrong
      </h1>

      <p className="mt-3 text-sm text-gray-400">
        We hit an unexpected error while loading this page. Please try again in
        a moment.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => reset()} className="btn-primary px-6">
          Try again
        </button>

        <Link href="/" className="btn-secondary inline-flex items-center px-6">
          Back to home
        </Link>
      </div>
    </div>
  );
}
