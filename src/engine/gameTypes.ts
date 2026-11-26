/** Persisted game-state shapes. Type-only; shared by engines, store, and UI. */
import type { LessonId, WordId } from "@/data/types";
import type { StarTier, StoredCard } from "./fsrsEngine";

export type Milestone = 0 | 1 | 2 | 3 | 4;
export type UiTier = 1 | 2 | 3;

export interface WordProgress {
  starTier: StarTier;
  /** Ceramic level 1–5 (battle tiles). */
  level: number;
  fsrsCard: StoredCard;
  /** Clean reviews after unlock (count toward 2★). */
  cleanReviews: number;
  /** Clean Phrase Fills at 2★ (count toward 3★). */
  clean2StarPhraseFills: number;
  unlockedAt: number;
  source: "lesson" | "placement" | "craft";
}

export const SQUAD_SLOTS = 6;
export const MAX_ACTIVE_UNITS = 4;
export const FRONT_SLOTS = [0, 1, 2] as const;
export const BACK_SLOTS = [3, 4, 5] as const;

export interface SquadState {
  /** Unit word per board slot: front 0–2, back 3–5. */
  units: Array<WordId | null>;
  /** Tool equipped on the unit in the same slot. */
  tools: Array<WordId | null>;
  frontTerrain: WordId | null;
  backTerrain: WordId | null;
  ward: WordId | null;
}

export interface GameState {
  milestone: Milestone;
  uiTierOverride: UiTier | null;
  unlockedWords: Partial<Record<WordId, WordProgress>>;
  completedLessonIds: LessonId[];
  placementPassed: boolean;
  ink: number;
  /** Idle Ink accrual start (set when Idle Ink unlocks at Milestone 2). */
  lastInkClaimAt: number | null;
  boostExpiresAt: number | null;
  squad: SquadState;
  /** Highest cleared stageIndex, 0..10. */
  highestStageCleared: number;
  soundEnabled: boolean;
  /** Dev QA clock offset (`?dev=1` "+6h"). */
  devClockOffsetMs: number;
}

export type TransitionResult = { ok: true; state: GameState } | { ok: false; reason: string };
