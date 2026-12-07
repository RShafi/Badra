"use client";

import { useEffect, useRef, useState } from "react";
import { CeramicButton, CustomGlyph, ProgressBar, SurfacePlate, WordTile } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import type { ReviewAttempt } from "@/engine/gameState";
import { quickReviewQueue } from "@/engine/heroState";
import { BOOST_DURATION_MS, HOUR_MS, QUICK_REVIEW_INK } from "@/engine/idleEconomy";
import { buildReviewSteps } from "@/engine/lessonPlan";
import { stopAudio } from "@/lib/audio";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { getLabel } from "@/lib/uiLabels";
import { useBadraStore, useUiTier } from "@/store/useBadraStore";
import { FullScreenOverlay } from "./FullScreenOverlay";
import { StepView } from "./StepView";
import { useStepQueue } from "./useStepQueue";

interface Result {
  promotions: Array<{ wordId: WordId; from: number; to: number }>;
  error?: string;
}

/**
 * Quick Review Sprint (SPEC §5): due cards only (slotted Workbench Charms first, then lowest
 * retrievability), capped at 8. Missed cards re-queue gently at the end; the first attempt grades.
 * Completion: +30 Ink and a 12h 2× Idle Ink Boost, with any 1★→2★→3★ promotions shown.
 */
export function QuickReviewModal({ onClose }: { onClose: () => void }) {
  const tier = useUiTier();
  const [session] = useState(() => {
    const s = useBadraStore.getState();
    const queue = quickReviewQueue(s, s.now());
    const starOf = (id: WordId) => s.unlockedWords[id]?.starTier ?? 1;
    return {
      queue,
      stars: Object.fromEntries(queue.map((id) => [id, starOf(id)])) as Record<WordId, number>,
      steps: buildReviewSteps(queue, starOf, queue.join(",")),
    };
  });
  const run = useStepQueue(session.steps);
  const [result, setResult] = useState<Result | null>(null);
  const finished = useRef(false);

  useEffect(() => () => stopAudio(), []);

  useEffect(() => {
    if (!run.done || finished.current || session.steps.length === 0) return;
    finished.current = true;
    const attempts: ReviewAttempt[] = [];
    for (const step of session.steps) {
      const outcome = run.firstOutcomes.get(step.id);
      if (!outcome || !("wordId" in step)) continue;
      attempts.push({ wordId: step.wordId, attempt: outcome, twoStarPhraseFill: step.kind === "phrase_fill" && step.star === 2 });
    }
    const store = useBadraStore.getState();
    const outcome = store.completeQuickReview(attempts);
    const after = useBadraStore.getState().unlockedWords;
    const promotions = session.queue
      .map((wordId) => ({ wordId, from: session.stars[wordId], to: after[wordId]?.starTier ?? session.stars[wordId] }))
      .filter((p) => p.to > p.from);
    queueMicrotask(() => setResult({ promotions, error: outcome.ok ? undefined : outcome.reason }));
  }, [run.done, run.firstOutcomes, session]);


  return (
    <FullScreenOverlay keys={{ onEnter: result || session.steps.length === 0 ? onClose : undefined }}
      label="Quick Review"
      onClose={onClose}
      header={
        <>
          <ProgressBar value={result ? run.total : run.index} max={Math.max(run.total, 1)} label="Review progress" size="sm" className="flex-1" />
          <span className="hidden text-sm font-semibold text-ink-muted sm:inline">
            <UiLabelText label={getLabel("review", tier)} />
          </span>
        </>
      }
    >
      {session.steps.length === 0 ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4">
          <h1 className="text-2xl font-extrabold text-ink">Nothing is due right now</h1>
          <p className="text-[15px] text-ink-muted">Your words are all up to date. Check back later.</p>
          <CeramicButton variant="learn" onClick={onClose}>
            Back home
          </CeramicButton>
        </SurfacePlate>
      ) : result ? (
        <ReviewSummary result={result} onClose={onClose} />
      ) : run.current ? (
        <div key={run.current.key} data-step={run.current.step.kind}>
          {run.current.retry ? <p className="mb-3 text-center text-sm font-semibold text-learn">Here&apos;s a second try at a card you missed.</p> : null}
          <StepView step={run.current.step} retry={run.current.retry} onComplete={run.complete} />
        </div>
      ) : null}
    </FullScreenOverlay>
  );
}

function ReviewSummary({ result, onClose }: { result: Result; onClose: () => void }) {
  if (result.error) {
    return (
      <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold text-ink">This review couldn&apos;t be saved</h1>
        <p className="text-[15px] text-ink-muted">{result.error}</p>
        <CeramicButton variant="learn" onClick={onClose}>
          Back home
        </CeramicButton>
      </SurfacePlate>
    );
  }
  return (
    <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-5" data-qa="review-summary">
      <div>
        <p className="text-sm font-semibold text-learn">Review complete</p>
        <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">Your words are up to date</h1>
      </div>
      {/* Ink and its boost belong to the Vault game, so they are parked with it. */}
      {!VAULTS_PARKED ? (
        <ul className="flex flex-col gap-2 text-[15px] text-ink">
          <li className="flex items-center gap-2">
            <CustomGlyph name="ink" size={18} className="text-gold-lip" />+{QUICK_REVIEW_INK} Ink
          </li>
          <li className="flex items-center gap-2" data-qa="boost-active">
            <CustomGlyph name="bolt" size={18} className="text-learn" />
            2× Idle Ink Boost active for {BOOST_DURATION_MS / HOUR_MS} hours
          </li>
        </ul>
      ) : null}
      {result.promotions.length > 0 ? (
        <section className="flex flex-col gap-2" aria-label="Promotions">
          <h2 className="text-sm font-bold text-ink">Promoted</h2>
          <div className="flex flex-wrap gap-3">
            {result.promotions.map(({ wordId, to }) => {
              const w = WORDS[wordId];
              return to === 2 ? (
                <WordTile key={wordId} stars={2} partial={w.partial} tabIndex={-1} />
              ) : (
                <WordTile key={wordId} stars={3} unvoweled={w.unvoweled} contextPhrase={w.phraseUnvoweled} tabIndex={-1} />
              );
            })}
          </div>
        </section>
      ) : null}
      <CeramicButton variant="learn" size="lg" onClick={onClose}>
        Back home
      </CeramicButton>
    </SurfacePlate>
  );
}
