/**
 * Dev Mode access rules, as pure functions (no React, no timers). Dev Mode only widens what can be OPENED;
 * it never changes the state passed in. Real progress (completion, unlocked words, FSRS) is read, never
 * written, so turning Dev Mode off brings back the learner's exact locks.
 */
import type { LessonId } from "@/data/types";
import { isLessonUnlocked } from "./gameState";
import type { GameState } from "./gameTypes";

/**
 * A Learn node's status. `done` and `next` are the learner's real state; `dev` is a node that is still
 * locked for the learner but open because Dev Mode is on; `locked` is shown only with Dev Mode off.
 */
export type LessonAccess = "done" | "next" | "dev" | "locked";

export function lessonAccess(state: GameState, lessonId: LessonId, devMode: boolean): LessonAccess {
  if (state.completedLessonIds.includes(lessonId)) return "done";
  if (isLessonUnlocked(state, lessonId)) return "next";
  return devMode ? "dev" : "locked";
}

/** Whether `/learn/[lessonId]` may open (Dev Mode opens every lesson). */
export function canOpenLesson(state: GameState, lessonId: LessonId, devMode: boolean): boolean {
  return lessonAccess(state, lessonId, devMode) !== "locked";
}
