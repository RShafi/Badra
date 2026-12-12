import { create } from "zustand";
import type { LessonId } from "@/data/types";
import { IGNITION, ROUTE_MS } from "./motion";

/**
 * Screen-transition intent, kept in memory only (never persisted, never part of `GameState`): a full page load
 * always starts clean, so a refresh can never replay a transition or the post-lesson ignition.
 *
 * - `intent`: why the next screen is opening (`lesson`, `capstone`, `tab`, `return-complete`), read once by it.
 * - `justCompletedLessonId`: armed when a learner leaves a lesson they just finished for the Journey; the
 *   Constellation consumes it once on arrival (and clears it at once).
 * - `igniting`: the ignition playing right now; it clears itself when the sequence has settled.
 * - `pulse`: the capstone's gold ring, drawn by the app-level `TransitionLayer` so it outlives the route change.
 */
export type TransitionIntent = "lesson" | "capstone" | "tab" | "return-complete" | null;

export interface Ignition {
  lessonId: LessonId;
  /** Unique per run, so a second preview restarts the animation. */
  key: number;
}

export interface CapstonePulse {
  x: number;
  y: number;
  key: number;
}

interface TransitionState {
  intent: TransitionIntent;
  justCompletedLessonId: LessonId | null;
  igniting: Ignition | null;
  pulse: CapstonePulse | null;
  setIntent(intent: TransitionIntent): void;
  /** Reads the intent and clears it (each screen reads it once). */
  takeIntent(): TransitionIntent;
  /** The learner finished `lessonId` and is heading back to the Journey. */
  markCompleted(lessonId: LessonId): void;
  /**
   * Called by the Constellation when it is shown: clears `justCompletedLessonId` and, when `animate`, starts the
   * ignition. Returns the lesson it consumed (null when nothing was armed).
   */
  consumeIgnition(animate: boolean): LessonId | null;
  firePulse(x: number, y: number): void;
  clearPulse(key: number): void;
}

let runs = 0;
let igniteTimer: ReturnType<typeof setTimeout> | undefined;
let pulseTimer: ReturnType<typeof setTimeout> | undefined;

export const useTransitionStore = create<TransitionState>()((set, get) => ({
  intent: null,
  justCompletedLessonId: null,
  igniting: null,
  pulse: null,
  setIntent: (intent) => set({ intent }),
  takeIntent: () => {
    const { intent } = get();
    if (intent !== null) set({ intent: null });
    return intent;
  },
  markCompleted: (lessonId) => set({ justCompletedLessonId: lessonId, intent: "return-complete" }),
  consumeIgnition: (animate) => {
    const { justCompletedLessonId: lessonId } = get();
    if (!lessonId) return null;
    clearTimeout(igniteTimer);
    if (!animate) {
      set({ justCompletedLessonId: null, igniting: null, intent: null });
      return lessonId;
    }
    const key = ++runs;
    set({ justCompletedLessonId: null, igniting: { lessonId, key }, intent: null });
    igniteTimer = setTimeout(() => {
      if (get().igniting?.key === key) set({ igniting: null });
    }, IGNITION.totalMs);
    return lessonId;
  },
  firePulse: (x, y) => {
    const key = ++runs;
    clearTimeout(pulseTimer);
    set({ pulse: { x, y, key } });
    // A safety net: the ring also removes itself when its animation ends.
    pulseTimer = setTimeout(() => get().clearPulse(key), ROUTE_MS.capstonePulse + 300);
  },
  clearPulse: (key) => {
    if (get().pulse?.key === key) set({ pulse: null });
  },
}));
