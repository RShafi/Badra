/**
 * Smart Hero Card state (SPEC §3): one primary CTA that adapts automatically.
 * Priority: Start First Word → Quick Review (2× Boost) → Boss Ready → Next Lesson.
 */
import { VAULTS, type VaultConfig } from "@/data/mvpVaults";
import type { LessonId } from "@/data/types";
import { buildQuickReviewQueue } from "./fsrsEngine";
import { charmWordIds, isVaultUnlocked, nextLessonId, unlockedWordIds } from "./gameState";
import type { GameState } from "./gameTypes";
import { isFeatureUnlocked } from "./milestones";

export type HeroState =
  | { kind: "start_first_word"; lessonId: LessonId }
  | { kind: "quick_review"; dueCount: number }
  | { kind: "boss_ready"; vault: VaultConfig }
  | { kind: "next_lesson"; lessonId: LessonId }
  | { kind: "all_complete" };

export function quickReviewQueue(state: GameState, now: number) {
  const entries = unlockedWordIds(state).map((wordId) => ({ wordId, card: state.unlockedWords[wordId]!.fsrsCard }));
  return buildQuickReviewQueue(entries, charmWordIds(state), now);
}

/** Next boss Vault not yet cracked, if any (1-5, then 2-5). */
export function nextBossVault(state: GameState): VaultConfig | null {
  return VAULTS.find((v) => v.isBoss && v.vaultIndex > state.highestVaultCleared) ?? null;
}

/** `vaults: false` (the Vault game is parked) skips the Boss Ready hero. */
export function resolveHeroState(state: GameState, now: number, { vaults = true }: { vaults?: boolean } = {}): HeroState {
  if (unlockedWordIds(state).length === 0) return { kind: "start_first_word", lessonId: "L1-1" };

  if (isFeatureUnlocked("quickReview", state.milestone)) {
    const due = quickReviewQueue(state, now).length;
    if (due > 0) return { kind: "quick_review", dueCount: due };
  }

  const boss = nextBossVault(state);
  if (vaults && boss && boss.vaultIndex === state.highestVaultCleared + 1 && isVaultUnlocked(state, boss.vaultIndex)) {
    return { kind: "boss_ready", vault: boss };
  }

  const lessonId = nextLessonId(state);
  if (lessonId) return { kind: "next_lesson", lessonId };
  return { kind: "all_complete" };
}
