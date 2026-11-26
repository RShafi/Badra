/**
 * Smart Hero Card state (SPEC §3): one primary CTA that adapts automatically.
 * Priority: Start First Word → Quick Review (2× Boost) → Boss Ready → Next Lesson.
 */
import { STAGES, type StageConfig } from "@/data/mvpStages";
import type { LessonId } from "@/data/types";
import { buildQuickReviewQueue } from "./fsrsEngine";
import { deployedWordIds, isStageUnlocked, nextLessonId, unlockedWordIds } from "./gameState";
import type { GameState } from "./gameTypes";
import { isFeatureUnlocked } from "./milestones";

export type HeroState =
  | { kind: "start_first_word"; lessonId: LessonId }
  | { kind: "quick_review"; dueCount: number }
  | { kind: "boss_ready"; stage: StageConfig }
  | { kind: "next_lesson"; lessonId: LessonId }
  | { kind: "all_complete" };

export function quickReviewQueue(state: GameState, now: number) {
  const entries = unlockedWordIds(state).map((wordId) => ({ wordId, card: state.unlockedWords[wordId]!.fsrsCard }));
  return buildQuickReviewQueue(entries, deployedWordIds(state), now);
}

/** Next boss stage not yet cleared, if any (1-5, then 2-5). */
export function nextBossStage(state: GameState): StageConfig | null {
  return STAGES.find((s) => s.isBossStage && s.stageIndex > state.highestStageCleared) ?? null;
}

export function resolveHeroState(state: GameState, now: number): HeroState {
  if (unlockedWordIds(state).length === 0) return { kind: "start_first_word", lessonId: "L1-1" };

  if (isFeatureUnlocked("quickReview", state.milestone)) {
    const due = quickReviewQueue(state, now).length;
    if (due > 0) return { kind: "quick_review", dueCount: due };
  }

  const boss = nextBossStage(state);
  if (boss && boss.stageIndex === state.highestStageCleared + 1 && isStageUnlocked(state, boss.stageIndex)) {
    return { kind: "boss_ready", stage: boss };
  }

  const lessonId = nextLessonId(state);
  if (lessonId) return { kind: "next_lesson", lessonId };
  return { kind: "all_complete" };
}
