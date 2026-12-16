"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { LESSONS, lessonLabel } from "@/data/mvpCurriculum";
import { currentClaimableInk, unlockedWordIds } from "@/engine/gameState";
import { dueWordIds } from "@/engine/warmUp";
import type { Milestone, UiTier } from "@/engine/gameTypes";
import type { LessonId } from "@/data/types";
import { HOUR_MS } from "@/engine/idleEconomy";
import { MINUTE_MS, boostRemainingMs, formatBoostLeft } from "@/engine/rootMastery";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/cn";
import { useDevMode } from "@/lib/devMode";
import { useTransitionStore } from "@/lib/transitionStore";
import { useDevModeStore } from "@/store/devMode";
import { DEV_CLOCK_STEP_MS, selectUiTier, selectWordCount, useBadraStore } from "@/store/useBadraStore";

const MILESTONES: Milestone[] = [0, 1, 2, 3, 4];
const TIERS: Array<UiTier | null> = [null, 1, 2, 3];

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-bold text-ink tabular-nums" data-qa={label}>
        {value}
      </dd>
    </div>
  );
}

/**
 * Hidden QA harness (SPEC §9). Shown only after an opt-in: `?dev=1`, five quick taps on the Settings title, or
 * Dev Mode already on. Holds the "Dev Mode (Unlock All)" switch and, while it is on, quick links (the parked
 * Vaults included: `/battle` stays out of the learner nav).
 */
