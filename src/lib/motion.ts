import type { Transition } from "framer-motion";

/** The one spring for layout pills, chapter expand / collapse and drawers. */
export const SPRING: Transition = { type: "spring", stiffness: 380, damping: 30 };

/** Gap between staggered ring and bar fills (seconds). */
export const STAGGER_S = 0.06;

/** Root lens color change: quick enough to feel direct, slow enough to read as a change. */
export const LENS_FADE_MS = 180;

/** The press feedback on word tiles, options and primary buttons. */
export const TAP_SCALE = 0.97;

/* ------------------------------------------------------------------------------------------------------------
 * Screen and state transitions. Every one animates only transform, opacity or an SVG path length, stays in the
 * 160–420ms band (the post-lesson ignition is the one longer, once-per-completion payoff), never blocks a tap,
 * and drops to a short opacity fade (or nothing) under `prefers-reduced-motion: reduce`.
 * ---------------------------------------------------------------------------------------------------------- */

/** The settle curve shared by every screen transition (a soft quint ease-out). */
export const EASE_SETTLE = [0.22, 1, 0.36, 1] as const;

/** Screen transition timings (milliseconds). */
export const ROUTE_MS = {
  /** Optical Aperture Focus: the Journey leans in and dims before a standard lesson opens. */
  lessonExit: 100,
  /** Eclipse Reveal: the same lean, held a touch longer while the capstone's gold ring starts to spread. */
  capstoneExit: 140,
  /** The lesson stage settling into focus. */
  lessonIn: 220,
  /** The capstone story gliding up into view. */
  capstoneIn: 280,
  /** The capstone's gold ring pulse (it keeps spreading over the route change). */
  capstonePulse: 420,
  /** Whisper Crossfade between Journey and Root Codex. */
  tab: 160,
  /** The Journey pulling back into place on the way home from a lesson. */
  pullBack: 240,
  /** The only motion left under reduced motion: a calm opacity fade. */
  reduced: 120,
  /** If a navigation hasn't landed by now, the leaned-in Journey and the header return to rest. */
  exitSafety: 1500,
} as const;

/** Crisp Sheet Spring: the Daily Warm-Up panel. */
export const SHEET_SPRING: Transition = { type: "spring", stiffness: 420, damping: 32 };

/** Tight Directional Glide between lesson steps (seconds and pixels). */
export const STEP_GLIDE = { in: 0.18, out: 0.14, enterX: 16, exitX: 12 } as const;

/**
 * Post-Lesson Constellation Ignition (seconds from the Journey's arrival): the pull-back, a beat, the finished
 * node igniting with its halo, the gold leg drawing on toward Up next (overlapping the halo by 120ms), and the
 * next node breathing into focus.
 */
export const IGNITION = {
  delay: 0.15,
  halo: 0.5,
  drawDelay: 0.15 + 0.5 - 0.12,
  draw: 0.55,
  focusDelay: 0.15 + 0.5 - 0.12 + 0.42,
  focus: 0.4,
  /** When the ignition layer clears itself (ms): everything above has settled. */
  totalMs: 1600,
} as const;

/** True when the device asks for reduced motion (always false on the server). */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
