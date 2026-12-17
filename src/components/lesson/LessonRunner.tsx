"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type Variants } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { CeramicButton, CustomGlyph, ProgressBar, SurfacePlate } from "@/components/ceramic";
import { LESSON_UI, MASTERY_UI } from "@/data/promptTemplates";
import { GUIDED_FIRST_CHARMS, LESSONS, LESSONS_BY_ID, lessonLabel } from "@/data/mvpCurriculum";
import { WORDS } from "@/data/mvpLexicon";
import type { LessonId, WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { nextLessonId } from "@/engine/gameState";
import type { Milestone } from "@/engine/gameTypes";
import { lessonCompletionInk } from "@/engine/idleEconomy";
import { buildLessonPlan, lessonWrapUp, stepDrillWords, wordsDeducedAfter, wordsTaughtBefore, type LessonStep } from "@/engine/lessonPlan";
import { DevModeBar } from "@/components/dev/DevModeBar";
import { CopyScopeProvider } from "@/components/ui/CopyScope";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { CelebrationEmblem } from "@/components/mastery/Celebration";
import { FamilyRecap } from "@/components/mastery/FamilyRecap";
import { RootMasteryPanel } from "@/components/mastery/RootMasteryPanel";
import { formatBoostLeft, isBoostActive, summarizeSession, type SessionMasterySummary } from "@/engine/rootMastery";
import { useBoostRemaining } from "@/components/mastery/BoostPill";
import { fillTemplate } from "@/data/copy";
import { SessionSignalsContext, type SessionSignals } from "./SessionSignals";
import { stopAudio } from "@/lib/audio";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { cn } from "@/lib/cn";
import { EASE_SETTLE, ROUTE_MS, STEP_GLIDE } from "@/lib/motion";
import { useTransitionStore } from "@/lib/transitionStore";
import { useBadraStore } from "@/store/useBadraStore";
import { CopyText } from "./CopyText";
import { LessonFooterSlotProvider } from "./LessonFooter";
import { StepPresenceContext } from "./StepPresence";
import { StepView } from "./StepView";
import type { ExerciseOutcome } from "./exercises/useChoiceExercise";
import { useStepQueue } from "./useStepQueue";

interface Summary {
  ink: number;
  isReplay: boolean;
  /** A Dev Mode preview: nothing was graded or saved. */
  devPreview?: boolean;
  milestoneBefore: Milestone;
  milestoneAfter: Milestone;
  newWords: WordId[];
  masteryChecks: WordId[];
  next: LessonId | null;
  /** The Root Mastery breakdown (first completions only). */
  mastery?: SessionMasterySummary;
  error?: string;
}

/**
 * Full-screen lesson takeover (SPEC §5): runs whatever steps the lesson's manifest compiles to (SPEC §12)
 * and shows its wrap-up. It never branches on which lesson it is. Grading is implicit — a word's first
 * payoff-run pick (else its first blind-audio pick) is the FSRS signal; already-unlocked words run as a
 * Mastery Check.
 *
 * A completed lesson opens in Replay Mode (“Reviewing”): it always starts on the first step, Back and Next
 * move freely, exercises stay playable, and finishing saves nothing (no completion, Ink or FSRS review).
 * “Replay lesson” on the wrap-up starts a fresh session, again on the first step.
 *
 * Dev Mode (`devPreview`) runs any lesson the same way as a replay (free Back / Next, nothing graded, nothing
 * saved: no completion, Ink, unlock or FSRS review) and adds a step jumper to the header.
 */
export function LessonRunner({ lessonId, devPreview = false }: { lessonId: LessonId; devPreview?: boolean }) {
  const [session, setSession] = useState(0);
  const replay = () => {
    stopAudio();
    setSession((n) => n + 1);
  };
  // Arrival, once per visit (a replay restarts the session in place, without it): Optical Aperture Focus for a
  // lesson, the Eclipse Reveal glide for a chapter capstone. A calm opacity fade under reduced motion.
  const reduced = useReducedMotion() ?? false;
  const [capstone] = useState(() => useTransitionStore.getState().intent === "capstone" || LESSONS_BY_ID[lessonId].kind === "passage");
  useEffect(() => {
    useTransitionStore.getState().takeIntent();
  }, []);
  const from = reduced ? { opacity: 0 } : capstone ? { opacity: 0, y: 14, scale: 0.97 } : { opacity: 0, scale: 0.97 };
  const ms = reduced ? ROUTE_MS.reduced : capstone ? ROUTE_MS.capstoneIn : ROUTE_MS.lessonIn;
  return (
    <motion.div
      initial={from}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: ms / 1000, ease: EASE_SETTLE }}
      data-qa="lesson-stage"
      data-entrance={capstone ? "eclipse" : "aperture"}
    >
      <LessonSession key={session} lessonId={lessonId} devPreview={devPreview} onReplay={replay} />
    </motion.div>
  );
}

