/**
 * `?dev=1` Milestone jumps. Each fixture replays real engine transitions from a fresh state,
 * so QA exercises the same code paths a player does.
 *   M0: fresh · M1: L1-1a–L1-1c · M2: + Vault 1-1 · M3: + L1-2..L1-4 · M4: + L1-P, Vaults 1-2..1-5
 */
import * as game from "@/engine/gameState";
import type { GameState, Milestone, TransitionResult } from "@/engine/gameTypes";
import { ONBOARDING_LESSON_IDS } from "@/data/mvpCurriculum";
import type { LessonId } from "@/data/types";

function must(result: TransitionResult): GameState {
  if (!result.ok) throw new Error(`Dev fixture step refused: ${result.reason}`);
  return result.state;
}

export function buildDevFixture(target: Milestone, now: number): GameState {
  let s = game.createInitialState();
  if (target === 0) return s;

  for (const id of ONBOARDING_LESSON_IDS) s = must(game.completeLesson(s, id, now));
  if (target === 1) return s;

  s = must(game.recordVaultClear(s, 1, now));
  if (target === 2) return s;

  for (const id of ["L1-2", "L1-3", "L1-4"] as LessonId[]) s = must(game.completeLesson(s, id, now));
  if (target === 3) return s;

  s = must(game.completeLesson(s, "L1-P", now));
  for (const vaultIndex of [2, 3, 4, 5]) s = must(game.recordVaultClear(s, vaultIndex, now));
  return s;
}
