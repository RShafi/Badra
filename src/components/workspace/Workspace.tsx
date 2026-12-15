"use client";

import { AnimatePresence, motion } from "framer-motion";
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
import { isLessonId, LESSONS, LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { WORKSPACE_UI } from "@/data/promptTemplates";
import type { LessonId } from "@/data/types";
import { lessonAccess } from "@/engine/devAccess";
import type { GameState } from "@/engine/gameTypes";
import { nextLessonId, unlockedWordIds } from "@/engine/gameState";
import { resolveHeroState } from "@/engine/heroState";
import { isFeatureUnlocked, TAB_MILESTONE } from "@/engine/milestones";
import { resolveWarmUpEntry } from "@/engine/warmUp";
import { PC_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/cn";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { prefersReducedMotion, ROUTE_MS } from "@/lib/motion";
import { leanIn, pullBackIn, releaseExitBeats, settle } from "@/lib/routeTransitions";
import { useTransitionStore } from "@/lib/transitionStore";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";
import { FocusRootsCard } from "./FocusRootsCard";
import { ChapterArc, ChapterSky, chapterLessons, ChapterSwitcher, ChapterTitle, currentChapter, type Status } from "./JourneyTimeline";
import { LessonDock, type DockModel } from "./LessonDock";

/** The chapter crossfade on the stage (an optical fade, ~220ms). */
const STAGE_FADE = { duration: 0.22, ease: "easeOut" } as const;

/**
 * The Journey workspace at both `/` and `/learn`: the Constellation, one chapter at a time.
 *
 * Desktop (≥1024px), sized to the screen with no page scroll: the stage (left) holds the title with lessons
 * finished, the chapter switcher, the chapter on stage across the open sky, and the wide lesson dock under it;
 * the deck (right) holds the Daily Warm-Up and Focus roots (at most four, then "All X roots in Root Codex").
 * Phone: the title and switcher, the warm-up, the chapter as a vertical bow, the lesson card, Focus roots.
 *
 * The stage opens on the chapter in progress, or on the chapter of a lesson just finished so its ignition
 * plays in view; it returns there whenever the Journey is shown again.
 */
export function Workspace() {
  const store = useBadraStore();
  const devMode = useDevModeOn();
  const now = useNow();
  const wide = useMediaQuery(PC_QUERY);
  const [overlay, setOverlay] = useState<"placement" | "review" | null>(null);
  /** The chapter the learner picked in the switcher (null: the default chapter). */
  const [view, setView] = useState<number | null>(null);
  /** The chapter of the lesson just finished, kept after its ignition so the stage stays where it played. */
  const [pinned, setPinned] = useState<number | null>(null);
  /** The star picked on the chart (null: the chapter's default). */
  const [picked, setPicked] = useState<LessonId | null>(null);
  const ready = store.hasHydrated && now !== null;
  const root = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLElement>(null);
  const onLessonLink = useLessonLinkTransition(root);
  const armed = useTransitionStore((s) => s.justCompletedLessonId);
  const igniting = useTransitionStore((s) => s.igniting);

  // Next keeps a visited route alive, so a Journey that leaned in before a lesson is shown again as it was left:
  // return it to rest before paint, every time it is shown, and put the stage back on its default chapter.
  useLayoutEffect(() => {
    if (!ready) return;
    releaseExitBeats();
    settle(root.current);
    /* eslint-disable react-hooks/set-state-in-effect -- a returning visit starts from the default chapter */
    setView(null);
    setPicked(null);
    setPinned(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [ready]);

  // Post-Lesson Constellation Ignition: consumed once, on arrival, and cleared at once (a refresh never replays it).
  // Under reduced motion the finished state simply shows.
  useEffect(() => {
    if (!ready || !armed) return;
    const animate = !prefersReducedMotion();
    // Keep the stage on the chapter just finished (over any chapter or star picked before), so the ignition plays in view.
    /* eslint-disable react-hooks/set-state-in-effect -- the arrival of an ignition moves the stage */
    setView(null);
    setPicked(null);
    setPinned(LESSONS_BY_ID[armed].chapter);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (useTransitionStore.getState().consumeIgnition(animate) && animate) pullBackIn(root.current);
  }, [ready, armed]);

  if (!ready) {
    return (
      <div className="grid gap-4 lg:h-[calc(100dvh-108px)] lg:grid-cols-[minmax(0,1fr)_clamp(320px,30%,420px)] lg:gap-6" aria-busy="true">
        <div className="min-h-[420px] rounded-2xl glass lg:min-h-0">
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
  const current = currentChapter(status);
  const justFinished = armed ?? igniting?.lessonId ?? null;
  const chapter = view ?? pinned ?? (justFinished ? LESSONS_BY_ID[justFinished].chapter : current);
  const total = LESSONS.length;
  const done = LESSONS.filter((l) => state.completedLessonIds.includes(l.id)).length;
  const fresh = state.completedLessonIds.length === 0;
  const firstWord = hero.kind === "start_first_word";

  // The dock: the star picked on this chapter, else its lesson up next, else (a finished chapter) the chapter
  // itself, else (a chapter not open yet) its first lesson.
  const lessons = chapterLessons(chapter);
  const selectedId = picked && lessons.some((l) => l.id === picked) ? picked : (lessons.find((l) => status(l.id) === "next")?.id ?? null);
  const chapterDone = lessons.every((l) => status(l.id) === "done");
  const model: DockModel = selectedId
    ? { kind: "lesson", lesson: LESSONS_BY_ID[selectedId], s: status(selectedId) }
    : chapterDone
      ? { kind: next ? "chapter" : "allDone", chapter }
      : { kind: "lesson", lesson: lessons[0], s: status(lessons[0].id) };
  const shownId = model.kind === "lesson" ? model.lesson.id : null;

  const onView = (c: number) => {
    setView(c);
    setPicked(null);
  };
  const onSelect = (id: LessonId) => {
    setPicked(id);
    // On a phone the card sits under the chart: bring it into view so the pick is seen.
    if (!wide) dock.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const warmUpCard = <DailyWarmUpCard entry={warmUp} now={now} next={next} compact={!wide} onStart={() => setOverlay("review")} />;

  return (
    <div
      ref={root}
      onClickCapture={onLessonLink}
      className={cn(
        "flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(320px,30%,420px)] lg:gap-6",
        // One screen tall on a desktop: the header band and bottom padding (108px), plus the Dev Mode strip
        // (62px with its margin) while that testing mode is on.
        devMode ? "lg:h-[calc(100dvh-170px)]" : "lg:h-[calc(100dvh-108px)]",
      )}
      data-milestone={m}
      data-qa="workspace"
    >
      {/* ---------- Stage ---------- */}
      <section aria-label={WORKSPACE_UI.journeyTitle} className="flex min-w-0 flex-col gap-4 lg:min-h-0 lg-short:gap-3" data-qa="journey">
        <header className="flex min-w-0 flex-col gap-3 lg-short:gap-2.5">
          <div className="flex items-baseline justify-between gap-3 lg:justify-start">
            <h1 className="text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-ink lg:text-[22px]">{WORKSPACE_UI.journeyTitle}</h1>
            <p className="text-[13px] text-mut tabular-nums lg:text-[13.5px]" data-qa="journey-count">
              {fillTemplate(WORKSPACE_UI.lessonsFinished, { done: String(done), total: String(total) })}
            </p>
          </div>
          <ChapterSwitcher view={chapter} current={current} status={status} onView={onView} />
        </header>

        {wide ? null : warmUpCard}

        <div id="journey-chapter-panel" role="tabpanel" aria-label={fillTemplate(WORKSPACE_UI.chapter, { n: String(chapter) })} className="relative min-w-0 lg:min-h-0 lg:flex-1" data-qa="chapter-stage" data-chapter={chapter}>
          {wide ? (
            <AnimatePresence initial={false}>
              <motion.div
                key={chapter}
                className="absolute inset-0 flex flex-col gap-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={STAGE_FADE}
              >
                <ChapterTitle chapter={chapter} status={status} current={current} />
                <div className="min-h-0 flex-1">
                  <ChapterSky chapter={chapter} status={status} selected={shownId} onSelect={onSelect} />
                </div>
              </motion.div>
            </AnimatePresence>
          ) : (
            <motion.div key={chapter} className="flex flex-col gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={STAGE_FADE}>
              <ChapterTitle chapter={chapter} status={status} current={current} />
              <ChapterArc chapter={chapter} status={status} selected={shownId} onSelect={onSelect} />
            </motion.div>
          )}
        </div>

        <LessonDock ref={dock} model={model} next={next} fresh={fresh} firstWord={firstWord} quiet={warmUp.kind === "ready"} onPlacement={() => setOverlay("placement")} />
      </section>

      {/* ---------- Deck ---------- */}
      <aside className="flex min-w-0 flex-col gap-4 lg:min-h-0" aria-label="Today">
        {wide ? warmUpCard : null}
        <FocusRootsCard state={state} now={now} chapter={chapter} devMode={devMode} className="lg:min-h-0 lg:flex-1" />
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
 * Optical Aperture Focus / Eclipse Reveal, the Journey's half: a plain tap on any lesson link here (the dock's
 * button) leans the Journey in and dims it for 100ms (140ms for a capstone, whose gold ring starts spreading
 * from its node), then opens the lesson. Modified clicks (new tab, etc.), links inside a dialog and reduced
 * motion keep the link's own instant navigation.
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