type GlideDir = 1 | -1;

/** Tight Directional Glide: forward steps enter from the right and leave to the left (mirrored for Back). */
function glideVariants(reduced: boolean): Variants {
  const fade = { duration: ROUTE_MS.reduced / 1000 };
  return {
    enter: (dir: GlideDir) => (reduced ? { opacity: 0 } : { opacity: 0, x: STEP_GLIDE.enterX * dir }),
    center: { opacity: 1, x: 0, transition: reduced ? fade : { duration: STEP_GLIDE.in, ease: EASE_SETTLE } },
    exit: (dir: GlideDir) =>
      reduced ? { opacity: 0, transition: fade } : { opacity: 0, x: -STEP_GLIDE.exitX * dir, transition: { duration: STEP_GLIDE.out, ease: EASE_SETTLE } },
  };
}

/**
 * One step (or the wrap-up) on the stage. While it glides out it is an inert ghost: no data hooks, no focus, no
 * keys, and its dock button, feedback sheet and Root lens are gone (`StepPresenceContext`), so the dock and the
 * progress bar never move and nothing can act on the step that replaced it.
 */
function StepFrame({
  ref,
  dir,
  data,
  children,
}: {
  ref?: Ref<HTMLDivElement>;
  dir: GlideDir;
  data?: Record<`data-${string}`, string | number | undefined>;
  children: ReactNode;
}) {
  const present = useIsPresent();
  const reduced = useReducedMotion() ?? false;
  return (
    <StepPresenceContext.Provider value={present}>
      <motion.div
        ref={ref}
        custom={dir}
        variants={glideVariants(reduced)}
        initial="enter"
        animate="center"
        exit="exit"
        inert={!present}
        aria-hidden={present ? undefined : true}
        className={present ? undefined : "pointer-events-none"}
        {...(present ? data : undefined)}
      >
        {children}
      </motion.div>
    </StepPresenceContext.Provider>
  );
}

