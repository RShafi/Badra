"use client";

import { useState } from "react";
import { SurfacePlate } from "@/components/ceramic";
import { PlacementGate } from "@/components/lesson/PlacementGate";
import { DailyWarmUpModal } from "@/components/lesson/DailyWarmUpModal";
import { DailyWarmUpCard } from "@/components/mastery/DailyWarmUpCard";
import type { GameState } from "@/engine/gameTypes";
import { nextLessonId, unlockedWordIds } from "@/engine/gameState";
import { resolveHeroState } from "@/engine/heroState";
import { resolveWarmUpEntry } from "@/engine/warmUp";
import { isFeatureUnlocked, TAB_MILESTONE } from "@/engine/milestones";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/cn";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { selectUiTier, useBadraStore } from "@/store/useBadraStore";
import { IdleRewardCard } from "./IdleRewardCard";
import { PracticeVaultCard } from "./PracticeVaultCard";
import { NextBossCard } from "./NextBossCard";
import { RecentRoots } from "./RecentRoots";
import { SmartHeroCard } from "./SmartHeroCard";
import { WorkbenchStrip } from "./WorkbenchStrip";

/**
 * Home — Smart Launchpad (SPEC §3) with strict Milestone 0–4 gating.
 * Mobile: Workbench Strip → Smart Hero → two thumb-zone tiles. PC: 65/35 grid with a right rail.
 */
export function HomeLaunchpad() {
  const store = useBadraStore();
  const tier = useBadraStore(selectUiTier);
  const now = useNow();
  const [overlay, setOverlay] = useState<"placement" | "review" | null>(null);

  if (!store.hasHydrated || now === null) {
    return (
      <SurfacePlate tone="elevated" padding="lg" className="min-h-72">
        <span className="sr-only">Loading</span>
      </SurfacePlate>
    );
  }

  const state: GameState = store;
  const m = state.milestone;
  const showWorkbench = !VAULTS_PARKED && isFeatureUnlocked("workbenchStrip", m);
  // Idle Ink only buys things in the Vault game, so it is parked with it.
  const showIdle = !VAULTS_PARKED && isFeatureUnlocked("idleInk", m);
  // Vaults were visible from M0 (Practice Vault card until Lesson 1-2, then the Next Boss Vault);
  // while the game is parked (v0.1.7) Home shows no Vault cards or Workbench Strip.
  const vaults = !VAULTS_PARKED;
  const showPractice = vaults && m >= TAB_MILESTONE.vaults && m < 1;
  const showBoss = vaults && m >= 1;
  const showRoots = m >= TAB_MILESTONE.roots;
  const hasRail = showIdle || showBoss || showRoots || showPractice;
  const hero = resolveHeroState(state, now, { vaults: !VAULTS_PARKED });
  // Daily Warm-Up (SPEC §13): once the first review cards exist, its card is the hero (ready → boost → caught up),
  // each state with the next lesson one tap away. Before that, the first-word hero keeps a new learner on L1-1.
  const cards = unlockedWordIds(state).map((id) => state.unlockedWords[id]!.fsrsCard);
  const warmUp = resolveWarmUpEntry({ cards, mastery: state.mastery }, now, store.localDate());
  const showWarmUp = warmUp.kind !== "locked" && hero.kind !== "start_first_word" && hero.kind !== "boss_ready";

  return (
    <div className={cn("grid gap-4 lg:gap-6", hasRail && "lg:grid-cols-[65fr_35fr]")} data-milestone={m}>
      <div className="flex flex-col gap-4 lg:gap-6">
        {showWorkbench ? <WorkbenchStrip state={state} /> : null}
        {showWarmUp ? (
          <DailyWarmUpCard entry={warmUp} next={nextLessonId(state)} now={now} onStart={() => setOverlay("review")} />
        ) : (
          <SmartHeroCard
            hero={hero}
            tier={tier}
            onStartPlacement={() => setOverlay("placement")}
            onStartReview={() => setOverlay("review")}
          />
        )}
      </div>

      {hasRail ? (
        <div className="flex flex-col gap-4">
          <div className={cn("grid gap-3 lg:grid-cols-1 lg:gap-4", showIdle && showBoss ? "grid-cols-2" : "grid-cols-1")}>
            {showIdle ? <IdleRewardCard state={state} now={now} /> : null}
            {showBoss ? <NextBossCard state={state} /> : null}
            {showPractice ? <PracticeVaultCard /> : null}
          </div>
          {showRoots ? (
            <div className="hidden lg:block">
              <RecentRoots state={state} />
            </div>
          ) : null}
        </div>
      ) : null}

      {overlay === "placement" ? <PlacementGate onClose={() => setOverlay(null)} /> : null}
      {overlay === "review" ? <DailyWarmUpModal onClose={() => setOverlay(null)} /> : null}
    </div>
  );
}
