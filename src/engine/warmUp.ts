/**
 * Daily Warm-Up (SPEC §13): a capped batch of due review cards in three brisk formats, graded invisibly
 * (no rating buttons), and the four Home / Learn entry states. Pure: zero React, zero timers.
 */
import { WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { Rating, isDue, type Grade, type StoredCard } from "./fsrsEngine";
import { DAY_MS, boostEarnedOn, boostRemainingMs, isBoostActive, type MasteryState } from "./rootMastery";

/** A batch never holds more than this many cards (fewer when fewer are due). */
export const WARM_UP_MAX_CARDS = 8;

export type WarmUpFormat = "ear" | "meaning" | "root_spot";
const ROTATION: readonly WarmUpFormat[] = ["ear", "meaning", "root_spot"];

/**
 * Due cards only, most overdue first (oldest due date), then lowest FSRS stability, then word ID, capped at
 * `WARM_UP_MAX_CARDS`, so coming back after a break never feels like a wall of backlog.
 */
export function buildWarmUpQueue(entries: ReadonlyArray<{ wordId: WordId; card: StoredCard }>, now: number, cap = WARM_UP_MAX_CARDS): WordId[] {
  return entries
    .filter((e) => isDue(e.card, now))
    .sort((a, b) => a.card.due - b.card.due || a.card.stability - b.card.stability || a.wordId.localeCompare(b.wordId))
    .slice(0, cap)
    .map((e) => e.wordId);
}

export function dueWordIds(entries: ReadonlyArray<{ wordId: WordId; card: StoredCard }>, now: number): WordId[] {
  return entries.filter((e) => isDue(e.card, now)).map((e) => e.wordId);
}

/** Whether a word can be shown in a format: a Root Spot needs a 3-letter root. */
export function formatFits(format: WarmUpFormat, wordId: WordId): boolean {
  return format !== "root_spot" || WORDS[wordId].rootId !== null;
}

/**
 * Formats rotate Ear Check → Meaning Recall → Quick Root Spot down the batch. A word that can't take its
 * turn's format (a Root Spot on a word with no root) takes the next one that fits.
 */
export function warmUpFormats(queue: readonly WordId[]): WarmUpFormat[] {
  return queue.map((wordId, i) => {
    for (let k = 0; k < ROTATION.length; k++) {
      const format = ROTATION[(i + k) % ROTATION.length];
      if (formatFits(format, wordId)) return format;
    }
    return "ear";
  });
}

export interface WarmUpAnswer {
  correct: boolean;
  /** Root lens turned on, or a hint used, before answering. */
  assisted: boolean;
}

/** Invisible grading: right on the first try → Good; right with the Root lens or a hint → Hard; missed → Again. */
export function warmUpGrade(answer: WarmUpAnswer): Grade {
  if (!answer.correct) return Rating.Again;
  return answer.assisted ? Rating.Hard : Rating.Good;
}

/* ---------- Home / Learn entry states ---------- */

export type WarmUpEntry =
  /** No review cards yet (before Lesson 1-1 is finished): stay out of the way. */
  | { kind: "locked" }
  /** Cards are due and today's boost is still to earn. */
  | { kind: "ready"; cards: number }
  /** Today's warm-up is done and the boost is running; `extraCards` still due. */
  | { kind: "boost_active"; remainingMs: number; extraCards: number }
  /** Nothing due (or today's boost already used); `nextDueAt` is the next card's due time. */
  | { kind: "caught_up"; extraCards: number; nextDueAt: number | null; boostUsedToday: boolean };

export function resolveWarmUpEntry(
  input: { cards: readonly StoredCard[]; mastery: MasteryState },
  now: number,
  localDate: string,
): WarmUpEntry {
  const { cards, mastery } = input;
  if (cards.length === 0) return { kind: "locked" };
  const due = cards.filter((c) => isDue(c, now)).length;
  const usedToday = boostEarnedOn(mastery, localDate);
  if (due > 0 && !usedToday) return { kind: "ready", cards: Math.min(due, WARM_UP_MAX_CARDS) };
  if (isBoostActive(mastery, now)) return { kind: "boost_active", remainingMs: boostRemainingMs(mastery, now), extraCards: due };
  const upcoming = cards.filter((c) => !isDue(c, now)).map((c) => c.due);
  return { kind: "caught_up", extraCards: due, nextDueAt: upcoming.length > 0 ? Math.min(...upcoming) : null, boostUsedToday: usedToday };
}

/** “within a day”, “in about a day”, “in 3 days”: when the next cards come due. */
export function nextReviewCue(nextDueAt: number, now: number): string {
  const diff = nextDueAt - now;
  if (diff < DAY_MS) return "within a day";
  const days = Math.round(diff / DAY_MS);
  return days <= 1 ? "in about a day" : `in ${days} days`;
}
