/**
 * Implicit FSRS-6 engine (SPEC §5) wrapping ts-fsrs. Zero React, zero timers, `now` always injected.
 * Cards are stored JSON-safe (epoch-ms dates) so they persist cleanly in localStorage.
 */
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from "ts-fsrs";
import type { WordId } from "@/data/types";

export { Rating, State } from "ts-fsrs";
export type { Grade } from "ts-fsrs";

/**
 * Deterministic scheduler: no fuzz, and no minute-scale (re)learning steps — the first review of a
 * freshly learned word lands days later, which is what "First FSRS Review Due" (Milestone 3) expects.
 */
const scheduler = fsrs({ enable_fuzz: false, enable_short_term: false });

const DAY_MS = 24 * 60 * 60 * 1000;

/** JSON-safe ts-fsrs Card. */
export type StoredCard = Omit<Card, "due" | "last_review"> & { due: number; last_review: number | null };

export function toStoredCard(card: Card): StoredCard {
  return { ...card, due: card.due.getTime(), last_review: card.last_review ? card.last_review.getTime() : null };
}

export function fromStoredCard(card: StoredCard): Card {
  const { last_review, ...rest } = card;
  return { ...rest, due: new Date(card.due), ...(last_review !== null ? { last_review: new Date(last_review) } : {}) };
}

/* ---------- Implicit grading (zero self-rating buttons) ---------- */

export const GRADING = {
  /** Correct but slower than this → Hard. */
  hardLatencyMs: 6000,
  /** Correct, faster than this, zero hints and zero replays → Easy. */
  easyLatencyMs: 1500,
  /** This many hints (or more) → Hard, at any latency. */
  hardHints: 2,
  /** More audio replays than this → Hard. */
  maxReplaysBeforeHard: 2,
  /** A clean review (counts toward 2★) may use up to this many replays, and zero hints. */
  cleanMaxReplays: 1,
} as const;

export interface AttemptSignal {
  correct: boolean;
  latencyMs: number;
  /** Hint taps during the attempt. */
  hintTaps?: number;
  /** Audio replays beyond the automatic first play. */
  audioReplays?: number;
}

/**
 * Implicit grading (SPEC §5):
 * - Incorrect → Again.
 * - Correct with ≥ 2 hints (any latency), latency > 6000ms, or > 2 replays → Hard.
 * - Correct with exactly 1 hint (≤ 6000ms) → Good.
 * - Correct, < 1500ms, zero hints and zero replays → Easy.
 * - Every other correct attempt → Good.
 */
export function gradeAttempt(attempt: AttemptSignal): Grade {
  if (!attempt.correct) return Rating.Again;
  const hints = attempt.hintTaps ?? 0;
  const replays = attempt.audioReplays ?? 0;
  if (hints >= GRADING.hardHints || attempt.latencyMs > GRADING.hardLatencyMs || replays > GRADING.maxReplaysBeforeHard) {
    return Rating.Hard;
  }
  if (hints === 0 && replays === 0 && attempt.latencyMs < GRADING.easyLatencyMs) return Rating.Easy;
  return Rating.Good;
}

/** A clean review: correct, zero hints, at most 1 audio replay (counts toward 2★). */
export function isCleanAttempt(attempt: AttemptSignal): boolean {
  return attempt.correct && (attempt.hintTaps ?? 0) === 0 && (attempt.audioReplays ?? 0) <= GRADING.cleanMaxReplays;
}

/* ---------- Scheduling ---------- */

/** Initializes a word's card at unlock and records its first (lesson) review. */
export function createCardOnUnlock(now: number, grade: Grade = Rating.Good): StoredCard {
  const empty = createEmptyCard(new Date(now));
  return toStoredCard(scheduler.next(empty, new Date(now), grade).card);
}

export function reviewCard(card: StoredCard, grade: Grade, now: number): StoredCard {
  return toStoredCard(scheduler.next(fromStoredCard(card), new Date(now), grade).card);
}

export function isDue(card: StoredCard, now: number): boolean {
  return card.due <= now;
}

export function retrievability(card: StoredCard, now: number): number {
  return scheduler.get_retrievability(fromStoredCard(card), new Date(now), false);
}

/** Returns a copy of the card made due `msAgo` before `now` (dev QA only). */
export function forceDue(card: StoredCard, now: number, msAgo = 60_000): StoredCard {
  return { ...card, due: now - msAgo };
}

/* ---------- Quick Review Sprint ---------- */

export const QUICK_REVIEW_MIN_CARDS = 6;
export const QUICK_REVIEW_MAX_CARDS = 8;

/**
 * Due cards only, capped at 8: slotted Workbench Charms first, then lowest retrievability.
 * Ties break by word ID so the queue is deterministic.
 */
export function buildQuickReviewQueue(
  entries: ReadonlyArray<{ wordId: WordId; card: StoredCard }>,
  slotted: ReadonlySet<WordId>,
  now: number,
): WordId[] {
  return entries
    .filter((e) => isDue(e.card, now))
    .map((e) => ({ ...e, slotted: slotted.has(e.wordId), r: retrievability(e.card, now) }))
    .sort((a, b) => Number(b.slotted) - Number(a.slotted) || a.r - b.r || a.wordId.localeCompare(b.wordId))
    .slice(0, QUICK_REVIEW_MAX_CARDS)
    .map((e) => e.wordId);
}

export function dueCount(cards: ReadonlyArray<StoredCard>, now: number): number {
  return cards.filter((c) => isDue(c, now)).length;
}

/* ---------- 3-Star Ceramic Ascension ---------- */

export type StarTier = 1 | 2 | 3;

export const ASCENSION = {
  twoStar: { minStabilityDays: 5, minCleanReviews: 2 },
  threeStar: { minStabilityDays: 14, minClean2StarPhraseFills: 2 },
} as const;

export interface AscensionInput {
  starTier: StarTier;
  card: StoredCard;
  /** Clean reviews logged after unlock (Quick Review, Mastery Check). */
  cleanReviews: number;
  /** Clean Phrase Fills completed at 2★. */
  clean2StarPhraseFills: number;
}

/** Auto-promotion: 1★→2★ at stability ≥ 5d & ≥ 2 clean reviews; 2★→3★ at ≥ 14d & ≥ 2 clean 2★ Phrase Fills. Never demotes. */
export function evaluateAscension(input: AscensionInput): StarTier {
  const { starTier, card, cleanReviews, clean2StarPhraseFills } = input;
  if (
    starTier === 1 &&
    card.stability >= ASCENSION.twoStar.minStabilityDays &&
    cleanReviews >= ASCENSION.twoStar.minCleanReviews
  ) {
    return 2;
  }
  if (
    starTier === 2 &&
    card.stability >= ASCENSION.threeStar.minStabilityDays &&
    clean2StarPhraseFills >= ASCENSION.threeStar.minClean2StarPhraseFills
  ) {
    return 3;
  }
  return starTier;
}

/** Star Literacy multiplier on Vault Power: 1★ 1.0, 2★ 1.45, 3★ 2.0. */
export const STAR_MULTIPLIER: Readonly<Record<StarTier, number>> = { 1: 1.0, 2: 1.45, 3: 2.0 };

export { DAY_MS };
