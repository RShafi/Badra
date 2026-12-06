"use client";

/**
 * Dev Mode, kept apart from the game store on purpose: nothing here is part of `GameState`, so turning it
 * on or off can never touch `completedLessonIds`, unlocked words, FSRS cards, Ink or the milestone.
 *
 * Two switches:
 * - `toolsRevealed`: the hidden QA drawer is shown. Opt-in only: `?dev=1` (per tab, sessionStorage, as
 *   before; `?dev=0` hides it) or five quick taps on the Settings title.
 * - `devMode` ("Dev Mode (Unlock All)", default off): every lesson opens, lessons run as a free-navigation
 *   preview with a step jumper (nothing graded or saved), and `/roots` shows every root. Kept in its own
 *   localStorage key so a reload on a phone stays in Dev Mode while testing.
 *
 * "Exit Dev" turns both off and drops `?dev=1` from the URL: one tap back to the exact learner experience.
 * State starts false on the server and the first client render; `hydrateDevMode()` (AppShell) reads storage
 * after mount, so hydration always matches.
 */
import { create } from "zustand";

export const DEV_MODE_KEY = "badra-dev-mode";
/** The `?dev=1` tab flag (unchanged key from the original harness). */
export const DEV_TOOLS_KEY = "badra-dev";

interface DevModeState {
  devMode: boolean;
  toolsRevealed: boolean;
  setDevMode(enabled: boolean): void;
  toggleDevMode(): void;
  /** Shows the hidden QA drawer for this tab (the 5-tap gesture). */
  revealTools(): void;
  /** One tap back to the learner experience: Dev Mode off, drawer hidden, `?dev` dropped from the URL. */
  exitDev(): void;
}

const hasWindow = () => typeof window !== "undefined";

function writeFlag(storage: "local" | "session", key: string, on: boolean) {
  if (!hasWindow()) return;
  try {
    const s = storage === "local" ? window.localStorage : window.sessionStorage;
    if (on) s.setItem(key, "1");
    else s.removeItem(key);
  } catch {
    // Private mode / storage disabled: the switch still works for this page view.
  }
}

function readFlag(storage: "local" | "session", key: string): boolean {
  if (!hasWindow()) return false;
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key) === "1";
  } catch {
    return false;
  }
}

export const useDevModeStore = create<DevModeState>()((set, get) => ({
  devMode: false,
  toolsRevealed: false,
  setDevMode: (enabled) => {
    writeFlag("local", DEV_MODE_KEY, enabled);
    set({ devMode: enabled });
  },
  toggleDevMode: () => get().setDevMode(!get().devMode),
  revealTools: () => {
    writeFlag("session", DEV_TOOLS_KEY, true);
    set({ toolsRevealed: true });
  },
  exitDev: () => {
    writeFlag("local", DEV_MODE_KEY, false);
    writeFlag("session", DEV_TOOLS_KEY, false);
    set({ devMode: false, toolsRevealed: false });
    if (!hasWindow()) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("dev")) {
      url.searchParams.delete("dev");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
  },
}));

/**
 * Reads the persisted switches and the `?dev=` flag (`1` reveals the drawer for this tab, `0` hides it).
 * Called after mount and on every route change.
 */
export function hydrateDevMode() {
  if (!hasWindow()) return;
  const flag = new URLSearchParams(window.location.search).get("dev");
  if (flag === "1") writeFlag("session", DEV_TOOLS_KEY, true);
  if (flag === "0") writeFlag("session", DEV_TOOLS_KEY, false);
  const next = { devMode: readFlag("local", DEV_MODE_KEY), toolsRevealed: readFlag("session", DEV_TOOLS_KEY) };
  const cur = useDevModeStore.getState();
  if (cur.devMode !== next.devMode || cur.toolsRevealed !== next.toolsRevealed) useDevModeStore.setState(next);
}

/** Dev Mode (Unlock All) is on. */
export const useDevModeOn = () => useDevModeStore((s) => s.devMode);

/** The QA drawer is shown: tools revealed for this tab, or Dev Mode on (so it survives a reload). */
export const useDevToolsVisible = () => useDevModeStore((s) => s.toolsRevealed || s.devMode);
