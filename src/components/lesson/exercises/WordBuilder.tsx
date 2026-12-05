"use client";

import { ArabicText, SurfacePlate } from "@/components/ceramic";
import { CursiveMorphStage } from "@/components/morph/CursiveMorphStage";
import { wordAudioKey } from "@/data/audioManifest";
import { wordTemplate } from "@/data/entities/patterns";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { segmentLetters } from "@/engine/arabicUtils";
import { baseLetters, type LessonStep } from "@/engine/lessonPlan";
import { BuildDone, BuildHelpers, SlotRow, TileTray } from "./BuildParts";
import { ExercisePrompt } from "./ExerciseParts";
import { guidedFeedback, guidedHeadline, promptTitle } from "../CopyText";
import { VowelCalloutPlate } from "../VowelCallout";
import type { ExerciseProps } from "./useChoiceExercise";
import { useTapSequence } from "./useTapSequence";

type Step = Extract<LessonStep, { kind: "word_build" }>;

/**
 * RTL Word Builder (SPEC §10A): tap the word's letter tiles in right-to-left order. Each tile snaps
 * into its slot with its cursive edge; the last one triggers the Cursive Morph into the joined word.
 * A `bare` build's tiles are the plain letters (no vowel marks); the morph shows the voweled word.
 */
export function WordBuilder({ step, onComplete }: ExerciseProps<Step>) {
  const word = WORDS[step.wordId];
  const expected = step.bare ? baseLetters(step.wordId) : segmentLetters(word.voweled);
  const audioKey = wordAudioKey(step.wordId);
  const seq = useTapSequence({ tiles: step.tiles, expected, onComplete, audioKey });
  const slots = expected.map((_, i) => (i < seq.placed.length ? step.tiles[seq.placed[i]] : null));

  return (
    <div className="flex flex-col gap-5" data-qa="word-builder">
      <ExercisePrompt eyebrow="Build" title={promptTitle(step.copy, `Build “${word.english}”`)}>
        {step.copy?.prompt ? null : "Tap the letters right to left — the first letter goes on the right."}
      </ExercisePrompt>
      {step.callout ? <VowelCalloutPlate callout={step.callout} /> : null}

      {seq.done ? (
        <CursiveMorphStage word={word.voweled} audioKey={audioKey} rootLetters={word.rootId ? ROOTS[word.rootId].letters : undefined} template={wordTemplate(step.wordId)} />
      ) : (
        <>
          <SurfacePlate padding="sm" className="flex items-center justify-center gap-3 px-4" aria-label="Target word">
            <span className="text-sm font-semibold text-ink-muted">Your target</span>
            <ArabicText variant="calligraphy" className="text-[40px] text-ink-muted">
              {word.voweled}
            </ArabicText>
          </SurfacePlate>
          <SlotRow slots={slots} label="Word slots" />
          <TileTray tiles={step.tiles} used={seq.placed} bounce={seq.bounce} onTap={seq.tap} />
          <BuildHelpers onHint={seq.hint} onReplay={seq.replay} />
        </>
      )}

      {seq.done ? (
        <BuildDone mistakes={seq.mistakes} hints={seq.hints} onContinue={seq.proceed} headline={guidedHeadline(step.copy, seq.mistakes === 0)}>
          {guidedFeedback(step.copy, seq.mistakes === 0) ? <div className="text-center text-[15px] text-ink-muted">{guidedFeedback(step.copy, seq.mistakes === 0)}</div> : null}
          <p className="text-center text-[15px] text-ink-muted">
            <ArabicText variant="calligraphy" className="text-2xl text-ink">
              {word.voweled}
            </ArabicText>{" "}
            = {word.english}
          </p>
        </BuildDone>
      ) : null}
    </div>
  );
}
