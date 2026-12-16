"use client";

import { useSyncExternalStore } from "react";

/** `matchMedia` as an external store. False on the server and during hydration. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** SPEC §3 breakpoint: PC layout from 1024px. */
export const PC_QUERY = "(min-width: 1024px)";
