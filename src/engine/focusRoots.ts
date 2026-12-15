/**
 * Focus roots: the Journey rail's short list (at most four) of the roots worth attention right now. Pure and
 * deterministic: zero React, zero timers, `now` always injected. It reads saved state only and never changes
 * FSRS, Root Mastery or Muscle Memory math; the Root Codex keeps the complete library.
 *
 * Order:
 * 1. Roots that need attention: words due for review (most due first), then roots fading below their peak
 *    (most points lost first). A root with both counts once, in the due group.
 * 2. Roots grown in the chapter on the Journey's stage (that chapter's lesson order).
 * 3. The most recently practiced roots, to fill the list.
 */
import { LESSONS_BY_ID, rootHomeWords } from "@/data/mvpCurriculum";
import { ROOT_IDS, WORDS } from "@/data/mvpLexicon";
import type { RootId } from "@/data/types";
import { isDue } from "./fsrsEngine";
import { isRootUnlocked, unlockedWordIds } from "./gameState";
import type { GameState } from "./gameTypes";
import { effectiveRoot, emptyRootMastery } from "./rootMastery";

export const FOCUS_ROOTS_MAX = 4;

export type FocusReason = "due" | "fading" | "chapter" | "recent";

export interface FocusRoot {
  rootId: RootId;
  reason: FocusReason;
  /** Unlocked words of this root due for review right now. */
  dueWords: number;
  /** Points lost to gentle decay below the stored peak (0 when not fading). */
  fadedPoints: number;
}

/** The chapter whose lessons first grow a root (its home words' chapter). */
export function rootChapterOf(rootId: RootId): number {
  return LESSONS_BY_ID[rootHomeWords(rootId)[0].lessonId].chapter;
}

/** Due words per unlocked root at `now`. */
export function dueWordsByRoot(state: GameState, now: number): Partial<Record<RootId, number>> {
  const out: Partial<Record<RootId, number>> = {};
  for (const id of unlockedWordIds(state)) {
    const root = WORDS[id].rootId;
    const card = state.unlockedWords[id]?.fsrsCard;
    if (root && card && isDue(card, now)) out[root] = (out[root] ?? 0) + 1;
  }
  return out;
}

/** The focus list for the chapter on stage: at most `cap` unlocked roots, most urgent first. */
export function focusRoots(state: GameState, now: number, chapter: number, cap = FOCUS_ROOTS_MAX): FocusRoot[] {
  const unlocked = ROOT_IDS.filter((r) => isRootUnlocked(state, r));
  const due = dueWordsByRoot(state, now);
  const info = unlocked.map((rootId) => {
    const stored = state.mastery.roots[rootId] ?? emptyRootMastery();
    const fadedPoints = Math.max(0, stored.peakPoints - effectiveRoot(stored, now).masteryPoints);
    const practiced = stored.lastPracticedAt ? Date.parse(stored.lastPracticedAt) : 0;
    return { rootId, dueWords: due[rootId] ?? 0, fadedPoints, practiced, order: ROOT_IDS.indexOf(rootId) };
  });
  const picked: FocusRoot[] = [];
  const take = (list: typeof info, reason: FocusReason) => {
    for (const r of list) {
      if (picked.length >= cap) return;
      if (picked.some((p) => p.rootId === r.rootId)) continue;
      picked.push({ rootId: r.rootId, reason, dueWords: r.dueWords, fadedPoints: r.fadedPoints });
    }
  };
  take(
    info.filter((r) => r.dueWords > 0).sort((a, b) => b.dueWords - a.dueWords || b.fadedPoints - a.fadedPoints || a.order - b.order),
    "due",
  );
  take(
    info.filter((r) => r.fadedPoints > 0).sort((a, b) => b.fadedPoints - a.fadedPoints || a.order - b.order),
    "fading",
  );
  take(
    info.filter((r) => rootChapterOf(r.rootId) === chapter).sort((a, b) => a.order - b.order),
    "chapter",
  );
  // Newest practice first; never-practiced roots last, newest root first.
  take([...info].sort((a, b) => b.practiced - a.practiced || b.order - a.order), "recent");
  return picked;
}
