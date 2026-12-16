"use client";

/**
 * Badra store: persisted GameState + thin actions that delegate to pure engines in src/engine.
 * Hydration is manual (`skipHydration`) so server HTML and the first client render always match.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LessonId, WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { vaultByIndex } from "@/data/mvpVaults";
import * as game from "@/engine/gameState";
import type { GameState, Milestone, TransitionResult, UiTier } from "@/engine/gameTypes";
import { HOUR_MS } from "@/engine/idleEconomy";
import { resolveUiTier } from "@/engine/milestones";
import { localDateKey } from "@/engine/rootMastery";
import { applySuggestedCharms } from "@/engine/workbench";
import { buildDevFixture, buildLessonFixture } from "./devFixtures";
import { SCHEMA_VERSION, STORAGE_KEY, clearBadraLocalStorage, createLocalStorageRepository, createPersistStorage, migratePersisted, normalizeState } from "./storage";

export type ActionResult = { ok: true } | { ok: false; reason: string };

interface BadraActions {
  /** Current time including the dev clock offset. */
  now(): number;
  /** Re-evaluates time-based milestone triggers (e.g. first FSRS review due). */
  refresh(): void;

  /** The learner's local calendar day (`YYYY-MM-DD`), dev clock included. */
  localDate(): string;

  completeLesson(lessonId: LessonId, attempts?: Partial<Record<WordId, AttemptSignal>>, session?: game.LessonSessionSignals): ActionResult;
  /** One answered Daily Warm-Up card, saved right away (SPEC §13). */
  recordWarmUpCard(wordId: WordId, input: game.WarmUpCardInput): ActionResult;
  /** A finished Daily Warm-Up batch: the clean-run bonus and, once per local day, the 60-minute 2× Boost. */
  completeWarmUp(input: Omit<game.WarmUpCompletion, "localDate">): ActionResult;
  passPlacement(score: number): ActionResult;
  recordReview(wordId: WordId, attempt: AttemptSignal): ActionResult;
  record2StarPhraseFill(wordId: WordId, attempt: AttemptSignal): ActionResult;
  completeQuickReview(attempts: ReadonlyArray<game.ReviewAttempt>): ActionResult;
  claimIdleInk(): ActionResult;
  earlyCraft(wordId: WordId): ActionResult;
  upgradeLevel(wordId: WordId): ActionResult;
  recordVaultClear(vaultIndex: number): ActionResult;
  /** Optional "Test for 2★ / 3★" (SPEC §5): passing promotes the word one star now. */
  passMasteryTest(wordId: WordId, attempts: readonly AttemptSignal[]): ActionResult;

  slotCharm(wordId: WordId): ActionResult;
  unslotCharm(wordId: WordId): ActionResult;
  /** One-click "Auto-Slot Best Charms" for a Vault (respects staggered charm gating). */
  autoSlotCharms(vaultIndex: number): ActionResult;

  setSoundEnabled(enabled: boolean): void;
  /** Marks the first-time intro as seen (finished or skipped). */
  setAutoPlayDrills(on: boolean): void;
  setUiTierOverride(tier: UiTier | null): void;

  dev: {
    jumpToMilestone(milestone: Milestone): void;
    /** A fresh save with every lesson before `lessonId` finished in order, so it is the active lesson. */
    jumpToLesson(lessonId: LessonId): void;
    addInk(amount: number): void;
    advanceClock(ms: number): void;
    forceDue(count: number): void;
    /** Unlocks words by completing lessons until `count` exist, then makes `count` cards overdue (tests the 8-card cap). */
    seedOverdue(count: number): void;
    /** Clears today's warm-up / boost lock. */
    resetDailyBoost(): void;
    /** Starts the 2× Boost with `remainingMs` left. */
    setBoost(remainingMs: number): void;
    /** A root lifted above 2★ and last practiced `days` ago (gentle decay + Muscle Memory). */
    simulateInactivity(days: number): void;
    /** Back to the exact fresh-player state: every Badra localStorage key cleared, the store reset. */
    reset(): void;
  };
}

interface RuntimeState {
  /**
   * True once persisted state has been loaded on the client. Time- and storage-dependent UI
   * (claimable Ink, an active boost, counters) renders a fixed-height placeholder until then, so the
   * server HTML and the first client render always match.
   */
  hasHydrated: boolean;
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
    charms: store.charms,
    highestVaultCleared: store.highestVaultCleared,
    soundEnabled: store.soundEnabled,
    devClockOffsetMs: store.devClockOffsetMs,
    autoPlayDrills: store.autoPlayDrills,
    mastery: store.mastery,
    curriculumVersion: store.curriculumVersion,
  };
}

