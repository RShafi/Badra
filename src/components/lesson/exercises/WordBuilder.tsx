"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { useState } from "react";
import { ArabicText, SurfacePlate } from "@/components/ceramic";
import { LESSON_UI } from "@/data/promptTemplates";
import { firstGloss } from "../PatternWord";
import { WordRef } from "@/components/ui/WordRef";
import { CursiveMorphStage } from "@/components/morph/CursiveMorphStage";
import { wordAudioKey } from "@/data/audioManifest";
import { wordTemplate } from "@/data/entities/patterns";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { segmentLetters } from "@/engine/arabicUtils";
import { baseLetters, slotClue, type LessonStep } from "@/engine/lessonPlan";
import { BuildDone, BuildHelpers, SlotRow, TileTray } from "./BuildParts";
import { ExercisePrompt, ListenButton } from "./ExerciseParts";
import { CopyText, guidedFeedback, promptTitle } from "../CopyText";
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
  const clean = seq.mistakes === 0;
  // A clean build shows the lesson's own right-answer line as the headline (so it isn't repeated below);
  // after a mistake, the wrong-answer hint explains. A `reveal` shows either way.
  const feedback = guidedFeedback(clean ? { ...step.copy, onCorrect: undefined } : step.copy, clean);
  const slots = expected.map((_, i) => (i < seq.placed.length ? step.tiles[seq.placed[i]] : null));
  const [played, setPlayed] = useState(false);

  return (
    <div className="flex flex-col gap-5" data-qa="word-builder">
      <ExercisePrompt eyebrow={UI_COPY.build.eyebrow} title={promptTitle(step.copy, uiText(UI_COPY.build.title, { english: word.english }))}>
        {step.copy?.prompt ? null : UI_COPY.build.body}
      </ExercisePrompt>
      {step.callout ? <VowelCalloutPlate callout={step.callout} /> : null}

      {seq.done ? (
        <CursiveMorphStage word={word.voweled} audioKey={audioKey} rootLetters={word.rootId ? ROOTS[word.rootId].letters : undefined} template={wordTemplate(step.wordId)} />
      ) : (
        <>
          {step.hideTarget ? (
            // Spelling by ear: the sound (tap-to-play) and the meaning, never the spelled word before the last tile.
            <div className="flex flex-col items-center gap-3" data-qa="build-by-ear">
              <ListenButton
                onClick={() => {
                  setPlayed(true);
                  seq.replay();
                }}
                played={played}
                prominent
              />
              <SurfacePlate padding="sm" className="flex items-center justify-center gap-2 px-4" data-qa="build-meaning">
                <span className="text-sm font-semibold text-ink-muted">{LESSON_UI.meaning}</span>
                <span className="text-[17px] font-bold text-ink">{step.meaning ?? firstGloss(step.wordId)}</span>
              </SurfacePlate>
            </div>
          ) : (
            // The word to copy, with no box label: the heading already says what to build.
            <SurfacePlate padding="sm" className="flex items-center justify-center gap-3 px-4" aria-label={UI_COPY.build.targetWord}>
              <ArabicText variant="calligraphy" className="text-[40px] text-ink-muted">
                {word.voweled}
              </ArabicText>
            </SurfacePlate>
          )}
          <SlotRow slots={slots} label={UI_COPY.build.slots} />
          <TileTray tiles={step.tiles} used={seq.placed} bounce={seq.bounce} onTap={seq.tap} />
          {/* Right after a wrong tap: one clue for the slot being filled, while it can still help. */}
          {seq.missedSlot !== null ? (
            <SurfacePlate padding="sm" className="px-4 text-center text-[15px] font-semibold text-ink" aria-live="polite" data-qa="slot-clue">
              <CopyText line={slotClue(seq.missedSlot, expected[seq.missedSlot])} />
            </SurfacePlate>
          ) : null}
          <BuildHelpers onHint={seq.hint} onReplay={step.hideTarget ? undefined : seq.replay} />
        </>
      )}

      {seq.done ? (
        <BuildDone mistakes={seq.mistakes} hints={seq.hints} onContinue={seq.proceed} headline={clean && step.copy?.onCorrect ? <CopyText line={step.copy.onCorrect} /> : undefined}>
          {feedback ? <div className="text-center text-[15px] text-ink-muted">{feedback}</div> : null}
          <p className="text-center text-[15px] text-ink-muted">
            {/* The spelled word as a word popover (meaning, clip, letters): it is answered now, so no spoiler. */}
            <span className="text-lg">
              <WordRef wordId={step.wordId} text={word.voweled} />
            </span>{" "}
            = {word.english}
          </p>
        </BuildDone>
      ) : null}
    </div>
  );
}
