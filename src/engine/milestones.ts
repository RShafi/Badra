/**
 * Behavior-gated milestones, UI tiers, and staggered charm-kind gating (SPEC §4). Pure.
 * Milestones are cumulative and only ever ratchet upward.
 */
import { FIRST_ROOT_LESSON_ID, FIRST_TOOL_LESSON_ID } from "@/data/mvpCurriculum";
import type { CharmKind } from "@/data/mvpVaults";
import { isDue } from "./fsrsEngine";
import type { GameState, Milestone, UiTier } from "./gameTypes";

/** Highest milestone whose trigger has fired (SPEC §4). */
export function triggeredMilestone(state: GameState, now: number): Milestone {
  const completed = new Set(state.completedLessonIds);
  const progress = Object.entries(state.unlockedWords);

  const m4 = state.highestVaultCleared >= 5 || progress.some(([, p]) => (p?.starTier ?? 1) >= 2);
  if (m4) return 4;

  const m3 =
    completed.has(FIRST_TOOL_LESSON_ID) ||
    state.unlockedWords.miftah !== undefined ||
    progress.some(([, p]) => p !== undefined && isDue(p.fsrsCard, now));
  if (m3) return 3;

  if (state.highestVaultCleared >= 1 || state.placementPassed) return 2;
  if (completed.has(FIRST_ROOT_LESSON_ID)) return 1;
  return 0;
}

/** Monotonic: never drops below the stored milestone. */
export function nextMilestone(state: GameState, now: number): Milestone {
  return Math.max(state.milestone, triggeredMilestone(state, now)) as Milestone;
}

/** Word-count tier: 0–10 → 1, 11–18 → 2, 19+ → 3. */
export function wordCountTier(wordCount: number): UiTier {
  if (wordCount >= 19) return 3;
  if (wordCount >= 11) return 2;
  return 1;
}

/**
 * Tier 2 auto-shift unlocks at Milestone 3; Tier 3 at Milestone 4 (SPEC §4).
 * A manual override (Settings / `?dev=1`) always wins.
 */
export function resolveUiTier(wordCount: number, milestone: Milestone, override: UiTier | null): UiTier {
  if (override !== null) return override;
  const ceiling: UiTier = milestone >= 4 ? 3 : milestone >= 3 ? 2 : 1;
  return Math.min(wordCountTier(wordCount), ceiling) as UiTier;
}

/* ---------- Staggered Workbench Charm gating ---------- */

/** M1: Places · M2: Wards · M3: Tools. */
export const CHARM_KIND_MILESTONE: Readonly<Record<CharmKind, Milestone>> = {
  place: 1,
  ward: 2,
  tool: 3,
};

export function isCharmKindUnlocked(kind: CharmKind, milestone: Milestone): boolean {
  return milestone >= CHARM_KIND_MILESTONE[kind];
}

/* ---------- Tabs & features ---------- */

/**
 * Vaults was visible from M0 (before Lesson 1-2 it opens the Practice Vault, nothing saved). Since
 * v0.1.7 the tab is parked (`VAULTS_PARKED` in `src/lib/featureFlags.ts`); `/battle` still works by URL.
 */
export const TAB_MILESTONE = { home: 0, learn: 0, vaults: 0, roots: 2, atlas: 2 } as const;

export const FEATURE_MILESTONE = {
  workbenchStrip: 2,
  idleInk: 2,
  quickReview: 3,
  chapter2Vaults: 4,
  starChallenges: 4,
  /** Optional "Test for 2★ / 3★" in /roots (available as soon as the Roots tab is). */
  masteryTest: 2,
} as const;

export function isFeatureUnlocked(feature: keyof typeof FEATURE_MILESTONE, milestone: Milestone): boolean {
  return milestone >= FEATURE_MILESTONE[feature];
}
