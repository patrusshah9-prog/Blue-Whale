"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function NavigationLoadingBar() {
  const pathname = usePathname();
  const router = useRouter();

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest("a");

      if (!link) return;

      const href = link.getAttribute("href");

      if (!href) return;
      if (link.target === "_blank") return;
      if (href.startsWith("#")) return;
      if (href.startsWith("http")) return;
      if (href.startsWith("mailto:")) return;
      if (href.startsWith("tel:")) return;

      const url = new URL(href, window.location.origin);

      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;

      setLoading(true);
    };

    document.addEventListener("click", handleClick);

    return () => {
      document.removeEventListener("click", handleClick);

      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, []);

  useEffect(() => {
    setLoading(false);
  }, [pathname, router]);

  if (!loading) return null;

  return (
    <div
      className="fixed left-0 right-0 top-0 z-[9999] h-[3px] overflow-hidden"
      aria-hidden="true"
    >
      <div className="navigation-loading-bar h-full w-[35%] rounded-r-full bg-gradient-to-r from-ocean-400 via-ocean-300 to-accent-400" />
    </div>
  );
}