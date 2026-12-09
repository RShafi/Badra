"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CeramicButton, CustomGlyph, ProgressBar, SurfacePlate, WordTile } from "@/components/ceramic";
import { LESSON_UI, MASTERY_UI } from "@/data/promptTemplates";
import { GUIDED_FIRST_CHARMS, LESSONS, LESSONS_BY_ID, lessonLabel } from "@/data/mvpCurriculum";
import { ROOTS, WORDS, isPatternRole } from "@/data/mvpLexicon";
import type { LessonId, WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { nextLessonId } from "@/engine/gameState";
import type { Milestone } from "@/engine/gameTypes";
import { lessonCompletionInk } from "@/engine/idleEconomy";
import { buildLessonPlan, lessonWrapUp, stepDrillWords, wordsDeducedAfter, wordsTaughtBefore, type LessonStep } from "@/engine/lessonPlan";
import { DevModeBar } from "@/components/dev/DevModeBar";
import { CopyScopeProvider } from "@/components/ui/CopyScope";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { RootMasteryPanel } from "@/components/mastery/RootMasteryPanel";
import { formatBoostLeft, isBoostActive, summarizeSession, type SessionMasterySummary } from "@/engine/rootMastery";
import { useBoostRemaining } from "@/components/mastery/BoostPill";
import { fillTemplate } from "@/data/copy";
import { SessionSignalsContext, type SessionSignals } from "./SessionSignals";
import { stopAudio } from "@/lib/audio";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { cn } from "@/lib/cn";
import { labelText, roleLabel } from "@/lib/uiLabels";
import { useBadraStore, useUiTier } from "@/store/useBadraStore";
import { CopyText } from "./CopyText";
import { LessonFooterSlotProvider } from "./LessonFooter";
import { StepView } from "./StepView";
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
  return <LessonSession key={session} lessonId={lessonId} devPreview={devPreview} onReplay={replay} />;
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
  // a spacer adds room under the step and the page scrolls just enough to show it; the Arabic never jumps.
  useEffect(() => {
    if (!feedbackSlot) return;
    const observer = new ResizeObserver(() => {
      const room = spacer.current;
      if (!room) return;
      const height = feedbackSlot.offsetHeight;
      if (height === 0) {
        room.style.height = "0px";
        return;
      }
      const stepEl = document.querySelector("[data-step-index]");
      if (!stepEl) return;
      const overlap = () => stepEl.getBoundingClientRect().bottom - feedbackSlot.getBoundingClientRect().top + 16;
      if (overlap() <= 0) return;
      room.style.height = `${height}px`;
      requestAnimationFrame(() => {
        const left = overlap();
        if (left > 0) window.scrollBy({ top: left, behavior: "smooth" });
      });
    });
    observer.observe(feedbackSlot);
    return () => observer.disconnect();
  }, [feedbackSlot]);

  // Popovers that list words see what was taught before this step, never the step's own drill words.
  const currentStep = queue.current?.step ?? null;
  const copyScope = useMemo(() => {
    if (!currentStep) return {};
    const index = start.plan.steps.findIndex((s) => s.id === currentStep.id);
    // Words a later step asks the learner to deduce stay out of the lists until then (spoiler rule).
    // A compared word's caption (`compareGloss`) is also the meaning its word popovers show on this step.
    const glosses = currentStep.kind === "decode" ? currentStep.compareGloss : undefined;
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

  useLessonKeys({ onEscape: () => (summary ? router.push("/learn") : setConfirmExit(true)) });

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

  const progress = summary ? queue.total : queue.index;
  const finishLabel = queue.onLastStep ? "Finish" : "Next";

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas" data-replay={replay ? "1" : undefined} data-dev-preview={devPreview ? "1" : undefined}>
      {/* Header, stage and dock share one centered 780px column, so on desktop they line up. */}
      <header className="sticky top-0 z-20 border-b border-divider bg-canvas">
        <div className="mx-auto flex h-14 w-full max-w-[780px] items-center gap-3 px-4" data-qa="lesson-header">
          <button
            type="button"
            onClick={() => (summary ? router.push("/learn") : setConfirmExit(true))}
            aria-label="Exit lesson"
            title="Exit lesson (Esc)"
            data-qa="lesson-exit"
            className="-ml-2 flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <CustomGlyph name="close" size={22} />
          </button>
          <ProgressBar value={progress} max={queue.total} label={`Lesson ${lessonLabel(lessonId)} progress`} size="xs" className="min-w-8 flex-1" />
          <LessonBoostPill />
          {/* A step's top-bar tool (the Root lens) lands here (HeaderAction). */}
          <div ref={setHeaderSlot} className="flex shrink-0 items-center empty:hidden" data-qa="lesson-tools" />
          {replay ? (
            <span
              className="flex h-7 shrink-0 items-center rounded-full border border-divider bg-surface px-2.5 text-xs font-bold text-learn"
              title="You've finished this lesson, so you can move freely. Nothing here changes your progress."
              data-qa="replay-pill"
            >
              Reviewing
            </span>
          ) : null}
        </div>
        {devPreview ? (
          <div className="mx-auto w-full max-w-[780px] border-t border-divider px-4 py-1">
            <DevModeBar>{summary ? null : <StepJumper steps={start.plan.steps} index={queue.index} onJump={jumpTo} />}</DevModeBar>
          </div>
        ) : null}
      </header>

      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col justify-center px-4 py-6 lg:py-10" data-lesson={lessonId}>
        {summary ? (
          <LessonSummary lessonId={lessonId} summary={summary} onReplay={onReplay} />
        ) : queue.current ? (
          <div key={queue.current.key} data-step={queue.current.step.kind} data-step-index={queue.index}>
            {queue.current.retry ? (
              <p className="mb-3 text-center text-sm font-semibold text-learn"><CopyText line={LESSON_UI.retry} /></p>
            ) : null}
            <CopyScopeProvider value={copyScope}>
              <LessonFooterSlotProvider slot={footerSlot} feedback={feedbackSlot} header={headerSlot}>
                <SessionSignalsContext.Provider value={signals}>
                  <StepView step={queue.current.step} retry={queue.current.retry} onComplete={queue.complete} />
                </SessionSignalsContext.Provider>
              </LessonFooterSlotProvider>
            </CopyScopeProvider>
          </div>
        ) : null}
        <div ref={spacer} aria-hidden className="shrink-0" data-qa="feedback-room" />
      </main>

      {summary ? null : (
        <footer className="sticky bottom-0 z-20 bg-canvas pb-[max(0.75rem,env(safe-area-inset-bottom))]" data-qa="lesson-dock">
          {/* The feedback sheet slides up out of the dock, over the stage, so the stage never moves. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-full">
            <div ref={setFeedbackSlot} className="pointer-events-auto mx-auto w-full max-w-[780px] px-4" data-qa="lesson-feedback" />
          </div>
          <div className="border-t border-divider pt-3">
            <div className="mx-auto flex w-full max-w-[780px] items-center gap-3 px-4" data-qa="lesson-footer">
              <CeramicButton
                variant="neutral"
                size="lg"
                onClick={goBack}
                disabled={!canGoBack}
                aria-hidden={!canGoBack}
                tabIndex={canGoBack ? undefined : -1}
                aria-label="Back to the previous step"
                data-qa="lesson-back"
                className={cn("shrink-0 px-4", !canGoBack && "invisible")}
              >
                Back
              </CeramicButton>
              {/* The step's own Check / Continue lands here (FooterAction). */}
              <div ref={setFooterSlot} className="flex min-w-0 flex-1 justify-end gap-3 [&>*]:flex-1" data-qa="lesson-primary" />
              {freeNav ? (
                <CeramicButton
                  variant="neutral"
                  size="lg"
                  onClick={goNext}
                  disabled={!canGoNext}
                  aria-label={queue.onLastStep ? "Finish the review" : "Skip to the next step"}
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
      className="flex h-7 shrink-0 items-center gap-1 rounded-full bg-pattern-tint px-2.5 text-xs font-extrabold text-learn tabular-nums"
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
      Step
      <select
        value={index}
        onChange={(e) => onJump(Number(e.target.value))}
        aria-label="Jump to step"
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
            Leave this lesson?
          </h2>
          <p className="mt-1 text-[15px] text-ink-muted">You can start it again any time — it&apos;s always free.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <CeramicButton variant="learn" fullWidth onClick={onStay} autoFocus>
            Keep going
          </CeramicButton>
          <CeramicButton variant="neutral" fullWidth onClick={onLeave}>
            Leave lesson
          </CeramicButton>
        </div>
      </SurfacePlate>
    </div>
  );
}

/** “3 new words added to your library”. */
const newWordsLine = (n: number) => `${n} new word${n === 1 ? "" : "s"} added to your library`;

function LessonSummary({ lessonId, summary, onReplay }: { lessonId: LessonId; summary: Summary; onReplay: () => void }) {
  const tier = useUiTier();
  const router = useRouter();
  const unlockedWords = useBadraStore((s) => s.unlockedWords);
  const lesson = LESSONS_BY_ID[lessonId];
  const vaultsUnlocked = !VAULTS_PARKED && summary.milestoneBefore < 1 && summary.milestoneAfter >= 1;
  const wrapUp = lessonWrapUp(lessonId);
  const primaryHref = vaultsUnlocked ? "/battle" : summary.next ? `/learn/${summary.next}` : "/learn";
  const primaryLabel = vaultsUnlocked ? "Crack your first Vault" : summary.next ? `Next: Lesson ${lessonLabel(summary.next)}` : "Back to Learn";
  // Ink belongs to the Vault game: while it is parked, the wrap-up is about the words only.
  const showInk = !VAULTS_PARKED && !summary.isReplay && !summary.devPreview;

  useLessonKeys({ onEnter: () => router.push(primaryHref) });

  if (summary.error) {
    return (
      <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold text-ink">This lesson couldn&apos;t be saved</h1>
        <p className="text-[15px] text-ink-muted">{summary.error}</p>
        <CeramicButton href="/learn" variant="learn">
          Back to Learn
        </CeramicButton>
      </SurfacePlate>
    );
  }

  return (
    <div className="flex flex-col gap-5" data-qa="lesson-summary" data-replay={summary.isReplay ? "1" : undefined} data-dev-preview={summary.devPreview ? "1" : undefined}>
      <div className="text-center">
        <p className="text-sm font-semibold text-ink-muted" data-qa="lesson-complete">
          {summary.devPreview
            ? `Lesson ${lessonLabel(lessonId)} previewed`
            : summary.isReplay
              ? `Lesson ${lessonLabel(lessonId)} reviewed`
              : `Lesson ${lessonLabel(lessonId)} complete`}
        </p>
        <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-ink">{lesson.title}</h1>
        {showInk ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-extrabold text-gold-lip" data-qa="lesson-ink">
            <CustomGlyph name="ink" size={20} />+{summary.ink} Ink
          </p>
        ) : null}
      </div>

      {wrapUp ? (
        <SurfacePlate padding="md" className="text-center text-[17px] leading-relaxed font-semibold text-ink" data-qa="lesson-wrap-up">
          <CopyText line={wrapUp} />
        </SurfacePlate>
      ) : null}

      {summary.devPreview ? (
        <p className="text-center text-[15px] text-ink-muted" data-qa="dev-preview-note">
          Dev preview: nothing was saved. Your progress and review schedule stay as they were.
        </p>
      ) : summary.isReplay ? (
        <p className="text-center text-[15px] text-ink-muted" data-qa="replay-note">
          Replays are for practice: your progress and review schedule stay as they were.
        </p>
      ) : null}

      {summary.mastery ? <RootMasteryPanel summary={summary.mastery} /> : null}

      {summary.newWords.length > 0 ? (
        <section className="flex flex-col gap-2" aria-label="New words">
          <h2 className="text-center text-sm font-bold text-ink" data-qa="new-words">
            {newWordsLine(summary.newWords.length)}
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {summary.newWords.map((id) => {
              const w = WORDS[id];
              return (
                <WordTile
                  key={id}
                  stars={1}
                  voweled={w.voweled}
                  english={w.english}
                  rootLetters={w.rootId ? ROOTS[w.rootId].letters : undefined}
                  roleLabel={isPatternRole(w.role) ? labelText(roleLabel(w.role, tier)) : undefined}
                  tabIndex={-1}
                />
              );
            })}
          </div>
          {!VAULTS_PARKED && summary.milestoneAfter >= 1 ? <p className="text-center text-sm text-ink-muted">New words also joined your Vault hand.</p> : null}
        </section>
      ) : null}

      {summary.masteryChecks.length > 0 ? (
        <SurfacePlate padding="sm" className="px-4 text-center text-[15px] text-ink" aria-label="Mastery check">
          <span className="font-bold">Mastery Check:</span> {summary.masteryChecks.map((id) => WORDS[id].english).join(", ")} — logged
          as a review toward 2★
          {summary.masteryChecks.some((id) => (unlockedWords[id]?.starTier ?? 1) >= 2) ? " (now 2★)" : ""}.
        </SurfacePlate>
      ) : null}

      {vaultsUnlocked ? (
        <SurfacePlate padding="sm" className="flex items-center gap-2 px-4 text-[15px] font-semibold text-play" aria-live="polite" data-qa="vaults-unlocked">
          <CustomGlyph name="vault" size={20} />
          Vaults unlocked — your words are your hand, and {GUIDED_FIRST_CHARMS.map((id) => WORDS[id].english).join(" and ")} is slotted as your first charm.
        </SurfacePlate>
      ) : null}

      <div className="flex flex-col gap-2">
        <CeramicButton href={primaryHref} variant={vaultsUnlocked ? "play" : "learn"} size="lg" fullWidth>
          {primaryLabel}
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
        <div className="flex flex-col gap-2 sm:flex-row">
          <CeramicButton variant="neutral" size="lg" fullWidth onClick={onReplay} data-qa="replay-lesson">
            Replay lesson
          </CeramicButton>
          {primaryHref !== "/learn" ? (
            <CeramicButton href="/learn" variant="neutral" size="lg" fullWidth>
              Back to Learn
            </CeramicButton>
          ) : null}
        </div>
      </div>
      <Link href="/" className="self-center text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink">
        Home
      </Link>
    </div>
  );
}
