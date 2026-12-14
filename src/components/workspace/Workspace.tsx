"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { IdleRewardCard } from "@/components/home/IdleRewardCard";
import { NextBossCard } from "@/components/home/NextBossCard";
import { PracticeVaultCard } from "@/components/home/PracticeVaultCard";
import { WorkbenchStrip } from "@/components/home/WorkbenchStrip";
import { DailyWarmUpModal } from "@/components/lesson/DailyWarmUpModal";
import { PlacementGate } from "@/components/lesson/PlacementGate";
import { DailyWarmUpCard } from "@/components/mastery/DailyWarmUpCard";
import { fillTemplate } from "@/data/copy";
import { isLessonId, LESSONS, LESSONS_BY_ID, lessonLabel } from "@/data/mvpCurriculum";
import { WORKSPACE_UI } from "@/data/promptTemplates";
import { lessonAccess } from "@/engine/devAccess";
import type { GameState } from "@/engine/gameTypes";
import { nextLessonId, unlockedWordIds } from "@/engine/gameState";
import { resolveHeroState } from "@/engine/heroState";
import { isFeatureUnlocked, TAB_MILESTONE } from "@/engine/milestones";
import { resolveWarmUpEntry } from "@/engine/warmUp";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/cn";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { prefersReducedMotion, ROUTE_MS, SPRING, STAGGER_S } from "@/lib/motion";
import { leanIn, pullBackIn, releaseExitBeats, settle } from "@/lib/routeTransitions";
import { useTransitionStore } from "@/lib/transitionStore";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";
import { CHAPTER_IDS, ChapterArc, ChapterCluster, chapterLessons, ChapterStage, currentChapter, FocalCard, UpNextCard, type Status } from "./JourneyTimeline";
import { RootMasteryRail } from "./RootMasteryRail";

/**
 * The Journey workspace at both `/` and `/learn`: the Constellation. Desktop (≥1024px): a stage (~64%) and a
 * deck (~36%). The stage holds the readout with finished chapters as compact gold clusters beside it, then the
 * current chapter's sweeping star chart across the full width with the focal card docked at the bottom left;
 * the deck holds the Daily Warm-Up module and root mastery. Phone: the warm-up card, the up-next quick-start above the fold, then each chapter as a card, then
 * root mastery.
 */
export function Workspace() {
  const store = useBadraStore();
  const devMode = useDevModeOn();
  const now = useNow();
  const [overlay, setOverlay] = useState<"placement" | "review" | null>(null);
  const ready = store.hasHydrated && now !== null;
  const root = useRef<HTMLDivElement>(null);
  const onLessonLink = useLessonLinkTransition(root);
  const armed = useTransitionStore((s) => s.justCompletedLessonId);

  // Next keeps a visited route alive, so a Journey that leaned in before a lesson is shown again as it was left:
  // return it to rest before paint, every time it is shown.
  useLayoutEffect(() => {
    if (!ready) return;
    releaseExitBeats();
    settle(root.current);
  }, [ready]);

  // Post-Lesson Constellation Ignition: consumed once, on arrival, and cleared at once (a refresh never replays it).
  // Under reduced motion the finished state simply shows.
  useEffect(() => {
    if (!ready || !armed) return;
    const animate = !prefersReducedMotion();
    if (useTransitionStore.getState().consumeIgnition(animate) && animate) pullBackIn(root.current);
  }, [ready, armed]);

  if (!ready) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_clamp(340px,33%,460px)] lg:gap-6" aria-busy="true">
        <div className="min-h-[420px] rounded-2xl glass lg:min-h-[calc(100dvh-108px)]">
          <span className="sr-only">Loading your journey</span>
        </div>
        <div className="hidden min-h-48 rounded-2xl glass lg:block" />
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

  const status: Status = (id) => lessonAccess(state, id, devMode);
  const chapter = currentChapter(status);
  const finished = CHAPTER_IDS.filter((c) => c < chapter);
  const total = LESSONS.length;
  const done = LESSONS.filter((l) => state.completedLessonIds.includes(l.id)).length;
  const quiet = warmUp.kind === "ready";
  const fresh = state.completedLessonIds.length === 0;
  const firstWord = hero.kind === "start_first_word";
  const cue =
    next && !firstWord
      ? warmUp.kind === "ready"
        ? fillTemplate(WORKSPACE_UI.cueWarmUp, { lesson: lessonLabel(next) })
        : warmUp.kind === "boost_active"
          ? fillTemplate(WORKSPACE_UI.cueBoost, { lesson: lessonLabel(next) })
          : null
      : null;
  const focal = { next, fresh, firstWord, quiet, onPlacement: () => setOverlay("placement") };
  const chapterHead = (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
      <h2 className="text-[15px] font-bold text-ink">{fillTemplate(WORKSPACE_UI.chapter, { n: String(chapter) })}</h2>
      <span className="text-[13px] font-semibold text-mut">
        {chapterLessons(chapter).every((l) => status(l.id) === "done")
          ? WORKSPACE_UI.chapterComplete
          : fillTemplate(WORKSPACE_UI.chapterProgress, {
              done: String(chapterLessons(chapter).filter((l) => status(l.id) === "done").length),
              total: String(chapterLessons(chapter).length),
            })}
      </span>
    </div>
  );

  return (
    <div
      ref={root}
      onClickCapture={onLessonLink}
      className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(340px,33%,460px)] lg:gap-6"
      data-milestone={m}
      data-qa="workspace"
    >
      {/* ---------- Desktop stage ---------- */}
      <section aria-label={WORKSPACE_UI.journeyTitle} className="hidden min-w-0 lg:flex lg:min-h-[calc(100dvh-108px)] lg:flex-col lg:gap-4 lg-short:gap-2" data-qa="journey">
        <div className="flex flex-wrap items-start gap-x-12 gap-y-5 lg-short:gap-y-2.5">
          <Readout done={done} total={total} cue={cue} />
          {finished.map((c) => (
            <ChapterCluster key={c} chapter={c} status={status} className="w-[min(100%,340px)]" />
          ))}
        </div>
        <ChapterStage chapter={chapter} status={status} head={chapterHead} card={<FocalCard {...focal} />} />
      </section>

      {/* ---------- Deck (desktop) / momentum card (phone) ---------- */}
      {/* Desktop: the deck fills the screen height and never grows past it (a long root list scrolls inside). */}
      <aside className="flex min-w-0 flex-col gap-4 lg:h-[calc(100dvh-108px)] lg:min-h-[calc(100dvh-108px)]" aria-label="Today">
        <DailyWarmUpCard entry={warmUp} now={now} next={next} onStart={() => setOverlay("review")} />
        <div className="lg:hidden">
          <UpNextCard {...focal} />
        </div>
        <section aria-label={WORKSPACE_UI.journeyTitle} className="flex flex-col gap-3.5 lg:hidden" data-qa="journey-mobile">
          <div className="mt-2 flex items-baseline justify-between gap-3 px-0.5">
            <h1 className="text-[18px] font-extrabold tracking-[-0.02em] text-ink">{WORKSPACE_UI.journeyTitle}</h1>
            <span className="text-[13px] text-mut tabular-nums" data-qa="journey-count-mobile">
              {fillTemplate(WORKSPACE_UI.lessonsFinished, { done: String(done), total: String(total) })}
            </span>
          </div>
          {finished.map((c) => (
            <div key={c} className="glass rounded-2xl p-4">
              <ChapterCluster chapter={c} status={status} />
            </div>
          ))}
          <div className="glass rounded-2xl p-4">
            <div className="mb-1.5">{chapterHead}</div>
            <ChapterArc chapter={chapter} status={status} />
          </div>
        </section>
        <RootMasteryRail state={state} now={now} devMode={devMode} className="lg:flex-1" />
        {showWorkbench ? <WorkbenchStrip state={state} /> : null}
        {showIdle ? <IdleRewardCard state={state} now={now} /> : null}
        {showBoss ? <NextBossCard state={state} /> : null}
        {showPractice ? <PracticeVaultCard /> : null}
      </aside>

      {overlay === "placement" ? <PlacementGate onClose={() => setOverlay(null)} /> : null}
      {overlay === "review" ? <DailyWarmUpModal onClose={() => setOverlay(null)} /> : null}
    </div>
  );
}

