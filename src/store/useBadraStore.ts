"use client";

/**
 * Badra store: persisted GameState + thin actions that delegate to pure engines in src/engine.
 * Hydration is manual (`skipHydration`) so server HTML and the first client render always match.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LessonId, WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { stageByIndex } from "@/data/mvpStages";
import { applyBestSquad } from "@/engine/autoDeploy";
import * as game from "@/engine/gameState";
import type { GameState, Milestone, TransitionResult, UiTier } from "@/engine/gameTypes";
import { HOUR_MS } from "@/engine/idleEconomy";
import { isEquipSlotUnlocked, resolveUiTier, type EquipSlotKind } from "@/engine/milestones";
import { buildDevFixture } from "./devFixtures";
import { SCHEMA_VERSION, STORAGE_KEY, createLocalStorageRepository, createPersistStorage } from "./storage";

export type ActionResult = { ok: true } | { ok: false; reason: string };

interface BadraActions {
  /** Current time including the dev clock offset. */
  now(): number;
  /** Re-evaluates time-based milestone triggers (e.g. first FSRS review due). */
  refresh(): void;

  completeLesson(lessonId: LessonId, attempts?: Partial<Record<WordId, AttemptSignal>>): ActionResult;
  passPlacement(score: number): ActionResult;
  recordReview(wordId: WordId, attempt: AttemptSignal): ActionResult;
  record2StarPhraseFill(wordId: WordId, attempt: AttemptSignal): ActionResult;
  completeQuickReview(attempts: ReadonlyArray<game.ReviewAttempt>): ActionResult;
  claimIdleInk(): ActionResult;
  earlyCraft(wordId: WordId): ActionResult;
  upgradeLevel(wordId: WordId): ActionResult;
  recordStageClear(stageIndex: number): ActionResult;

  deployUnit(slot: number, wordId: WordId): ActionResult;
  clearSlot(slot: number): ActionResult;
  equipTool(slot: number, toolId: WordId | null): ActionResult;
  setTerrain(row: "front" | "back", placeId: WordId | null): ActionResult;
  setWard(wardId: WordId | null): ActionResult;
  /** One-click "Auto-Deploy Best Squad" for a stage (respects staggered slot gating). */
  autoDeploy(stageIndex: number): ActionResult;

  setSoundEnabled(enabled: boolean): void;
  setUiTierOverride(tier: UiTier | null): void;

  dev: {
    jumpToMilestone(milestone: Milestone): void;
    addInk(amount: number): void;
    advanceClock(ms: number): void;
    forceDue(count: number): void;
    reset(): void;
  };
}

interface RuntimeState {
  /** True once persisted state has been loaded on the client. */
  hydrated: boolean;
}

export type BadraStore = GameState & RuntimeState & BadraActions;

function pickGameState(store: BadraStore): GameState {
  return {
    milestone: store.milestone,
    uiTierOverride: store.uiTierOverride,
    unlockedWords: store.unlockedWords,
    completedLessonIds: store.completedLessonIds,
    placementPassed: store.placementPassed,
    ink: store.ink,
    lastInkClaimAt: store.lastInkClaimAt,
    boostExpiresAt: store.boostExpiresAt,
    squad: store.squad,
    highestStageCleared: store.highestStageCleared,
    soundEnabled: store.soundEnabled,
    devClockOffsetMs: store.devClockOffsetMs,
  };
}

export const useBadraStore = create<BadraStore>()(
  persist(
    (set, get) => {
      const now = () => Date.now() + get().devClockOffsetMs;
      const run = (transition: (state: GameState, t: number) => TransitionResult): ActionResult => {
        const result = transition(pickGameState(get()), now());
        if (!result.ok) return result;
        set(result.state);
        return { ok: true };
      };

      return {
        ...game.createInitialState(),
        hydrated: false,

        now,
        refresh: () => {
          const next = game.finalize(pickGameState(get()), now());
          if (next.milestone !== get().milestone || next.lastInkClaimAt !== get().lastInkClaimAt) set(next);
        },

        completeLesson: (lessonId, attempts) => run((s, t) => game.completeLesson(s, lessonId, t, attempts)),
        passPlacement: (score) => run((s, t) => game.passPlacement(s, score, t)),
        recordReview: (wordId, attempt) => run((s, t) => game.recordReview(s, wordId, attempt, t)),
        record2StarPhraseFill: (wordId, attempt) => run((s, t) => game.record2StarPhraseFill(s, wordId, attempt, t)),
        completeQuickReview: (attempts) => run((s, t) => game.completeQuickReview(s, attempts, t)),
        claimIdleInk: () => run((s, t) => game.claimIdleInk(s, t)),
        earlyCraft: (wordId) => run((s, t) => game.earlyCraft(s, wordId, t)),
        upgradeLevel: (wordId) => run((s, t) => game.upgradeLevel(s, wordId, t)),
        recordStageClear: (stageIndex) => run((s, t) => game.recordStageClear(s, stageIndex, t)),

        deployUnit: (slot, wordId) => run((s, t) => game.deployUnit(s, slot, wordId, t)),
        clearSlot: (slot) => run((s, t) => game.clearSlot(s, slot, t)),
        equipTool: (slot, toolId) => run((s, t) => game.equipTool(s, slot, toolId, t)),
        setTerrain: (row, placeId) => run((s, t) => game.setTerrain(s, row, placeId, t)),
        setWard: (wardId) => run((s, t) => game.setWard(s, wardId, t)),
        autoDeploy: (stageIndex) => run((s, t) => applyBestSquad(s, stageByIndex(stageIndex), t)),

        setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
        setUiTierOverride: (uiTierOverride) => set({ uiTierOverride }),

        dev: {
          jumpToMilestone: (milestone) => {
            const t = Date.now();
            set({ ...buildDevFixture(milestone, t), uiTierOverride: get().uiTierOverride });
          },
          addInk: (amount) => set({ ink: get().ink + amount }),
          advanceClock: (ms) => {
            set({ devClockOffsetMs: get().devClockOffsetMs + ms });
            get().refresh();
          },
          forceDue: (count) => set(game.devForceDue(pickGameState(get()), now(), count)),
          reset: () => set(game.createInitialState()),
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createPersistStorage(() => createLocalStorageRepository()),
      skipHydration: true,
      partialize: (store) => pickGameState(store),
      migrate: (persisted, version) =>
        version === SCHEMA_VERSION ? (persisted as GameState) : game.createInitialState(),
      merge: (persisted, current) => ({ ...current, ...(persisted as Partial<GameState>) }),
      onRehydrateStorage: () => () => {
        useBadraStore.setState({ hydrated: true });
        useBadraStore.getState().refresh();
      },
    },
  ),
);

/* ---------- Selectors ---------- */

export const selectWordCount = (s: BadraStore) => Object.keys(s.unlockedWords).length;

export const selectUiTier = (s: BadraStore): UiTier =>
  resolveUiTier(Object.keys(s.unlockedWords).length, s.milestone, s.uiTierOverride);

export function useUiTier(): UiTier {
  return useBadraStore(selectUiTier);
}

/** Staggered equip-slot helper: M1 Units + Place rows, M2 Ward, M3 Tools. */
export function useEquipSlotUnlocked(kind: EquipSlotKind): boolean {
  return useBadraStore((s) => isEquipSlotUnlocked(kind, s.milestone));
}

export const DEV_CLOCK_STEP_MS = 6 * HOUR_MS;