function LessonSession({ lessonId, devPreview, onReplay }: { lessonId: LessonId; devPreview: boolean; onReplay: () => void }) {
  const router = useRouter();
  const lesson = LESSONS_BY_ID[lessonId];
  const [start] = useState(() => {
    const s = useBadraStore.getState();
    return {
      isReplay: s.completedLessonIds.includes(lessonId),
      unlocked: new Set(Object.keys(s.unlockedWords) as WordId[]),
      milestone: s.milestone,
      plan: buildLessonPlan(lessonId, { starOf: (id) => s.unlockedWords[id]?.starTier }),
      // Root Mastery (SPEC §13): the boost counts for this lesson if it was running at the start, even if it ends mid-lesson.
      mastery: s.mastery,
      startedAt: s.now(),
      boostActiveAtStart: isBoostActive(s.mastery, s.now()),
    };
  });
  // Root lens taps and hints shown, tallied quietly for the wrap-up's "Clean run" cue (never a penalty).
  const tally = useRef({ rootLens: 0, hints: 0 });
  const [signals] = useState<SessionSignals>(() => ({
    rootLens: () => {
      tally.current.rootLens += 1;
    },
    hint: () => {
      tally.current.hints += 1;
    },
  }));
  // A Dev Mode preview navigates like a replay: free Back / Next, nothing graded.
  const queue = useStepQueue(start.plan.steps, { replay: start.isReplay || devPreview });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);
  const [feedbackSlot, setFeedbackSlot] = useState<HTMLDivElement | null>(null);
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const finished = useRef(false);

  useEffect(() => () => stopAudio(), []);

  // The feedback sheet slides up over the stage instead of pushing it. When it would cover the end of the step,
  // a spacer adds room under the step and the page scrolls just enough to show it; the Arabic never jumps. The
  // scroll stops before the step's question (its first heading) would slide under the sticky header: on a phone a
  // tall step keeps its question readable and lets the sheet cover the bottom of the step instead.
  // A story beat's check (`story-question`, under a sentence with earlier lines dimmed above it) is the anchor
  // instead: the question and every choice scroll clear of the sheet with breathing room, and the earlier story
  // context may scroll up under the header. The pass reruns when the stage resizes (the Root lens opening or closing
  // after an answer), and only ever scrolls to one absolute target, so two passes never stack.
  useEffect(() => {
    if (!feedbackSlot) return;
    let frame = 0;
    const realign = () => {
      const room = spacer.current;
      if (!room) return;
      const height = feedbackSlot.offsetHeight;
      if (height === 0) {
        room.style.height = "0px";
        return;
      }
      const stepEl = document.querySelector("[data-step-index]");
      if (!stepEl) return;
      const story = stepEl.querySelector("[data-qa=story-question]");
      const anchor = story ?? stepEl;
      const clearance = 16;
      const overlap = () => anchor.getBoundingClientRect().bottom - feedbackSlot.getBoundingClientRect().top + clearance;
      if (overlap() <= 0) return;
      // Room under the step for the scroll: the sheet's measured height (and the clearance, for a story check).
      room.style.height = `${story ? height + clearance : height}px`;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Absolute targets (page offsets), so a second pass while a smooth scroll still runs never adds to the first.
        const y = window.scrollY;
        const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
        const question = story ?? stepEl.querySelector("[data-qa=exercise-prompt], h2, h1") ?? stepEl;
        const need = y + overlap();
        const cap = y + question.getBoundingClientRect().top - headerBottom - (story ? 12 : 8);
        const target = Math.min(need, cap);
        if (target > y + 1) window.scrollTo({ top: target, behavior: "smooth" });
      });
    };
    const observer = new ResizeObserver(realign);
    observer.observe(feedbackSlot);
    const stage = document.querySelector("[data-qa=lesson-stage]");
    if (stage) observer.observe(stage);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [feedbackSlot]);

  // Popovers that list words see what was taught before this step, never the step's own drill words.
  const currentStep = queue.current?.step ?? null;
  const copyScope = useMemo(() => {
    if (!currentStep) return {};
    const index = start.plan.steps.findIndex((s) => s.id === currentStep.id);
    // Words a later step asks the learner to deduce stay out of the lists until then (spoiler rule).
    // A compared word's caption (`compareGloss`) is also the meaning its word popovers show on this step.
    const glosses =
      currentStep.kind === "decode"
        ? currentStep.compareGloss
        : currentStep.kind === "story" && currentStep.display.type === "pattern"
          ? currentStep.display.compareGloss
          : undefined;
    return {
      known: wordsTaughtBefore(lessonId, start.plan.steps, index),
      hidden: new Set([...stepDrillWords(currentStep), ...wordsDeducedAfter(start.plan.steps, index)]),
      ...(glosses ? { glosses } : {}),
    };
  }, [currentStep, lessonId, start.plan.steps]);

  // Deploy & Bloom: commit the lesson once every step (and gentle retry) is done. A replay commits nothing.
  useEffect(() => {
    if (!queue.done || finished.current) return;
    finished.current = true;
    if (start.isReplay || devPreview) {
      queueMicrotask(() =>
        setSummary({
          ink: 0,
          isReplay: start.isReplay,
          devPreview,
          milestoneBefore: start.milestone,
          milestoneAfter: start.milestone,
          newWords: [],
          masteryChecks: [],
          // A preview offers the next lesson in path order, so Dev Mode can walk the whole path.
          next: devPreview ? (LESSONS[LESSONS.findIndex((l) => l.id === lessonId) + 1]?.id ?? null) : nextLessonId(useBadraStore.getState()),
        }),
      );
      return;
    }
    const attempts: Partial<Record<WordId, AttemptSignal>> = {};
    // The payoff run (every word, no hints) is the cleanest signal, so it goes first.
    for (const step of start.plan.steps) {
      if (step.kind !== "payoff_run") continue;
      const perWord = queue.firstOutcomes.get(step.id)?.perWord ?? {};
      for (const [wordId, outcome] of Object.entries(perWord) as [WordId, AttemptSignal][]) attempts[wordId] ??= outcome;
    }
    for (const step of start.plan.steps) {
      if (step.kind !== "blind_audio") continue;
      const outcome = queue.firstOutcomes.get(step.id);
      if (outcome && !attempts[step.wordId]) attempts[step.wordId] = outcome;
    }
    // Clean run: every graded first try right with no hint taps, no story-check hint shown, no Root lens.
    const outcomes = [...queue.firstOutcomes.values()];
    const cleanRun = tally.current.rootLens === 0 && tally.current.hints === 0 && outcomes.every((o) => o.correct && o.hintTaps === 0);
    const store = useBadraStore.getState();
    const now = store.now();
    const boostApplied = start.boostActiveAtStart || isBoostActive(store.mastery, now);
    const result = store.completeLesson(lessonId, attempts, { cleanRun, rootLensCount: tally.current.rootLens, boostActiveAtStart: start.boostActiveAtStart });
    const after = useBadraStore.getState();
    const mastery = result.ok
      ? summarizeSession(start.mastery, after.mastery, { kind: "lesson", boostApplied, cleanRunNoHints: cleanRun, rootLensCount: tally.current.rootLens }, start.startedAt, now)
      : undefined;
    // Deferred so the summary isn't set synchronously inside the effect body.
    queueMicrotask(() =>
      setSummary({
        ink: result.ok ? lessonCompletionInk(lessonId, start.isReplay) : 0,
        isReplay: start.isReplay,
        milestoneBefore: start.milestone,
        milestoneAfter: after.milestone,
        newWords: lesson.wordIds.filter((id) => !start.unlocked.has(id)),
        masteryChecks: lesson.wordIds.filter((id) => start.unlocked.has(id)),
        next: nextLessonId(after),
        mastery,
        error: result.ok ? undefined : result.reason,
      }),
    );
  }, [queue.done, queue.firstOutcomes, lessonId, lesson.wordIds, start, devPreview]);

  useLessonKeys({ onEscape: () => (summary ? leaveForJourney() : setConfirmExit(true)) });

  // Back / Next (Next: replay only): stop any sound first, so nothing plays into the step; it remounts fresh.
  const goBack = () => {
    if (!queue.canGoBack) return;
    stopAudio();
    queue.back();
  };
  const goNext = () => {
    if (!queue.canGoNext) return;
    stopAudio();
    queue.next();
  };
  const jumpTo = (index: number) => {
    stopAudio();
    queue.jump(index);
  };
  const canGoBack = !summary && queue.canGoBack;
  const canGoNext = !summary && queue.canGoNext;
  const replay = start.isReplay && !devPreview;
  const freeNav = start.isReplay || devPreview;

  // Which way the stage glides: forward unless the learner went back (Back or an earlier jump).
  const [nav, setNav] = useState<{ index: number; dir: GlideDir }>({ index: queue.index, dir: 1 });
  if (nav.index !== queue.index) setNav({ index: queue.index, dir: queue.index < nav.index ? -1 : 1 });
  const stepKey = queue.current?.key ?? null;
  const completeStep = queue.completeStep;
  const onStepComplete = useMemo(() => (outcome: ExerciseOutcome | null) => (stepKey ? completeStep(stepKey, outcome) : undefined), [stepKey, completeStep]);

  // Leaving a lesson just finished for the Journey arms the Constellation ignition there (once; never for a
  // replay, a Dev Mode preview or a run that couldn't be saved).
  const finishedNow = summary !== null && !summary.isReplay && !summary.devPreview && !summary.error;
  const armIgnition = () => {
    if (finishedNow) useTransitionStore.getState().markCompleted(lessonId);
  };
  const leaveForJourney = () => {
    armIgnition();
    router.push("/learn");
  };

  const progress = summary ? queue.total : queue.index;
  const finishLabel = queue.onLastStep ? UI_COPY.common.finish : UI_COPY.common.next;

  return (
    <div className="flex min-h-[100dvh] flex-col" data-replay={replay ? "1" : undefined} data-dev-preview={devPreview ? "1" : undefined}>
      {/* Header, stage and dock share one centered column (780px, 900px on desktop), so they line up. */}
      <header className="sticky top-0 z-20 bg-bg">
        <div className="mx-auto flex h-16 w-full max-w-[780px] items-center gap-3.5 px-4 lg:max-w-[900px] lg:px-5" data-qa="lesson-header">
          <button
            type="button"
            onClick={() => (summary ? leaveForJourney() : setConfirmExit(true))}
            aria-label={UI_COPY.runner.exit}
            title={UI_COPY.runner.exitTitle}
            data-qa="lesson-exit"
            className="-ml-2 flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-mut transition-colors hover:bg-hover hover:text-ink"
          >
            <CustomGlyph name="close" size={22} />
          </button>
          <ProgressBar value={progress} max={queue.total} label={uiText(UI_COPY.runner.progress, { lesson: lessonLabel(lessonId) })} size="xs" className="min-w-8 flex-1" />
          <LessonBoostPill />
          {/* A step's top-bar tool (the Root lens) lands here (HeaderAction). */}
          <div ref={setHeaderSlot} className="flex shrink-0 items-center empty:hidden" data-qa="lesson-tools" />
          {replay ? (
            <span
              className="flex h-7 shrink-0 items-center rounded-full border border-line2 px-2.5 text-xs font-bold text-ink"
              title={UI_COPY.runner.reviewingTitle}
              data-qa="replay-pill"
            >
              {UI_COPY.runner.reviewing}
            </span>
          ) : null}
        </div>
        {devPreview ? (
          <div className="mx-auto w-full max-w-[780px] border-t border-line px-4 py-1 lg:max-w-[900px]">
            <DevModeBar>{summary ? null : <StepJumper steps={start.plan.steps} index={queue.index} onJump={jumpTo} />}</DevModeBar>
          </div>
        ) : null}
      </header>

      {/* `relative`: a step gliding out is lifted out of the flow (popLayout) and positioned against the stage. */}
      {/* `my-auto` (not `justify-center`): a short step sits centered, a tall one starts at the top under the header,
          so a step taller than a phone screen never pushes its eyebrow up under the progress bar. */}
      {/* In a Dev Mode preview the floating QA pill sits over the stage's bottom-right corner on a phone, so the
          stage keeps room under the step to scroll clear of it. */}
      <main
        className={cn(
          "relative mx-auto flex min-h-0 w-full max-w-[780px] flex-1 flex-col px-4 pt-5 lg:max-w-[900px] lg:px-5 lg:py-10",
          devPreview ? "pb-16" : "pb-6",
        )}
        data-lesson={lessonId}
      >
        <div className="relative my-auto w-full" data-qa="lesson-stage">
        <AnimatePresence mode="popLayout" initial={false} custom={nav.dir}>
          {summary ? (
            <StepFrame key="summary" dir={nav.dir}>
              <LessonSummary lessonId={lessonId} summary={summary} onReplay={onReplay} onJourney={armIgnition} />
            </StepFrame>
          ) : queue.current ? (
            <StepFrame key={queue.current.key} dir={nav.dir} data={{ "data-step": queue.current.step.kind, "data-step-index": queue.index }}>
              {queue.current.retry ? (
                <p className="mb-3 text-center text-sm font-semibold text-mut"><CopyText line={LESSON_UI.retry} /></p>
              ) : null}
              <CopyScopeProvider value={copyScope}>
                <LessonFooterSlotProvider slot={footerSlot} feedback={feedbackSlot} header={headerSlot}>
                  <SessionSignalsContext.Provider value={signals}>
                    <StepView step={queue.current.step} retry={queue.current.retry} onComplete={onStepComplete} />
                  </SessionSignalsContext.Provider>
                </LessonFooterSlotProvider>
              </CopyScopeProvider>
            </StepFrame>
          ) : null}
        </AnimatePresence>
        </div>
        <div ref={spacer} aria-hidden className="shrink-0" data-qa="feedback-room" />
      </main>

      {summary ? null : (
        <footer className="sticky bottom-0 z-20 bg-bg pb-[max(1rem,env(safe-area-inset-bottom))]" data-qa="lesson-dock">
          {/* The feedback sheet slides up out of the dock, over the stage, so the stage never moves. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-full">
            <div ref={setFeedbackSlot} className="pointer-events-auto mx-auto w-full max-w-[780px] px-4 lg:max-w-[900px] lg:px-5" data-qa="lesson-feedback" />
          </div>
          <div className="border-t border-line pt-3.5">
            <div className="mx-auto flex w-full max-w-[780px] items-center gap-2.5 px-4 lg:max-w-[900px] lg:px-5" data-qa="lesson-footer">
              <CeramicButton
                variant="neutral"
                size="lg"
                onClick={goBack}
                disabled={!canGoBack}
                aria-hidden={!canGoBack}
                tabIndex={canGoBack ? undefined : -1}
                aria-label={UI_COPY.runner.backAria}
                data-qa="lesson-back"
                className={cn("shrink-0 px-4", !canGoBack && "invisible")}
              >
                {UI_COPY.common.back}
              </CeramicButton>
              {/* The step's own Check / Continue lands here (FooterAction). */}
              <div ref={setFooterSlot} className="flex min-w-0 flex-1 justify-end gap-3 [&>*]:flex-1" data-qa="lesson-primary" />
              {freeNav ? (
                <CeramicButton
                  variant="neutral"
                  size="lg"
                  onClick={goNext}
                  disabled={!canGoNext}
                  aria-label={queue.onLastStep ? UI_COPY.runner.finishAria : UI_COPY.runner.nextAria}
                  data-qa="lesson-next"
                  className="shrink-0 px-4"
                >
                  {finishLabel}
                </CeramicButton>
              ) : null}
            </div>
          </div>
        </footer>
      )}

      {confirmExit ? <ExitDialog onStay={() => setConfirmExit(false)} onLeave={() => router.push("/learn")} /> : null}
    </div>
  );
}

