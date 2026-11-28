"use client";

import { useEffect, useRef, useState } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { FullScreenOverlay } from "@/components/lesson/FullScreenOverlay";
import { StepView } from "@/components/lesson/StepView";
import { useStepQueue } from "@/components/lesson/useStepQueue";
import { lessonLabel } from "@/data/mvpCurriculum";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { buildCraftSteps } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { stopAudio } from "@/lib/audio";
import { useBadraStore } from "@/store/useBadraStore";

/**
 * Early Ink Craft (SPEC §6, §10A): any Micro-Teach card the word still needs, a brisk root-slot Forge
 * (Cursive Morph) + Phrase Fill, then the Ink is spent and the
 * word unlocks at 1★. Learning is never skipped; the word stays free on the Learn path.
 */
export function EarlyCraftModal({ wordId, onClose }: { wordId: WordId; onClose: () => void }) {
  const word = WORDS[wordId];
  const [steps] = useState(() => buildCraftSteps(wordId, useBadraStore.getState().completedLessonIds));
  const run = useStepQueue(steps);
  const [result, setResult] = useState<{ ok: boolean; reason?: string } | null>(null);
  const done = useRef(false);

  useEffect(() => () => stopAudio(), []);

  useEffect(() => {
    if (!run.done || done.current) return;
    done.current = true;
    const r = useBadraStore.getState().earlyCraft(wordId);
    queueMicrotask(() => setResult(r.ok ? { ok: true } : { ok: false, reason: r.reason }));
  }, [run.done, wordId]);

  useLessonKeys({ onEnter: result ? onClose : undefined });

  return (
    <FullScreenOverlay label={`Craft ${word.english}`} onClose={onClose} header={<span className="text-sm font-semibold text-ink-muted">Early Craft · {word.craftInkCost} Ink</span>}>
      {result ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col items-center gap-4 text-center" data-qa="craft-result">
          {result.ok ? (
            <>
              <p className="text-sm font-semibold text-learn">Crafted</p>
              <WordTile stars={1} voweled={word.voweled} english={word.english} rootLetters={word.rootId ? ROOTS[word.rootId].letters : undefined} size="lg" tabIndex={-1} />
              <p className="flex items-center gap-1.5 text-[15px] font-bold text-gold-lip">
                <CustomGlyph name="ink" size={18} />−{word.craftInkCost} Ink
              </p>
              <p className="text-[15px] text-ink-muted">
                Now in your Vault hand and charm rack. Lesson {lessonLabel(word.lessonId)} will run as a Mastery Check for it.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-xl font-extrabold text-ink">Couldn&apos;t craft this word</h1>
              <p className="text-[15px] text-ink-muted">{result.reason}</p>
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