export function DevQaDrawer() {
  const enabled = useDevMode();
  const devMode = useDevModeStore((s) => s.devMode);
  const setDevMode = useDevModeStore((s) => s.setDevMode);
  const toggleDevMode = useDevModeStore((s) => s.toggleDevMode);
  const router = useRouter();
  // Lessons have a sticky footer (Back / Check / Next): the button floats above it there, never over it.
  const inLesson = /^\/learn\/[^/]+/.test(usePathname());
  const [open, setOpen] = useState(false);
  // "Reset all progress" needs a second tap ("Confirm reset?"); closing the drawer cancels it.
  const [confirmReset, setConfirmReset] = useState(false);
  const toggle = (next: boolean) => {
    setOpen(next);
    setConfirmReset(false);
  };
  const resetAll = () => {
    if (!confirmReset) return setConfirmReset(true);
    store.dev.reset();
    // The reset clears every `badra…` key; Dev Mode is a tester setting, not progress, so it stays as it was.
    setDevMode(devMode);
    toggle(false);
    router.push("/");
  };
  const store = useBadraStore();
  const tier = useBadraStore(selectUiTier);
  const words = useBadraStore(selectWordCount);
  const now = useNow();
  // While open, the drawer is modal for shortcuts: Esc closes it, lesson keys underneath stay quiet.
  useLessonKeys({ onEscape: () => toggle(false) }, { enabled: enabled && open, modal: true });

  if (!enabled) return null;

  // The ignition replays on the last lesson finished in path order (nothing is saved or changed).
  const lastDone = [...LESSONS].reverse().find((l) => store.completedLessonIds.includes(l.id)) ?? null;
  const previewIgnition = () => {
    if (!lastDone) return;
    useTransitionStore.getState().markCompleted(lastDone.id);
    toggle(false);
    router.push("/");
  };
  const jumpToLesson = (lessonId: LessonId) => {
    store.dev.jumpToLesson(lessonId);
    toggle(false);
    router.push("/");
  };
  const claimable = now === null ? 0 : currentClaimableInk(store, now);
  const due = now === null ? 0 : dueWordIds(unlockedWordIds(store).map((wordId) => ({ wordId, card: store.unlockedWords[wordId]!.fsrsCard })), now).length;

  return (
    <div
      className={cn(
        "fixed right-3 z-50 flex flex-col items-end gap-2 lg:right-6",
        inLesson ? "bottom-[calc(6.5rem+env(safe-area-inset-bottom))]" : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6",
      )}
    >
      {open ? (
        <SurfacePlate
          tone="elevated"
          padding="sm"
          className="max-h-[70dvh] w-[19rem] overflow-y-auto text-sm"
          aria-label="Dev QA harness"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-extrabold text-ink">Dev QA</h2>
            <span className="text-xs text-ink-muted">?dev=1</span>
          </div>

          <section className="mb-3">
            <CeramicButton
              size="sm"
              fullWidth
              role="switch"
              aria-checked={devMode}
              variant={devMode ? "learn" : "neutral"}
              onClick={toggleDevMode}
              className="justify-between"
              data-qa="dev-mode-switch"
            >
              <span>Dev Mode (Unlock All)</span>
              <span className="text-xs font-extrabold">{devMode ? "ON" : "OFF"}</span>
            </CeramicButton>
            <p className="mt-1.5 text-xs text-ink-muted">Opens every lesson and root, with free Back / Next and a step jumper. Nothing is saved while it is on.</p>
          </section>

          <dl className="mb-4 flex flex-col gap-1 rounded-xl border border-divider bg-surface p-3 text-xs">
            <Row label="Milestone" value={store.milestone} />
            <Row label="UI tier" value={`${tier}${store.uiTierOverride === null ? " (auto)" : " (override)"}`} />
            <Row label="Words" value={words} />
            <Row label="Ink" value={store.ink} />
            <Row label="Claimable" value={claimable} />
            <Row label="Due cards" value={due} />
            <Row label="2× boost" value={now !== null && boostRemainingMs(store.mastery, now) > 0 ? formatBoostLeft(boostRemainingMs(store.mastery, now)) : "off"} />
            <Row label="Boost earned" value={store.mastery.lastBoostEarnedDate ?? "not today"} />
            <Row label="Vault cracked" value={store.highestVaultCleared} />
            <Row label="Clock offset" value={`+${Math.round(store.devClockOffsetMs / HOUR_MS)}h`} />
          </dl>

          <section className="mb-3">
            <h3 className="mb-1.5 text-xs font-bold text-ink-muted">Jump to milestone</h3>
            <div className="grid grid-cols-5 gap-1.5">
              {MILESTONES.map((m) => (
                <CeramicButton
                  key={m}
                  size="sm"
                  variant={store.milestone === m ? "learn" : "neutral"}
                  aria-label={`Jump to Milestone ${m}`}
                  onClick={() => store.dev.jumpToMilestone(m)}
                >
                  M{m}
                </CeramicButton>
              ))}
            </div>
          </section>

          <section className="mb-3" aria-label="Jump along the path">
            <h3 className="mb-1.5 text-xs font-bold text-ink-muted">Jump along the path</h3>
            <div className="flex flex-col gap-1.5">
              <CeramicButton size="sm" fullWidth onClick={() => jumpToLesson("L3-3")} data-qa="dev-jump-ch3">
                Jump to Chapter 3 (L3-3)
              </CeramicButton>
              <CeramicButton size="sm" fullWidth onClick={() => jumpToLesson("L3-P")} data-qa="dev-jump-l3p">
                Jump to L3-P Capstone
              </CeramicButton>
            </div>
          </section>

          <section className="mb-3 grid grid-cols-2 gap-1.5">
            <CeramicButton size="sm" variant="gold" onClick={() => store.dev.addInk(500)}>
              +500 Ink
            </CeramicButton>
            <CeramicButton size="sm" onClick={() => store.dev.advanceClock(DEV_CLOCK_STEP_MS)}>
              Clock +6h
            </CeramicButton>
            <CeramicButton size="sm" onClick={() => store.dev.forceDue(6)}>
              Force 6 due
            </CeramicButton>
            <CeramicButton size="sm" variant="gold" onClick={() => store.claimIdleInk()}>
              Claim Ink
            </CeramicButton>
          </section>

          <section className="mb-3" aria-label="Daily Warm-Up and Root Mastery">
            <h3 className="mb-1.5 text-xs font-bold text-ink-muted">Daily Warm-Up &amp; mastery</h3>
            <div className="grid grid-cols-2 gap-1.5">
              <CeramicButton size="sm" onClick={() => store.dev.seedOverdue(12)} data-qa="dev-seed-overdue">
                Seed 12 overdue
              </CeramicButton>
              <CeramicButton size="sm" onClick={() => store.dev.resetDailyBoost()} data-qa="dev-reset-boost">
                Reset today
              </CeramicButton>
              <CeramicButton size="sm" onClick={() => store.dev.setBoost(60 * MINUTE_MS)} data-qa="dev-boost-60m">
                Boost 60m
              </CeramicButton>
              <CeramicButton size="sm" onClick={() => store.dev.setBoost(15_000)} data-qa="dev-boost-15s">
                Boost 15s
              </CeramicButton>
              <CeramicButton size="sm" className="col-span-2" onClick={() => store.dev.simulateInactivity(14)} data-qa="dev-decay-14d">
                Simulate 14 days away
              </CeramicButton>
            </div>
          </section>

          <section className="mb-3" aria-label="Motion">
            <h3 className="mb-1.5 text-xs font-bold text-ink-muted">Motion</h3>
            <CeramicButton size="sm" fullWidth onClick={previewIgnition} disabled={!lastDone} data-qa="dev-preview-ignition">
              Preview Constellation Ignition
            </CeramicButton>
            <p className="mt-1.5 text-xs text-ink-muted">
              {lastDone
                ? `Replays the return to Journey after finishing Lesson ${lessonLabel(lastDone.id)}. Nothing is saved.`
                : "Finish a lesson first: the ignition plays on the last one finished."}
            </p>
          </section>

          <section className="mb-3">
            <h3 className="mb-1.5 text-xs font-bold text-ink-muted">UI tier</h3>
            <div className="grid grid-cols-4 gap-1.5">
              {TIERS.map((t) => (
                <CeramicButton
                  key={String(t)}
                  size="sm"
                  variant={store.uiTierOverride === t ? "learn" : "neutral"}
                  aria-label={t === null ? "UI tier auto" : `UI tier ${t}`}
                  onClick={() => store.setUiTierOverride(t)}
                >
                  {t === null ? "Auto" : `T${t}`}
                </CeramicButton>
              ))}
            </div>
          </section>

          {devMode ? (
            <section className="mb-3" aria-label="Quick links">
              <h3 className="mb-1.5 text-xs font-bold text-ink-muted">Quick links</h3>
              <div className="grid grid-cols-3 gap-1.5">
                <CeramicButton size="sm" href="/learn" onClick={() => toggle(false)} data-qa="dev-link-learn">
                  Learn
                </CeramicButton>
                <CeramicButton size="sm" href="/roots" onClick={() => toggle(false)} data-qa="dev-link-roots">
                  Roots
                </CeramicButton>
                <CeramicButton size="sm" href="/battle" onClick={() => toggle(false)} data-qa="dev-battle">
                  Vaults
                </CeramicButton>
              </div>
            </section>
          ) : null}

          <CeramicButton
            size="sm"
            fullWidth
            variant={confirmReset ? "play" : "neutral"}
            className={confirmReset ? undefined : "text-error"}
            onClick={resetAll}
            data-qa="dev-reset"
            data-confirm={confirmReset ? "1" : "0"}
          >
            {confirmReset ? "Confirm reset?" : "Reset all progress"}
          </CeramicButton>
        </SurfacePlate>
      ) : null}

      <CeramicButton
        size="sm"
        variant={open ? "learn" : "neutral"}
        aria-expanded={open}
        aria-label={open ? "Close Dev QA" : "Open Dev QA"}
        onClick={() => toggle(!open)}
        data-qa="dev-toggle"
        className={cn("gap-1.5")}
      >
        <CustomGlyph name="bolt" size={16} />
        QA
      </CeramicButton>
    </div>
  );
}