/** The emerald `2×` pill in a lesson's top bar, only while the 2× Root Mastery Boost runs. */
function LessonBoostPill() {
  const remaining = useBoostRemaining();
  if (remaining === null) return null;
  const left = fillTemplate(MASTERY_UI.boostPill, { left: formatBoostLeft(remaining) });
  return (
    <span
      role="timer"
      aria-label={left}
      title={left}
      className="flex h-7 shrink-0 items-center gap-1 rounded-full bg-em-tint px-2.5 text-xs font-extrabold text-em tabular-nums"
      data-qa="lesson-boost"
    >
      <CustomGlyph name="bolt" size={13} />
      2×
    </span>
  );
}

/** Dev Mode step jumper: a compact native picker ("Step 5 / 12 · word build"), one tap on a phone. */
function StepJumper({ steps, index, onJump }: { steps: readonly LessonStep[]; index: number; onJump: (index: number) => void }) {
  return (
    <label className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-ink-muted">
      {UI_COPY.runner.step}
      <select
        value={index}
        onChange={(e) => onJump(Number(e.target.value))}
        aria-label={UI_COPY.runner.jumpToStep}
        data-qa="step-jumper"
        className="h-9 min-w-0 max-w-full rounded-lg border border-divider bg-surface-elevated px-2 text-sm font-bold text-ink"
      >
        {steps.map((step, i) => (
          <option key={step.id} value={i}>
            {i + 1} / {steps.length} · {step.kind.replace(/_/g, " ")}
          </option>
        ))}
      </select>
    </label>
  );
}

function ExitDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  useLessonKeys({ onEscape: onStay, onEnter: onStay }, { modal: true });
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-scrim p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="exit-title">
      <SurfacePlate tone="elevated" padding="lg" className="flex w-full max-w-sm flex-col gap-4">
        <div>
          <h2 id="exit-title" className="text-xl font-extrabold text-ink">
            {UI_COPY.runner.leaveTitle}
          </h2>
          <p className="mt-1 text-[15px] text-ink-muted">{UI_COPY.runner.leaveBody}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <CeramicButton variant="learn" fullWidth onClick={onStay} autoFocus>
            {UI_COPY.runner.keepGoing}
          </CeramicButton>
          <CeramicButton variant="neutral" fullWidth onClick={onLeave}>
            {UI_COPY.runner.leave}
          </CeramicButton>
        </div>
      </SurfacePlate>
    </div>
  );
}

/** “3 new words added to your library”. */
function LessonSummary({ lessonId, summary, onReplay, onJourney }: { lessonId: LessonId; summary: Summary; onReplay: () => void; onJourney: () => void }) {
  const router = useRouter();
  const unlockedWords = useBadraStore((s) => s.unlockedWords);
  const lesson = LESSONS_BY_ID[lessonId];
  const vaultsUnlocked = !VAULTS_PARKED && summary.milestoneBefore < 1 && summary.milestoneAfter >= 1;
  const wrapUp = lessonWrapUp(lessonId);
  const primaryHref = vaultsUnlocked ? "/battle" : summary.next ? `/learn/${summary.next}` : "/";
  const primaryLabel = vaultsUnlocked
    ? UI_COPY.runner.firstVault
    : summary.next
      ? fillTemplate(MASTERY_UI.continueTo, { lesson: lessonLabel(summary.next) })
      : MASTERY_UI.backHome;
  // Ink belongs to the Vault game: while it is parked, the wrap-up is about the words only.
  const showInk = !VAULTS_PARKED && !summary.isReplay && !summary.devPreview;

  // Every way back to the Journey from here arms its ignition (`onJourney`).
  const journeyClick = primaryHref === "/" ? onJourney : undefined;
  useLessonKeys({
    onEnter: () => {
      journeyClick?.();
      router.push(primaryHref);
    },
  });

  if (summary.error) {
    return (
      <div className="glass flex flex-col gap-4 rounded-2xl p-6">
        <h1 className="text-2xl font-extrabold text-ink">{UI_COPY.runner.notSaved}</h1>
        <p className="text-[15px] text-mut">{summary.error}</p>
        <CeramicButton href="/" variant="learn">
          {MASTERY_UI.backHome}
        </CeramicButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5" data-qa="lesson-summary" data-replay={summary.isReplay ? "1" : undefined} data-dev-preview={summary.devPreview ? "1" : undefined}>
      <div className="flex flex-col items-center gap-1.5 text-center">
        <CelebrationEmblem kind={lesson.kind === "passage" ? "capstone" : "lesson"} />
        <p className="text-sm font-semibold text-mut" data-qa="lesson-complete">
          {uiText(summary.devPreview ? UI_COPY.runner.previewed : summary.isReplay ? UI_COPY.runner.reviewed : UI_COPY.runner.complete, { lesson: lessonLabel(lessonId) })}
        </p>
        <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-ink">{lesson.title}</h1>
        {showInk ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-extrabold text-gold-lip" data-qa="lesson-ink">
            <CustomGlyph name="ink" size={20} />
            {uiText(UI_COPY.runner.inkEarned, { ink: summary.ink })}
          </p>
        ) : null}
      </div>

      {wrapUp ? (
        <div className="glass rounded-2xl px-5 py-4 text-center text-[17px] leading-relaxed font-semibold text-ink" data-qa="lesson-wrap-up">
          <CopyText line={wrapUp} />
        </div>
      ) : null}

      {summary.devPreview ? (
        <p className="text-center text-[15px] text-mut" data-qa="dev-preview-note">
          {UI_COPY.runner.devNothingSaved}
        </p>
      ) : summary.isReplay ? (
        <p className="text-center text-[15px] text-mut" data-qa="replay-note">
          {UI_COPY.runner.replayNothingSaved}
        </p>
      ) : null}

      {summary.mastery ? <RootMasteryPanel summary={summary.mastery} /> : null}

      <FamilyRecap lessonId={lessonId} newWords={summary.newWords} />
      {!VAULTS_PARKED && summary.newWords.length > 0 && summary.milestoneAfter >= 1 ? <p className="text-center text-sm text-mut">{UI_COPY.runner.vaultHand}</p> : null}

      {summary.masteryChecks.length > 0 ? (
        <div className="glass rounded-2xl px-4 py-3 text-center text-[15px] text-ink" aria-label={UI_COPY.runner.masteryCheck}>
          {uiText(summary.masteryChecks.some((id) => (unlockedWords[id]?.starTier ?? 1) >= 2) ? UI_COPY.runner.masteryCheckNow : UI_COPY.runner.masteryCheckLine, {
            words: summary.masteryChecks.map((id) => WORDS[id].english).join(", "),
          })}
        </div>
      ) : null}

      {vaultsUnlocked ? (
        <SurfacePlate padding="sm" className="flex items-center gap-2 px-4 text-[15px] font-semibold text-play" aria-live="polite" data-qa="vaults-unlocked">
          <CustomGlyph name="vault" size={20} />
          {uiText(UI_COPY.runner.vaultsUnlocked, { words: GUIDED_FIRST_CHARMS.map((id) => WORDS[id].english).join(` ${UI_COPY.read.and} `) })}
        </SurfacePlate>
      ) : null}

      <div className="flex flex-col gap-2">
        <CeramicButton href={primaryHref} onClick={journeyClick} variant={vaultsUnlocked ? "play" : "learn"} size="lg" fullWidth data-qa="summary-primary">
          {primaryLabel}
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
        <div className="flex flex-col gap-2 sm:flex-row">
          <CeramicButton variant="neutral" size="lg" fullWidth onClick={onReplay} data-qa="replay-lesson">
            {UI_COPY.runner.replay}
          </CeramicButton>
          {primaryHref !== "/" ? (
            <CeramicButton href="/" onClick={onJourney} variant="neutral" size="lg" fullWidth data-qa="summary-home">
              {MASTERY_UI.backHome}
            </CeramicButton>
          ) : (
            <CeramicButton href="/roots" variant="neutral" size="lg" fullWidth data-qa="summary-roots">
              {MASTERY_UI.allLessonsDone}
            </CeramicButton>
          )}
        </div>
      </div>
    </div>
  );
}