export const useBadraStore = create<BadraStore>()(
  persist(
    (set, get) => {
      const now = () => Date.now() + get().devClockOffsetMs;
      const localDate = () => {
        const t = now();
        return localDateKey(t, new Date(t).getTimezoneOffset());
      };
      /**
       * Every game-state write goes through here. Milestones are monotonic: replaying an earlier
       * lesson, passing Placement, or any other transition can never lower the stored milestone.
       */
      const commit = (next: GameState) => set({ ...next, milestone: Math.max(get().milestone, next.milestone) as Milestone });
      const run = (transition: (state: GameState, t: number) => TransitionResult): ActionResult => {
        const result = transition(pickGameState(get()), now());
        if (!result.ok) return result;
        commit(result.state);
        return { ok: true };
      };

      return {
        ...game.createInitialState(),
        hasHydrated: false,

        now,
        localDate,
        refresh: () => {
          const next = game.finalize(pickGameState(get()), now());
          if (next.milestone !== get().milestone || next.lastInkClaimAt !== get().lastInkClaimAt) commit(next);
        },

        completeLesson: (lessonId, attempts, session) => run((s, t) => game.completeLesson(s, lessonId, t, attempts, session)),
        recordWarmUpCard: (wordId, input) => run((s, t) => game.recordWarmUpCard(s, wordId, input, t)),
        completeWarmUp: (input) => run((s, t) => game.completeWarmUp(s, { ...input, localDate: localDate() }, t)),
        passPlacement: (score) => run((s, t) => game.passPlacement(s, score, t)),
        recordReview: (wordId, attempt) => run((s, t) => game.recordReview(s, wordId, attempt, t)),
        record2StarPhraseFill: (wordId, attempt) => run((s, t) => game.record2StarPhraseFill(s, wordId, attempt, t)),
        completeQuickReview: (attempts) => run((s, t) => game.completeQuickReview(s, attempts, t)),
        claimIdleInk: () => run((s, t) => game.claimIdleInk(s, t)),
        earlyCraft: (wordId) => run((s, t) => game.earlyCraft(s, wordId, t)),
        upgradeLevel: (wordId) => run((s, t) => game.upgradeLevel(s, wordId, t)),
        recordVaultClear: (vaultIndex) => run((s, t) => game.recordVaultClear(s, vaultIndex, t)),
        passMasteryTest: (wordId, attempts) => run((s, t) => game.passMasteryTest(s, wordId, attempts, t)),

        slotCharm: (wordId) => run((s, t) => game.slotCharm(s, wordId, t)),
        unslotCharm: (wordId) => run((s, t) => game.unslotCharm(s, wordId, t)),
        autoSlotCharms: (vaultIndex) => {
          const vault = vaultByIndex(vaultIndex);
          if (!vault) return { ok: false, reason: "Unknown Vault." };
          return run((s, t) => applySuggestedCharms(s, vault, t));
        },

        setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
        setAutoPlayDrills: (autoPlayDrills) => set({ autoPlayDrills }),
        setUiTierOverride: (uiTierOverride) => set({ uiTierOverride }),

        dev: {
          jumpToMilestone: (milestone) => {
            const t = Date.now();
            set({ ...buildDevFixture(milestone, t), uiTierOverride: get().uiTierOverride });
          },
          jumpToLesson: (lessonId) => {
            const t = Date.now();
            set({ ...buildLessonFixture(lessonId, t), uiTierOverride: get().uiTierOverride });
          },
          addInk: (amount) => set({ ink: get().ink + amount }),
          advanceClock: (ms) => {
            set({ devClockOffsetMs: get().devClockOffsetMs + ms });
            get().refresh();
          },
          forceDue: (count) => commit(game.devForceDue(pickGameState(get()), now(), count)),
          seedOverdue: (count) => commit(game.devSeedOverdue(pickGameState(get()), now(), count)),
          resetDailyBoost: () => commit(game.devResetDailyBoost(pickGameState(get()))),
          setBoost: (remainingMs) => commit(game.devSetBoost(pickGameState(get()), now(), remainingMs, localDate())),
          simulateInactivity: (days) => commit(game.devSimulateInactivity(pickGameState(get()), now(), days)),
          reset: () => {
            set(game.createInitialState());
            // The set above re-saves a fresh envelope; clearing after it leaves nothing behind.
            clearBadraLocalStorage();
          },
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createPersistStorage(() => createLocalStorageRepository()),
      skipHydration: true,
      partialize: (store) => pickGameState(store),
      migrate: (persisted, version) => migratePersisted(persisted, version),
      // Normalized on every load (legacy lesson IDs, missing fields), so a stale save can't crash boot.
      merge: (persisted, current) => ({ ...current, ...(persisted ? normalizeState(persisted) : {}) }),
      onRehydrateStorage: () => () => {
        useBadraStore.setState({ hasHydrated: true });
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

export const DEV_CLOCK_STEP_MS = 6 * HOUR_MS;
