import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-base-700/60 bg-base-950/80 py-8">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <p className="brand-title flex items-center justify-center gap-1.5 text-sm text-gray-300">
          <img
  src="/logo.png"
  alt="Blue Whale Casino"
  className="h-8 w-8 rounded-full object-cover ring-1 ring-accent-500/40"
/>
          <span className="text-ocean-300">Blue Whale</span>
          <span className="text-accent-400">Casino</span>
        </p>

        <nav className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-gray-500">
          <Link href="/about" className="hover:text-gray-300">About</Link>
          <Link href="/contact" className="hover:text-gray-300">Contact</Link>
          <Link href="/privacy" className="hover:text-gray-300">Privacy</Link>
          <Link href="/terms" className="hover:text-gray-300">Terms</Link>
        </nav>

        <p className="mt-3 text-xs text-gray-500">
          Email:{" "}
          <a
            href="mailto:admin@bluewhaleslots.com"
            className="text-ocean-300 hover:underline"
          >
            admin@bluewhaleslots.com
          </a>
        </p>

        <p className="mt-2 text-xs text-gray-600">
          © {new Date().getFullYear()} Blue Whale Casino. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
