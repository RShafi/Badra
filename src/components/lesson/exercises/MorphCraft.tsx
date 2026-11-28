"use client";

import { ArabicText, SurfacePlate } from "@/components/ceramic";
import { CursiveMorphStage } from "@/components/morph/CursiveMorphStage";
import { UiLabelText } from "@/components/UiLabelText";
import { wordAudioKey } from "@/data/audioManifest";
import { PATTERNS, ROOTS, WORDS } from "@/data/mvpLexicon";
import type { PatternId } from "@/data/types";
import type { LessonStep } from "@/engine/lessonPlan";
import { getLabel, labelText } from "@/lib/uiLabels";
import { useUiTier } from "@/store/useBadraStore";
import { ExerciseFooter, ExercisePrompt, OptionButton, OptionGrid } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type CraftStep = Extract<LessonStep, { kind: "morph_craft" }>;
type DeduceStep = Extract<LessonStep, { kind: "deduce" }>;

/**
 * `morph_craft` (SPEC §5, Beat 2 "Forge"): slot the 3-letter root into the right Word Shape mold,
 * which triggers the Cursive Morph. Also hosts Beat 3 "Deduce": root + shape clues → meaning.
 */
export function MorphCraft(props: ExerciseProps<CraftStep | DeduceStep>) {
  return props.step.kind === "morph_craft" ? <Forge {...props} step={props.step} /> : <Deduce {...props} step={props.step} />;
}

function RootTiles({ letters }: { letters: readonly string[] }) {
  return (
    <div dir="rtl" className="flex justify-center gap-2" aria-label="Root letters">
      {letters.map((l, i) => (
        <SurfacePlate key={i} tone="elevated" padding="none" className="flex h-16 w-14 items-center justify-center">
          <ArabicText variant="calligraphy" className="text-[34px] text-learn">
            {l}
          </ArabicText>
        </SurfacePlate>
      ))}
    </div>
  );
}

function MoldLabel({ pattern }: { pattern: PatternId }) {
  const tier = useUiTier();
  return (
    <span className="flex flex-col items-center leading-tight">
      <ArabicText variant="calligraphy" className="text-[28px]">
        {PATTERNS[pattern]}
      </ArabicText>
      {tier < 3 ? <span className="text-xs font-semibold text-ink-muted">{labelText(getLabel(pattern, 1))}</span> : null}
    </span>
  );
}

function Forge({ step, onComplete }: ExerciseProps<CraftStep>) {
  const tier = useUiTier();
  const word = WORDS[step.wordId];
  const root = ROOTS[word.rootId!];
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, autoPlay: false });

  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow="Forge" title={`Which word shape makes “${word.english}”?`}>
        <span className="flex flex-wrap items-center justify-center gap-x-1.5">
          <UiLabelText label={getLabel("root", tier)} />
          <ArabicText variant="calligraphy" className="text-xl text-learn">
            {root.letters.join("-")}
          </ArabicText>
          <span>means “{root.core}”.</span>
        </span>
      </ExercisePrompt>

      {ex.checked ? (
        <CursiveMorphStage word={word.voweled} audioKey={wordAudioKey(word.id)} rootLetters={root.letters} />
      ) : (
        <RootTiles letters={root.letters} />
      )}

      <OptionGrid count={step.options.length}>
        {step.options.map((pattern, i) => (
          <OptionButton key={pattern} index={i} state={ex.optionState(i)} onPick={ex.pick} label={`Word shape ${PATTERNS[pattern]}`}>
            <MoldLabel pattern={pattern} />
          </OptionButton>
        ))}
      </OptionGrid>

      <ExerciseFooter
        ex={ex}
        feedback={
          <span className="flex flex-wrap items-center justify-center gap-x-1.5">
            <ArabicText variant="calligraphy" className="text-xl text-ink">
              {word.voweled}
            </ArabicText>
            = {word.english}
          </span>
        }
      />
    </div>
  );
}

function Deduce({ step, onComplete }: ExerciseProps<DeduceStep>) {
  const tier = useUiTier();
  const word = WORDS[step.wordId];
  const root = ROOTS[word.rootId!];
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: wordAudioKey(word.id) });
  const drift = word.english.includes(" / ");

  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow="Deduce" title="Use the clues. What does this word mean?" />

      <div className="flex justify-center">
        <ArabicText variant="calligraphy" className="text-[56px] text-ink">
          {word.voweled}
        </ArabicText>
      </div>

      <SurfacePlate padding="sm" className="flex flex-col gap-1 px-4 text-[15px] text-ink">
        <p className="flex flex-wrap items-center gap-x-1.5">
          <UiLabelText label={getLabel("root", tier)} className="font-bold" />
          <ArabicText variant="calligraphy" className="text-xl text-learn">
            {root.letters.join("-")}
          </ArabicText>
          = {root.core}
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5">
          <UiLabelText label={getLabel("pattern", tier)} className="font-bold" />
          <ArabicText variant="calligraphy" className="text-xl">
            {PATTERNS[word.pattern!]}
          </ArabicText>
          = {labelText(getLabel(word.pattern!, 1))}
        </p>
      </SurfacePlate>

      <OptionGrid count={step.options.length}>
        {step.options.map((id, i) => (
          <OptionButton key={id} index={i} state={ex.optionState(i)} onPick={ex.pick}>
            {WORDS[id].english}
          </OptionButton>
        ))}
      </OptionGrid>

      <ExerciseFooter
        ex={ex}
        feedback={drift ? `Meanings can drift a little from the root: this one covers “${word.english}”.` : undefined}
      />
    </div>
  );
}
