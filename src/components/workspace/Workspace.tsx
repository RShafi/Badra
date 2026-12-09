"use client";

import { useState } from "react";
import { CeramicButton, CustomGlyph, ProgressBar } from "@/components/ceramic";
import { IdleRewardCard } from "@/components/home/IdleRewardCard";
import { NextBossCard } from "@/components/home/NextBossCard";
import { PracticeVaultCard } from "@/components/home/PracticeVaultCard";
import { WorkbenchStrip } from "@/components/home/WorkbenchStrip";
import { DailyWarmUpModal } from "@/components/lesson/DailyWarmUpModal";
import { PlacementGate } from "@/components/lesson/PlacementGate";
import { DailyWarmUpCard } from "@/components/mastery/DailyWarmUpCard";
import { fillTemplate } from "@/data/copy";
import { LESSONS, lessonLabel } from "@/data/mvpCurriculum";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { LessonId } from "@/data/types";
import type { GameState } from "@/engine/gameTypes";
import { nextLessonId, unlockedWordIds } from "@/engine/gameState";
import { resolveHeroState } from "@/engine/heroState";
import { isFeatureUnlocked, TAB_MILESTONE } from "@/engine/milestones";
import { resolveWarmUpEntry, type WarmUpEntry } from "@/engine/warmUp";
import { useNow } from "@/hooks/useNow";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { UI_TEXT } from "@/lib/uiLabels";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";
import { JourneyTimeline } from "./JourneyTimeline";
import { RootMasteryRail } from "./RootMasteryRail";

/**
 * The Journey workspace, shown at both `/` and `/learn`. Desktop: a 64/36 split, the journey (progress, the
 * adaptive quick-start and the chapter timeline) on the left, the Daily Warm-Up card and root mastery on the
 * right. Mobile: the warm-up card, then the journey with its quick-start above the fold, then root mastery.
 */
export function Workspace() {
  const store = useBadraStore();
  const devMode = useDevModeOn();
  const now = useNow();
  const [overlay, setOverlay] = useState<"placement" | "review" | null>(null);

  if (!store.hasHydrated || now === null) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,64fr)_minmax(0,36fr)] lg:gap-5" aria-busy="true">
        <div className="min-h-[420px] rounded-2xl border border-divider bg-surface-elevated edge-light">
          <span className="sr-only">Loading your journey</span>
        </div>
        <div className="hidden min-h-48 rounded-2xl border border-divider bg-surface-elevated edge-light lg:block" />
      </div>
    );
  }

  const state: GameState = store;
  const m = state.milestone;
  const next = nextLessonId(state);
  const hero = resolveHeroState(state, now, { vaults: !VAULTS_PARKED });
  // Daily Warm-Up (SPEC §13): locked until the first review cards exist, then ready → boost → caught up.
  const cards = unlockedWordIds(state).map((id) => state.unlockedWords[id]!.fsrsCard);
  const warmUp = resolveWarmUpEntry({ cards, mastery: state.mastery }, now, store.localDate());
  // The Vault game's cards stay with the game while it is parked (v0.1.7).
  const showWorkbench = !VAULTS_PARKED && isFeatureUnlocked("workbenchStrip", m);
  const showIdle = !VAULTS_PARKED && isFeatureUnlocked("idleInk", m);
  const showPractice = !VAULTS_PARKED && m >= TAB_MILESTONE.vaults && m < 1;
  const showBoss = !VAULTS_PARKED && m >= 1;

  return (
    <div
      className="grid gap-4 [grid-template-areas:'warm'_'journey'_'roots'] lg:grid-cols-[minmax(0,64fr)_minmax(0,36fr)] lg:grid-rows-[auto_1fr] lg:gap-5 lg:[grid-template-areas:'journey_warm'_'journey_roots']"
      data-milestone={m}
      data-qa="workspace"
    >
      <section
        aria-label={WORKSPACE_UI.journeyTitle}
        className="flex min-w-0 flex-col rounded-2xl border border-divider bg-surface-elevated edge-light [grid-area:journey]"
        data-qa="journey"
      >
        <JourneyHeader
          state={state}
          next={next}
          warmUp={warmUp}
          firstWord={hero.kind === "start_first_word"}
          onPlacement={() => setOverlay("placement")}
        />
        <div className="px-4 pt-5 pb-6 sm:px-6">
          <JourneyTimeline state={state} next={next} devMode={devMode} />
        </div>
      </section>

      <DailyWarmUpCard entry={warmUp} now={now} onStart={() => setOverlay("review")} className="[grid-area:warm] lg:self-start" />

      <div className="flex min-w-0 flex-col gap-4 [grid-area:roots] lg:self-start">
        <RootMasteryRail state={state} now={now} devMode={devMode} />
        {showWorkbench ? <WorkbenchStrip state={state} /> : null}
        {showIdle ? <IdleRewardCard state={state} now={now} /> : null}
        {showBoss ? <NextBossCard state={state} /> : null}
        {showPractice ? <PracticeVaultCard /> : null}
      </div>

      {overlay === "placement" ? <PlacementGate onClose={() => setOverlay(null)} /> : null}
      {overlay === "review" ? <DailyWarmUpModal onClose={() => setOverlay(null)} /> : null}
    </div>
  );
}

