"use client";

import { UI_COPY } from "@/data/uiCopy";
import { definiteAudioKey, wordAudioKey } from "@/data/audioManifest";
import { definiteForm } from "@/data/entities/lexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { LessonStep } from "@/engine/lessonPlan";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionGrid, WordOption } from "./ExerciseParts";
import { guidedFeedback, guidedHeadline, promptTitle } from "../CopyText";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";
import { VowelCalloutPlate } from "../VowelCallout";

type WordStep = Extract<LessonStep, { kind: "blind_audio" }>;

/**
 * Audio-first word check: the Deploy & Bloom blind check, Quick Review 1★ items, and the Placement
 * Gate. Hear a word, pick its tile from look-alikes; no English is shown until after the answer. A step's
 * vowel callout (if any) sits under the prompt.
 * (Letter-level `sound_dot_match` is the Dot-Placer, SPEC §10A.)
 */
export function SoundDotMatch({ step, onComplete, instant, eyebrow, requirePlay }: ExerciseProps<WordStep> & { instant?: boolean; eyebrow?: string; requirePlay?: boolean }) {
  const ex = useChoiceExercise({
    optionCount: step.options.length,
    correctIndex: step.correctIndex,
    onComplete,
    // A definite-form word (النَّاظِر) plays and shows its own vetted form.
    audioKey: (step.definite?.includes(step.wordId) ? definiteAudioKey(step.wordId) : null) ?? wordAudioKey(step.wordId),
    // A tap-to-play-only step never plays as it opens, even with "Auto-play listening drills" on.
    drill: !step.tapOnly,
    instant,
    requirePlay,
  });
  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow={eyebrow ?? UI_COPY.read.listenFirst} title={promptTitle(step.copy, LESSON_UI.whichWord)} />
      {step.callout ? <VowelCalloutPlate callout={step.callout} /> : null}
      <ListenButton onClick={ex.replay} played={ex.played} prominent />
      <OptionGrid count={step.options.length}>
        {step.options.map((wordId, i) => (
          <WordOption key={wordId} index={i} wordId={wordId} text={step.definite?.includes(wordId) ? (definiteForm(wordId) ?? undefined) : undefined} state={ex.optionState(i)} onPick={ex.pick} reveal={ex.checked && !instant} />
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={ex.checked ? guidedFeedback(step.copy, ex.correct) : undefined} />
    </div>
  );
}
