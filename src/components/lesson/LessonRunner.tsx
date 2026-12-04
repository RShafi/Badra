"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CeramicButton, CustomGlyph, ProgressBar, SurfacePlate, WordTile } from "@/components/ceramic";
import { LESSON_UI } from "@/data/promptTemplates";
import { GUIDED_FIRST_CHARMS, LESSONS_BY_ID, lessonLabel } from "@/data/mvpCurriculum";
import { ROOTS, WORDS, isPatternRole } from "@/data/mvpLexicon";
import type { LessonId, WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { nextLessonId } from "@/engine/gameState";
import type { Milestone } from "@/engine/gameTypes";
import { lessonCompletionInk } from "@/engine/idleEconomy";
import { buildLessonPlan, lessonWrapUp } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { stopAudio } from "@/lib/audio";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { cn } from "@/lib/cn";
import { labelText, roleLabel } from "@/lib/uiLabels";
import { useBadraStore, useUiTier } from "@/store/useBadraStore";
import { CopyText } from "./CopyText";
import { StepView } from "./StepView";
import { useStepQueue } from "./useStepQueue";

interface Summary {
  ink: number;
  isReplay: boolean;
  milestoneBefore: Milestone;
  milestoneAfter: Milestone;
  newWords: WordId[];
  masteryChecks: WordId[];
  next: LessonId | null;
  error?: string;
}

/**
 * Full-screen lesson takeover (SPEC §5): runs whatever steps the lesson's manifest compiles to (SPEC §12)
 * and shows its wrap-up. It never branches on which lesson it is. Grading is implicit — a word's first
 * payoff-run pick (else its first blind-audio pick) is the FSRS signal; already-unlocked words run as a
 * Mastery Check.
 */
export function LessonRunner({ lessonId }: { lessonId: LessonId }) {
  const router = useRouter();
  const lesson = LESSONS_BY_ID[lessonId];
  const [start] = useState(() => {
    const s = useBadraStore.getState();
    return {
      isReplay: s.completedLessonIds.includes(lessonId),
      unlocked: new Set(Object.keys(s.unlockedWords) as WordId[]),
      milestone: s.milestone,
      plan: buildLessonPlan(lessonId, { starOf: (id) => s.unlockedWords[id]?.starTier }),
    };
  });
  const queue = useStepQueue(start.plan.steps);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const finished = useRef(false);

  useEffect(() => () => stopAudio(), []);

  // Deploy & Bloom: commit the lesson once every step (and gentle retry) is done.
  useEffect(() => {
    if (!queue.done || finished.current) return;
    finished.current = true;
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
    const store = useBadraStore.getState();
    const result = store.completeLesson(lessonId, attempts);
    const after = useBadraStore.getState();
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
        error: result.ok ? undefined : result.reason,
      }),
    );
  }, [queue.done, queue.firstOutcomes, lessonId, lesson.wordIds, start]);

  useLessonKeys({ onEscape: () => (summary ? router.push("/learn") : setConfirmExit(true)) });

  // Back to the previous step: stop any sound first, so nothing plays into it; it remounts fresh.
  const goBack = () => {
    if (!queue.canGoBack) return;
    stopAudio();
    queue.back();
  };
  const canGoBack = !summary && queue.canGoBack;

  const progress = summary ? queue.total : queue.index;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-divider bg-canvas px-4 lg:px-8">
        <button
          type="button"
          onClick={() => (summary ? router.push("/learn") : setConfirmExit(true))}
          className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-ink-muted hover:text-ink"
        >
          <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
          Exit
          <span aria-hidden className="hidden text-xs font-semibold lg:inline">
            Esc
          </span>
        </button>
        <button
          type="button"
          onClick={goBack}
          disabled={!canGoBack}
          aria-hidden={!canGoBack}
          tabIndex={canGoBack ? undefined : -1}
          aria-label="Back to the previous step"
          data-qa="lesson-back"
          className={cn(
            "flex min-h-11 items-center rounded-xl border border-divider px-3 text-[15px] font-bold text-ink-muted hover:text-ink",
            !canGoBack && "invisible",
          )}
        >
          Back
        </button>
        <ProgressBar value={progress} max={queue.total} label="Lesson progress" size="sm" className="flex-1" />
        <span className="hidden text-sm font-semibold text-ink-muted sm:inline">Lesson {lessonLabel(lessonId)}</span>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] lg:py-10" data-lesson={lessonId}>
        {summary ? (
          <LessonSummary lessonId={lessonId} summary={summary} />
        ) : queue.current ? (
          <div key={queue.current.key} data-step={queue.current.step.kind}>
            {queue.current.retry ? (
              <p className="mb-3 text-center text-sm font-semibold text-learn">{LESSON_UI.retry}</p>
            ) : null}
            <StepView step={queue.current.step} retry={queue.current.retry} onComplete={queue.complete} />
          </div>
        ) : null}
      </main>

      {confirmExit ? <ExitDialog onStay={() => setConfirmExit(false)} onLeave={() => router.push("/learn")} /> : null}
    </div>
  );
}

function ExitDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  useLessonKeys({ onEscape: onStay, onEnter: onStay }, { modal: true });
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[color-mix(in_srgb,var(--ink)_35%,transparent)] p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="exit-title">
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

function LessonSummary({ lessonId, summary }: { lessonId: LessonId; summary: Summary }) {
  const tier = useUiTier();
  const router = useRouter();
  const unlockedWords = useBadraStore((s) => s.unlockedWords);
  const lesson = LESSONS_BY_ID[lessonId];
  const vaultsUnlocked = !VAULTS_PARKED && summary.milestoneBefore < 1 && summary.milestoneAfter >= 1;
  const wrapUp = lessonWrapUp(lessonId);
  const primaryHref = vaultsUnlocked ? "/battle" : summary.next ? `/learn/${summary.next}` : "/learn";
  const primaryLabel = vaultsUnlocked ? "Crack your first Vault" : summary.next ? `Next: Lesson ${lessonLabel(summary.next)}` : "Back to Learn";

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
    <div className="flex flex-col gap-5" data-qa="lesson-summary">
      <div className="text-center">
        <p className="text-sm font-semibold text-ink-muted">Lesson {lessonLabel(lessonId)} complete</p>
        <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-ink">{lesson.title}</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-extrabold text-gold-lip" data-qa="lesson-ink">
          <CustomGlyph name="ink" size={20} />+{summary.ink} Ink{summary.isReplay ? " (replay)" : ""}
        </p>
      </div>

      {wrapUp ? (
        <SurfacePlate padding="md" className="text-center text-[17px] leading-relaxed font-semibold text-ink" data-qa="lesson-wrap-up">
          <CopyText line={wrapUp} />
        </SurfacePlate>
      ) : null}

      {summary.newWords.length > 0 ? (
        <section className="flex flex-col gap-2" aria-label="New words">
          <h2 className="text-center text-sm font-bold text-ink">Glazed to 1★ and planted in your Root Garden</h2>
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

      <div className="flex flex-col gap-2 sm:flex-row">
        <CeramicButton href={primaryHref} variant={vaultsUnlocked ? "play" : "learn"} size="lg" fullWidth>
          {primaryLabel}
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
        <CeramicButton href="/learn" variant="neutral" size="lg" fullWidth>
          Back to Learn
        </CeramicButton>
      </div>
      <Link href="/" className="self-center text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink">
        Home
      </Link>
    </div>
  );
}
