"use client";

import { useEffect, useRef, useState } from "react";
import { CeramicButton, CustomGlyph, ProgressBar } from "@/components/ceramic";
import { BoostPill } from "@/components/mastery/BoostPill";
import { CelebrationEmblem } from "@/components/mastery/Celebration";
import { cardCount } from "@/components/mastery/DailyWarmUpCard";
import { RootMasteryPanel } from "@/components/mastery/RootMasteryPanel";
import { fillTemplate } from "@/data/copy";
import { lessonLabel } from "@/data/mvpCurriculum";
import { MASTERY_UI } from "@/data/promptTemplates";
import type { LessonId, WordId } from "@/data/types";
import { nextLessonId, unlockedWordIds } from "@/engine/gameState";
import { buildWarmUpSteps } from "@/engine/lessonPlan";
import { isBoostActive, summarizeSession, type SessionMasterySummary } from "@/engine/rootMastery";
import { buildWarmUpQueue, dueWordIds, warmUpFormats } from "@/engine/warmUp";
import { stopAudio } from "@/lib/audio";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";
import { FullScreenOverlay } from "./FullScreenOverlay";
import { StepView } from "./StepView";
import { useStepQueue } from "./useStepQueue";
import type { ExerciseOutcome } from "./exercises/useChoiceExercise";

interface Result {
  summary: SessionMasterySummary;
  /** This batch started today's 60-minute boost. */
  boostEarned: boolean;
  /** Cards still due after this batch. */
  remaining: number;
  next: LessonId | null;
  error?: string;
}

/**
 * Daily Warm-Up (SPEC §13): up to 8 due cards, most overdue first, in three rotating formats (Ear Check,
 * Meaning Recall, Quick Root Spot), built only from unlocked words. Grading is invisible: right on the first
 * try → Good, right after the Root lens or a hint → Hard, missed → Again (with a one-line hint and one retry
 * at the end, so the batch finishes on a win). Each card saves as soon as it is answered; only a finished batch
 * earns the day's 60-minute 2× Root Mastery Boost. With Dev Mode on it runs as a preview and saves nothing.
 * "Review more" starts a fresh batch in place.
 */
export function DailyWarmUpModal({ onClose }: { onClose: () => void }) {
  const [batch, setBatch] = useState(0);
  useEffect(() => () => stopAudio(), []);
  return <WarmUpBatch key={batch} onClose={onClose} onMore={() => setBatch((b) => b + 1)} />;
}

function WarmUpBatch({ onClose, onMore }: { onClose: () => void; onMore: () => void }) {
  const preview = useDevModeOn();
  const [session] = useState(() => {
    const s = useBadraStore.getState();
    const now = s.now();
    const known = unlockedWordIds(s);
    const entries = known.map((wordId) => ({ wordId, card: s.unlockedWords[wordId]!.fsrsCard }));
    const queue = buildWarmUpQueue(entries, now);
    return {
      queue,
      steps: buildWarmUpSteps(queue, warmUpFormats(queue), known, `${queue.join(",")}:${now}`),
      masteryBefore: s.mastery,
      startedAt: now,
      boostAtStart: isBoostActive(s.mastery, now),
    };
  });
  const run = useStepQueue(session.steps);
  const [result, setResult] = useState<Result | null>(null);
  // Tallied quietly while answering; shown only in the wrap-up.
  const firstTryWins = useRef<WordId[]>([]);
  const assisted = useRef(false);
  const lensCount = useRef(0);
  const finished = useRef(false);

  const complete = (outcome: ExerciseOutcome | null) => {
    const item = run.current;
    if (outcome && item && "wordId" in item.step) {
      const wordId = item.step.wordId;
      const helped = outcome.hintTaps > 0 || (outcome.rootLens ?? 0) > 0;
      lensCount.current += outcome.rootLens ?? 0;
      if (!outcome.correct || helped) assisted.current = true;
      if (!item.retry && outcome.correct && !helped) firstTryWins.current.push(wordId);
      // Saved right away: closing mid-batch keeps every finished card.
      if (!preview) useBadraStore.getState().recordWarmUpCard(wordId, { correct: outcome.correct, assisted: helped, retry: item.retry, boost: session.boostAtStart });
    }
    run.complete(outcome);
  };

  useEffect(() => {
    if (!run.done || finished.current || session.steps.length === 0) return;
    finished.current = true;
    const store = useBadraStore.getState();
    const now = store.now();
    const boostAtFinish = isBoostActive(store.mastery, now);
    const before = store.mastery;
    const outcome = preview
      ? ({ ok: true } as const)
      : store.completeWarmUp({ firstTryWordIds: firstTryWins.current, cleanRun: !assisted.current, boost: session.boostAtStart });
    const after = useBadraStore.getState();
    const summary = summarizeSession(
      session.masteryBefore,
      after.mastery,
      { kind: "warmup", boostApplied: session.boostAtStart || boostAtFinish, cleanRunNoHints: !assisted.current, rootLensCount: lensCount.current },
      session.startedAt,
      now,
    );
    const entries = unlockedWordIds(after).map((wordId) => ({ wordId, card: after.unlockedWords[wordId]!.fsrsCard }));
    queueMicrotask(() =>
      setResult({
        summary,
        boostEarned: after.mastery.lastBoostEarnedDate !== before.lastBoostEarnedDate,
        remaining: dueWordIds(entries, now).length,
        next: nextLessonId(after),
        error: outcome.ok ? undefined : outcome.reason,
      }),
    );
  }, [run.done, session, preview]);

  return (
    <FullScreenOverlay
      entrance="sheet"
      keys={{ onEnter: result || session.steps.length === 0 ? onClose : undefined }}
      label={MASTERY_UI.warmUp}
      onClose={onClose}
      header={
        <>
          <ProgressBar value={result ? run.total : run.index} max={Math.max(run.total, 1)} label="Warm-up progress" size="xs" className="flex-1" />
          <span className="hidden text-sm font-semibold text-mut sm:inline">{MASTERY_UI.warmUp}</span>
        </>
      }
    >
      {session.steps.length === 0 ? (
        <div className="glass flex flex-col gap-4 rounded-2xl p-6" data-qa="warmup-empty">
          <h1 className="text-2xl font-extrabold text-ink">{MASTERY_UI.nothingDueTitle}</h1>
          <p className="text-[15px] text-mut">{MASTERY_UI.nothingDueBody}</p>
          <CeramicButton variant="learn" onClick={onClose}>
            {MASTERY_UI.backHome}
          </CeramicButton>
        </div>
      ) : result ? (
        <WarmUpSummary result={result} preview={preview} onClose={onClose} onMore={onMore} />
      ) : run.current ? (
        <div key={run.current.key} data-step={run.current.step.kind} data-qa="warmup-card-step">
          {run.current.retry ? <p className="mb-3 text-center text-sm font-semibold text-mut">{MASTERY_UI.retry}</p> : null}
          <StepView step={run.current.step} retry={run.current.retry} onComplete={complete} />
        </div>
      ) : null}
    </FullScreenOverlay>
  );
}

