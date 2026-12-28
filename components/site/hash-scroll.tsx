"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { scrollToHash } from "@/lib/utils";

/** Corrects native `#hash` landing on load, back/forward, and other-page links. */
export function HashScroll() {
  const pathname = usePathname();

  useEffect(() => {
    function onPopState() {
      if (location.hash.length > 1) scrollToHash(location.hash);
    }

    const timer = window.setTimeout(onPopState, 80);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", onPopState);
    };
  }, [pathname]);

  return null;
}
