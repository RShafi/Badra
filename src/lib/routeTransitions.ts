import { EASE_SETTLE, ROUTE_MS, prefersReducedMotion } from "./motion";

/**
 * The route-level beats (the Journey leaning in before a lesson, the Journey pulling back on the way home, the
 * Journey ↔ Root Codex crossfade) run as native Web Animations on transform and opacity. Without `fill` an
 * animation leaves no inline style behind once it ends or is cancelled, so a page can never be left dimmed,
 * shifted or transformed (which would also break `position: fixed` overlays inside it).
 */

const EASE = `cubic-bezier(${EASE_SETTLE.join(",")})`;

/**
 * Exit beats that hold their end pose. Kept here by reference: once Next hides a kept-alive route and shows it
 * again, Chrome can stop listing a filled animation in `getAnimations()` while its pose still applies, so
 * releasing them must not depend on that list.
 */
const held = new Set<Animation>();

/** Cancels every Web Animation on `el` (held exit beats included), returning it to its CSS rest. */
export function settle(el: Element | null | undefined) {
  if (!el) return;
  for (const a of held) {
    if ((a.effect as KeyframeEffect | null)?.target === el) {
      a.cancel();
      held.delete(a);
    }
  }
  if (typeof el.getAnimations === "function") for (const a of el.getAnimations()) a.cancel();
}

/** Releases every held exit beat (called whenever the route changes, and when the Journey is shown again). */
export function releaseExitBeats() {
  for (const a of held) a.cancel();
  held.clear();
}

function play(el: Element | null | undefined, frames: Keyframe[], ms: number, hold = false): Animation | null {
  if (!el || typeof (el as HTMLElement).animate !== "function") return null;
  const a = (el as HTMLElement).animate(frames, { duration: ms, easing: EASE, fill: hold ? "forwards" : "none" });
  if (hold) held.add(a);
  return a;
}

/** Whisper Crossfade: the main view settles 6px up as it fades in (opacity only under reduced motion). */
export function whisperIn(el: Element | null | undefined) {
  settle(el);
  if (prefersReducedMotion()) return play(el, [{ opacity: 0 }, { opacity: 1 }], ROUTE_MS.reduced);
  return play(el, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], ROUTE_MS.tab);
}

/** The Journey pulling back into place on arrival from a finished lesson (opacity only under reduced motion). */
export function pullBackIn(el: Element | null | undefined) {
  settle(el);
  if (prefersReducedMotion()) return play(el, [{ opacity: 0.6 }, { opacity: 1 }], ROUTE_MS.reduced);
  return play(el, [{ opacity: 0.6, transform: "scale(1.03)" }, { opacity: 1, transform: "none" }], ROUTE_MS.pullBack);
}

/**
 * Optical Aperture Focus, first half: the Journey leans forward and dims while the floating header glides up
 * and out. Both hold their end pose until the route changes. If the navigation hasn't landed after
 * `ROUTE_MS.exitSafety`, both return to rest, so a slow or failed navigation never leaves a dim page behind.
 * Callers skip this entirely under reduced motion (the route changes at once).
 */
export function leanIn(stage: Element | null | undefined, ms: number) {
  const header = document.querySelector('[data-qa="top-bar"] > nav');
  play(stage, [{ opacity: 1, transform: "none" }, { opacity: 0.35, transform: "scale(1.035)" }], ms, true);
  play(header, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-10px)" }], ms, true);
  const from = window.location.pathname;
  window.setTimeout(() => {
    if (window.location.pathname !== from) return;
    settle(stage);
    settle(header);
  }, ROUTE_MS.exitSafety);
}