/**
 * The journey's title, progress and adaptive quick-start: `Start your first word` for a new learner, then
 * `Continue Lesson X →`, quiet (neutral) while today's warm-up is waiting and primary once it is done, the
 * boost is running, or there is no warm-up yet.
 */
function JourneyHeader({
  state,
  next,
  warmUp,
  firstWord,
  onPlacement,
}: {
  state: GameState;
  next: LessonId | null;
  warmUp: WarmUpEntry;
  firstWord: boolean;
  onPlacement: () => void;
}) {
  const total = LESSONS.length;
  const done = LESSONS.filter((l) => state.completedLessonIds.includes(l.id)).length;
  const quiet = warmUp.kind === "ready";

  return (
    <header className="flex flex-col gap-4 border-b border-divider px-4 pt-5 pb-5 sm:px-6 sm:pt-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h1 className="text-[24px] leading-tight font-extrabold tracking-[-0.025em] text-ink lg:text-[28px]">{WORKSPACE_UI.journeyTitle}</h1>
          <p className="mt-1 text-[15px] text-ink-muted tabular-nums" data-qa="journey-count">
            {fillTemplate(WORKSPACE_UI.lessonsFinished, { done: String(done), total: String(total) })}
          </p>
        </div>
        <section aria-label="Next step" className="flex flex-col gap-2 sm:items-end" data-qa="quick-start">
          {firstWord ? (
            <>
              <CeramicButton href="/learn/L1-1" variant="learn" size="lg" className="w-full sm:w-auto" data-qa="journey-continue">
                {UI_TEXT.startFirstWord}
                <CustomGlyph name="arrowRight" size={20} />
              </CeramicButton>
              <button
                type="button"
                onClick={onPlacement}
                className="min-h-11 rounded-lg px-1 text-sm font-semibold text-ink-muted underline decoration-divider-strong underline-offset-4 hover:text-ink hover:decoration-ink"
              >
                {UI_TEXT.placementSkip}
              </button>
            </>
          ) : next ? (
            <CeramicButton
              href={`/learn/${next}`}
              variant={quiet ? "neutral" : "learn"}
              size="lg"
              className="w-full sm:w-auto"
              data-qa="journey-continue"
              data-emphasis={quiet ? "secondary" : "primary"}
            >
              {fillTemplate(MASTERY_UI.continueLesson, { lesson: lessonLabel(next) })}
              <CustomGlyph name="arrowRight" size={20} />
            </CeramicButton>
          ) : (
            <>
              <CeramicButton href="/roots" variant="learn" size="lg" className="w-full sm:w-auto" data-qa="journey-continue">
                {MASTERY_UI.allLessonsDone}
                <CustomGlyph name="arrowRight" size={20} />
              </CeramicButton>
              <p className="max-w-xs text-sm text-ink-muted sm:text-right">{WORKSPACE_UI.allDone}</p>
            </>
          )}
        </section>
      </div>
      <ProgressBar value={done} max={total} size="xs" label={WORKSPACE_UI.journeyTitle} />
    </header>
  );
}
