/**
 * Idle Ink economy (SPEC §6). Pure timestamp-delta math: zero React, zero timers.
 * `now` is always passed in so the dev clock offset and tests stay deterministic.
 */
import { LESSON_REPLAY_INK, LESSONS_BY_ID, rootHomeWords } from "@/data/mvpCurriculum";
import { ROOT_IDS } from "@/data/mvpLexicon";
import type { LessonId, WordId } from "@/data/types";

export const HOUR_MS = 60 * 60 * 1000;
export const OFFLINE_CAP_HOURS = 12;
export const BOOST_MULTIPLIER = 2;
export const BOOST_DURATION_MS = 12 * HOUR_MS;
export const QUICK_REVIEW_INK = 30;
export const ROOT_FAMILY_BONUS = 0.05;
export const MAX_CERAMIC_LEVEL = 5;
export const LEVEL_STAT_BONUS = 0.1;

export interface RateInputs {
  /** Highest cracked vaultIndex, 0..10 (0 = none). */
  highestVaultCleared: number;
  /** Sum of current stars across all unlocked words (Foundational included). */
  totalWordStars: number;
  /** Roots whose every word (Foundational + derived) is unlocked. */
  completedRootFamilyCount: number;
}

/** `1 + 0.05 * completedRootFamilyCount`. */
export function completedRootsBonus(completedRootFamilyCount: number): number {
  return 1 + ROOT_FAMILY_BONUS * completedRootFamilyCount;
}

/** `(12 + 4 * highestVaultCleared + 3 * totalWordStars) * completedRootsBonus`. */
export function baseRatePerHour({ highestVaultCleared, totalWordStars, completedRootFamilyCount }: RateInputs): number {
  return (12 + 4 * highestVaultCleared + 3 * totalWordStars) * completedRootsBonus(completedRootFamilyCount);
}

/** `2` while the Quick Review boost is active, else `1`. */
export function effectiveMultiplier(now: number, boostExpiresAt: number | null): number {
  return boostExpiresAt !== null && now < boostExpiresAt ? BOOST_MULTIPLIER : 1;
}

export interface ClaimInputs {
  lastClaimAt: number | null;
  now: number;
  ratePerHour: number;
  boostExpiresAt: number | null;
}

/** `floor(min(elapsedHours, 12) * baseRatePerHour * effectiveMultiplier)`. 0 before Idle Ink starts. */
export function claimableInk({ lastClaimAt, now, ratePerHour, boostExpiresAt }: ClaimInputs): number {
  if (lastClaimAt === null) return 0;
  const elapsedHours = Math.max(0, now - lastClaimAt) / HOUR_MS;
  return Math.floor(Math.min(elapsedHours, OFFLINE_CAP_HOURS) * ratePerHour * effectiveMultiplier(now, boostExpiresAt));
}

/** Hours of accrual remaining before the 12h offline cap is reached. */
export function hoursUntilCap(lastClaimAt: number | null, now: number): number {
  if (lastClaimAt === null) return OFFLINE_CAP_HOURS;
  return Math.max(0, OFFLINE_CAP_HOURS - Math.max(0, now - lastClaimAt) / HOUR_MS);
}

export function totalWordStars(words: Partial<Record<WordId, { starTier: number }>>): number {
  return Object.values(words).reduce((sum, w) => sum + (w?.starTier ?? 0), 0);
}

/** Roots whose home family is fully learned (a later chapter's addition never un-completes one). */
export function completedRootFamilyCount(unlocked: ReadonlySet<WordId>): number {
  return ROOT_IDS.filter((rootId) => rootHomeWords(rootId).every((w) => unlocked.has(w.id))).length;
}

/** Ceramic Level Upgrade cost: `40 * currentLevel` Ink; null at max level 5. */
export function levelUpgradeCost(currentLevel: number): number | null {
  return currentLevel >= MAX_CERAMIC_LEVEL ? null : 40 * currentLevel;
}

/** Vault Power multiplier from ceramic level: `1 + 0.10 * (level - 1)` (+10% base Forge Power per level). */
export function levelMultiplier(level: number): number {
  return 1 + LEVEL_STAT_BONUS * (level - 1);
}

/** Lesson Ink: first completion pays the node's reward (25 / 40 / 60); replays pay 10. */
export function lessonCompletionInk(lessonId: LessonId, isReplay: boolean): number {
  return isReplay ? LESSON_REPLAY_INK : LESSONS_BY_ID[lessonId].inkReward;
}