/**
 * The momentum handoff: the emerald `2×` emblem and the live boost clock (when running), the roots this batch
 * sharpened, then straight into the learner's next lesson. "Back to Journey" and, while cards are still due,
 * "Review more" stay quiet.
 */
function WarmUpSummary({ result, preview, onClose, onMore }: { result: Result; preview: boolean; onClose: () => void; onMore: () => void }) {
  if (result.error) {
    return (
      <div className="glass flex flex-col gap-4 rounded-2xl p-6">
        <h1 className="text-2xl font-extrabold text-ink">This warm-up couldn&apos;t be saved</h1>
        <p className="text-[15px] text-mut">{result.error}</p>
        <CeramicButton variant="learn" onClick={onClose}>
          {MASTERY_UI.backHome}
        </CeramicButton>
      </div>
    );
  }
  const nextHref = result.next ? `/learn/${result.next}` : "/roots";
  const nextLabel = result.next ? fillTemplate(MASTERY_UI.jumpInto, { lesson: lessonLabel(result.next) }) : MASTERY_UI.allLessonsDone;
  return (
    <div className="flex flex-col gap-5" data-qa="warmup-summary">
      <div className="flex flex-col items-center gap-2 text-center">
        <CelebrationEmblem kind="warmup" />
        <p className="text-sm font-semibold text-mut">{MASTERY_UI.completeEyebrow}</p>
        <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{MASTERY_UI.completeTitle}</h1>
        <BoostPill clock className="h-8 px-3 text-sm" />
        {preview ? (
          <p className="text-[15px] text-mut" data-qa="dev-preview-note">
            Dev preview: nothing was saved. Your progress and review schedule stay as they were.
          </p>
        ) : (
          <p className="max-w-prose text-[15px] text-mut" data-qa="boost-note">
            {result.boostEarned ? MASTERY_UI.boostEarned : MASTERY_UI.boostAlreadyEarned}
          </p>
        )}
      </div>
      <RootMasteryPanel summary={result.summary} />
      <div className="flex flex-col items-center gap-1">
        <CeramicButton href={nextHref} variant="learn" size="lg" fullWidth data-qa="warmup-jump">
          {nextLabel}
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
        <div className="flex flex-wrap items-center justify-center gap-x-5">
          <button type="button" onClick={onClose} data-qa="warmup-home" className="min-h-11 text-sm font-semibold text-mut underline underline-offset-4 hover:text-ink">
            {MASTERY_UI.backHome}
          </button>
          {result.remaining > 0 ? (
            <button type="button" onClick={onMore} data-qa="warmup-more" className="min-h-11 text-sm font-semibold text-mut underline underline-offset-4 hover:text-ink">
              {fillTemplate(MASTERY_UI.reviewMore, cardCount(result.remaining))}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
