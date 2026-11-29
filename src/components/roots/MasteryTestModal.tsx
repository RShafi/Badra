"use client";

import { useEffect, useRef, useState } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { FullScreenOverlay } from "@/components/lesson/FullScreenOverlay";
import { StepView } from "@/components/lesson/StepView";
import { useStepQueue } from "@/components/lesson/useStepQueue";
import { WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { unlockedWordIds } from "@/engine/gameState";
import { buildMasteryTestSteps } from "@/engine/lessonPlan";
import { stopAudio } from "@/lib/audio";
import { useBadraStore } from "@/store/useBadraStore";

/**
 * Optional Mastery Test (`/roots`, SPEC §5): "Test for 2★" (partial vowels) or "Test for 3★"
 * (unvoweled, in context). Two quick checks; passing both on the first try, cleanly (no hints, at most
 * one replay), promotes the word one star now. Failing costs nothing — FSRS promotion still runs and
 * the test can be retaken any time.
 */
export function MasteryTestModal({ wordId, star, onClose }: { wordId: WordId; star: 2 | 3; onClose: () => void }) {
  const word = WORDS[wordId];
  const [steps] = useState(() => buildMasteryTestSteps(wordId, star, unlockedWordIds(useBadraStore.getState()), `test:${wordId}:${star}:${Date.now()}`));
  const run = useStepQueue(steps);
  const [result, setResult] = useState<{ ok: boolean; reason?: string } | null>(null);
  const done = useRef(false);

  useEffect(() => () => stopAudio(), []);

  useEffect(() => {
    if (!run.done || done.current) return;
    done.current = true;
    // Graded on each item's first attempt only (the gentle retry never counts).
    const attempts = steps.map((s) => run.firstOutcomes.get(s.id)).filter((a): a is Required<AttemptSignal> => a !== undefined);
    const r = useBadraStore.getState().passMasteryTest(wordId, attempts.length === steps.length ? attempts : []);
    queueMicrotask(() => setResult(r.ok ? { ok: true } : { ok: false, reason: r.reason }));
  }, [run.done, run.firstOutcomes, steps, wordId]);

  return (
    <FullScreenOverlay
      keys={{ onEnter: result ? onClose : undefined }}
      label={`Test ${word.english} for ${star} stars`}
      onClose={onClose}
      header={<span className="text-sm font-semibold text-learn">Mastery Test · {star}★</span>}
    >
      {result ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col items-center gap-4 text-center" data-qa="mastery-result" data-passed={result.ok ? "1" : "0"}>
          {result.ok ? (
            <>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-learn">
                <CustomGlyph name="star" size={16} /> Passed — now {star}★
              </p>
              {star === 2 ? (
                <WordTile stars={2} partial={word.partial} size="lg" tabIndex={-1} />
              ) : (
                <WordTile stars={3} unvoweled={word.unvoweled} contextPhrase={word.phraseUnvoweled} size="lg" tabIndex={-1} />
              )}
              <p className="text-[15px] text-ink-muted">Your Vault tile now reads at {star}★ and forges with more power.</p>
            </>
          ) : (
            <>
              <h1 className="text-xl font-extrabold text-ink">Not this time</h1>
              <p className="text-[15px] text-ink-muted">
                Both checks need a clean first answer (no hints, at most one replay). It&apos;s free to try again — and the word still levels up on its own through reviews.
              </p>
            </>
          )}
          <CeramicButton variant="learn" size="lg" onClick={onClose}>
            Back to the Root Garden
          </CeramicButton>
        </SurfacePlate>
      ) : run.current ? (
        <div key={run.current.key} data-step={run.current.step.kind}>
          <StepView step={run.current.step} retry={run.current.retry} onComplete={run.complete} />
        </div>
      ) : null}
    </FullScreenOverlay>
  );
}