/** The center of the drawn node for `lessonId` (any visible `data-node` mark), else of the tapped link. */
function nodeCenter(lessonId: string, link: HTMLElement): { x: number; y: number } {
  const marks = [...document.querySelectorAll<Element>(`[data-node="${lessonId}"]`)];
  const r = (marks.find((el) => el.getClientRects().length > 0) ?? link).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/**
 * Optical Aperture Focus / Eclipse Reveal, the Journey's half: a plain tap on any lesson link here (a chart node,
 * the focal card, the phone quick-start, a finished chapter's drawer) leans the Journey in and dims it for
 * 100ms (140ms for a capstone, whose gold ring starts spreading from its node), then opens the lesson. Modified
 * clicks (new tab, etc.), links inside a dialog and reduced motion keep the link's own instant navigation.
 */
function useLessonLinkTransition(root: RefObject<HTMLDivElement | null>) {
  const router = useRouter();
  const leaving = useRef(false);
  return (e: MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>("a[href^='/learn/']");
    if (!link || link.target === "_blank" || link.closest("[aria-modal=true]")) return;
    const id = link.getAttribute("href")!.slice("/learn/".length).split(/[?#]/)[0];
    if (!isLessonId(id)) return;
    const capstone = LESSONS_BY_ID[id].kind === "passage";
    const transitions = useTransitionStore.getState();
    transitions.setIntent(capstone ? "capstone" : "lesson");
    if (prefersReducedMotion()) return;
    e.preventDefault();
    if (leaving.current) return;
    leaving.current = true;
    const ms = capstone ? ROUTE_MS.capstoneExit : ROUTE_MS.lessonExit;
    if (capstone) {
      const { x, y } = nodeCenter(id, link);
      transitions.firePulse(x, y);
    }
    leanIn(root.current, ms);
    window.setTimeout(() => {
      leaving.current = false;
      router.push(`/learn/${id}`);
    }, ms);
  };
}

/** The stage's readout: the title, lessons finished, one pill per lesson, and the adaptive quick-start cue. */
function Readout({ done, total, cue }: { done: number; total: number; cue: string | null }) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-[22px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{WORKSPACE_UI.journeyTitle}</h1>
      <p className="text-[13.5px] text-mut tabular-nums" data-qa="journey-count">
        {fillTemplate(WORKSPACE_UI.lessonsFinished, { done: String(done), total: String(total) })}
      </p>
      <span className="mt-1.5 flex gap-[5px]" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <motion.i
            key={i}
            className={cn("block h-1 w-[22px] rounded-full", i < done ? "bg-gold" : "bg-line")}
            initial={{ opacity: 0, scaleX: 0.4 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ ...SPRING, delay: i * STAGGER_S }}
          />
        ))}
      </span>
      {cue ? <p className="mt-2 max-w-[360px] text-[13.5px] leading-relaxed text-mut" data-qa="journey-cue">{cue}</p> : null}
    </header>
  );
}
