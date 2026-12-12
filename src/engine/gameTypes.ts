/** Persisted game-state shapes. Type-only; shared by engines, store, and UI. */
import type { LessonId, WordId } from "@/data/types";
import type { StarTier, StoredCard } from "./fsrsEngine";
import type { MasteryState } from "./rootMastery";

export type Milestone = 0 | 1 | 2 | 3 | 4;
export type UiTier = 1 | 2 | 3;

export interface WordProgress {
  starTier: StarTier;
  /** Ceramic level 1–5 (derived pattern words). */
  level: number;
  fsrsCard: StoredCard;
  /** Clean reviews after unlock (count toward 2★). */
  cleanReviews: number;
  /** Clean Phrase Fills at 2★ (count toward 3★). */
  clean2StarPhraseFills: number;
  unlockedAt: number;
  source: "lesson" | "placement" | "craft";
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
  /** Workbench Charms slotted for Vaults (max 3; place / tool / ward words). */
  charms: WordId[];
  /** Highest cracked vaultIndex, 0..10. */
  highestVaultCleared: number;
  soundEnabled: boolean;
  /** Dev QA clock offset (`?dev=1` "+6h"). */
  devClockOffsetMs: number;
  /** Listening drills play their clip once on entry (default off: every sound is tap-to-play, v0.1.8). */
  autoPlayDrills: boolean;
  /** Root Mastery tiers, decay inputs and the once-a-day 60-minute 2× Root Mastery Boost (SPEC §13). */
  mastery: MasteryState;
  /**
   * Mini-passage stories read for the first time with the Root lens never switched on (the Atlas `Unassisted
   * Eye` plate). A replay saves nothing, so only a first read counts.
   */
  unassistedStoryIds: LessonId[];
  /** Lesson-map version the save's `completedLessonIds` use (`CURRICULUM_VERSION`). */
  curriculumVersion: number;
}

export type TransitionResult = { ok: true; state: GameState } | { ok: false; reason: string };
