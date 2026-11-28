"use client";

import { ArabicText, SurfacePlate } from "@/components/ceramic";
import { wordAudioKey } from "@/data/audioManifest";
import { WORDS } from "@/data/mvpLexicon";
import { NON_CONNECTORS } from "@/engine/arabicUtils";
import type { LessonStep } from "@/engine/lessonPlan";
import { cn } from "@/lib/cn";
import { ExerciseFooter, ExercisePrompt, OptionButton, OptionGrid } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type Step = Extract<LessonStep, { kind: "join_or_break" }>;

const NON_CONNECTOR_LIST = [...NON_CONNECTORS].join(" ");

/** `join_or_break` (SPEC §5): predict whether two letters link with a golden bridge or break cleanly. */
export function JoinOrBreak({ step, onComplete }: ExerciseProps<Step>) {
  const ex = useChoiceExercise({
    optionCount: 2,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: wordAudioKey(step.wordId),
    autoPlay: false,
  });
  const [first, second] = step.letters;
  const showBridge = ex.checked && step.joins;

  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow="Join or break" title="Does the first letter join the next one?">
        Arabic reads right to left. The first letter is on the right.
      </ExercisePrompt>

      <div dir="rtl" className="flex items-center justify-center gap-0" aria-label="Letter pair">
        {[first, second].map((letter, i) => (
          <SurfacePlate
            key={i}
            tone="elevated"
            padding="none"
            className={cn(
              "flex h-24 w-20 items-center justify-center",
              i === 0 && ex.checked && !step.joins && "border-l-[3px] border-l-ink",
            )}
          >
            <ArabicText variant="calligraphy" className="text-[44px] text-ink">
              {letter}
            </ArabicText>
          </SurfacePlate>
        )).flatMap((tile, i) =>
          i === 0
            ? [
                tile,
                <span
                  key="bridge"
                  aria-hidden
                  className={cn("h-[3px] w-8 rounded-full transition-colors duration-300", showBridge ? "bg-gold" : "bg-divider")}
                />,
              ]
            : [tile],
        )}
      </div>

      <OptionGrid count={2}>
        <OptionButton index={0} state={ex.optionState(0)} onPick={ex.pick}>
          Joins
        </OptionButton>
        <OptionButton index={1} state={ex.optionState(1)} onPick={ex.pick}>
          Breaks
        </OptionButton>
      </OptionGrid>

      <ExerciseFooter
        ex={ex}
        feedback={
          <span className="flex flex-wrap items-center justify-center gap-x-2">
            {step.joins ? "These two link with a golden bridge." : "This letter never joins the letter after it."} Never-join letters:
            <ArabicText variant="calligraphy" className="text-xl text-ink">
              {NON_CONNECTOR_LIST}
            </ArabicText>
          </span>
        }
      >
        {ex.checked ? (
          <p className="flex items-center justify-center gap-2 text-sm text-ink-muted">
            From the word
            <ArabicText variant="calligraphy" className="text-2xl text-ink">
              {WORDS[step.wordId].voweled}
            </ArabicText>
          </p>
        ) : null}
      </ExerciseFooter>
    </div>
  );
}
