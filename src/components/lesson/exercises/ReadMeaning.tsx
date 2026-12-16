"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { ArabicSegments, SurfacePlate } from "@/components/ceramic";
import { WORDS } from "@/data/mvpLexicon";
import type { LessonStep } from "@/engine/lessonPlan";
import { ExerciseFooter, ExercisePrompt, OptionButton, OptionGrid } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type Step = Extract<LessonStep, { kind: "read_meaning" }>;

const STAR_COPY = { 1: UI_COPY.legacy.star1, 2: UI_COPY.legacy.star2, 3: UI_COPY.legacy.star3 } as const;

/**
 * Mastery Test read-for-meaning (`/roots` "Test for 2★ / 3★"): the word in its 2★ partial or 3★
 * unvoweled phrase, the target word marked by color only, and three English meanings. No audio, so
 * the learner has to read it.
 */
export function ReadMeaning({ step, onComplete }: ExerciseProps<Step>) {
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete });
  const segments = step.tokens.flatMap((token, i) => [...(i > 0 ? [{ text: " " }] : []), { text: token, marked: i === step.targetIndex }]);
  return (
    <div className="flex flex-col gap-5" data-qa="read-meaning">
      <ExercisePrompt eyebrow={uiText(UI_COPY.legacy.readItEyebrow, { level: STAR_COPY[step.star] })} title={UI_COPY.legacy.readItTitle} />
      <SurfacePlate tone="elevated" padding="md" className="flex justify-center">
        <ArabicSegments variant="body" className="text-center text-[30px] text-ink lg:text-[34px]" segments={segments} />
      </SurfacePlate>
      <OptionGrid count={step.options.length}>
        {step.options.map((id, i) => (
          <OptionButton key={id} index={i} state={ex.optionState(i)} onPick={ex.pick}>
            {WORDS[id].english}
          </OptionButton>
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} />
    </div>
  );
}
