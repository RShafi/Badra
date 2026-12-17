/**
 * The lesson completion recap's content and layout, as pure functions of the curriculum (no React): which roots and
 * words it shows, and how each group of tiles splits into balanced rows on a phone and a desktop.
 */
import { LESSONS, LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { WORDS, wordsOfRoot } from "@/data/mvpLexicon";
import type { LessonId, RootId, WordEntity, WordId } from "@/data/types";

/**
 * The roots a wrap-up recaps: a lesson's own roots, or for a chapter's story every root its chapter grew.
 * Read from the curriculum only, so a replay or a Dev Mode preview shows the same recap.
 */
export function recapRoots(lessonId: LessonId): RootId[] {
  const lesson = LESSONS_BY_ID[lessonId];
  const words = lesson.kind === "passage" ? LESSONS.filter((l) => l.chapter === lesson.chapter).flatMap((l) => l.wordIds) : lesson.wordIds;
  return [...new Set(words.map((id) => WORDS[id].rootId).filter((r): r is RootId => Boolean(r)))];
}

/**
 * The words the learner has been taught by the end of this lesson: every `wordIds` of the curriculum's lessons up
 * to and including it. Read from the course itself, so a retired lexicon word that still names an old lesson
 * (مِنْظَار) never shows up.
 */
export function taughtThrough(lessonId: LessonId): Set<WordId> {
  const order = LESSONS_BY_ID[lessonId].order;
  return new Set(LESSONS.filter((l) => l.order <= order).flatMap((l) => l.wordIds));
}

/** A root's words taught up to and including this lesson, in teaching order (earlier roots' later words included). */
export function familySoFar(rootId: RootId, lessonId: LessonId): WordEntity[] {
  const taught = taughtThrough(lessonId);
  return wordsOfRoot(rootId).filter((w) => taught.has(w.id));
}

/** Phone and desktop row caps: 3 tiles a row on a phone, 4 from `sm`. */
export const RECAP_ROW_MAX = { base: 3, sm: 4 } as const;

/**
 * How a group of `n` tiles splits into rows of at most `max`: as few rows as possible, the longer rows first and
 * none more than one tile longer than another (5 → 3 + 2, 7 → 3 + 2 + 2 on a phone and 4 + 3 from `sm`, 4 → 2 + 2
 * on a phone). Each row is centered, so a short row never leaves a lopsided gap.
 */
export function recapRows(n: number, max: number): number[] {
  if (n <= 0) return [];
  const rows = Math.ceil(n / max);
  const base = Math.floor(n / rows);
  return Array.from({ length: rows }, (_, i) => base + (i < n % rows ? 1 : 0));
}

/**
 * One tile width per card, so every group's tiles match: the card's longest row (at least 2 across on a phone and
 * 3 from `sm`, so a short card never stretches a tile into an oversized card).
 */
export function recapCols(groupSizes: readonly number[]): { base: number; sm: number } {
  const longest = (max: number) => Math.max(0, ...groupSizes.map((n) => recapRows(n, max)[0] ?? 0));
  return { base: Math.max(2, longest(RECAP_ROW_MAX.base)), sm: Math.max(3, longest(RECAP_ROW_MAX.sm)) };
}
