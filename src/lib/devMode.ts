"use client";

import { useDevToolsVisible } from "@/store/devMode";

/**
 * Whether the hidden QA tools are showing (`?dev=1` for this tab, the 5-tap Settings gesture, or Dev Mode on).
 * The state lives in `src/store/devMode.ts`; always false on the server and the first client render.
 */
export function useDevMode(): boolean {
  return useDevToolsVisible();
}
