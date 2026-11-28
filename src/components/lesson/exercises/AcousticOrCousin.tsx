"use client";

import { ArabicText } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { duelAudioKey } from "@/data/audioManifest";
import { ACOUSTIC_DUELS, ROOTS } from "@/data/mvpLexicon";
import type { LessonStep } from "@/engine/lessonPlan";
import { getLabel } from "@/lib/uiLabels";
import { useUiTier } from "@/store/useBadraStore";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid, WordOption } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type DuelStep = Extract<LessonStep, { kind: "acoustic_duel" }>;
type CousinStep = Extract<LessonStep, { kind: "cousin" }>;

/**
 * `acoustic_or_cousin` (SPEC §5):
 * - Acoustic Duel: a minimal-pair listening duel (`ح/ه`, `ع/ا`).
 * - True Cousin vs. Impostor: pick the word that really grows from a root over 2 same-shape look-alikes.
 */
export function AcousticOrCousin(props: ExerciseProps<DuelStep | CousinStep>) {
  return props.step.kind === "acoustic_duel" ? <Duel {...props} step={props.step} /> : <Cousin {...props} step={props.step} />;
}

function Duel({ step, onComplete }: ExerciseProps<DuelStep>) {
  const duel = ACOUSTIC_DUELS[step.duelId];
  const ex = useChoiceExercise({
    optionCount: 2,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: duelAudioKey(step.duelId, step.pair, step.playSide),
  });
  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow="Listening duel" title="Which sound did you hear?">
        <span className="flex items-center justify-center gap-2">
          Listen for
          <ArabicText variant="calligraphy" className="text-2xl text-ink">
            {duel.contrast[0]}
          </ArabicText>
          vs
          <ArabicText variant="calligraphy" className="text-2xl text-ink">
            {duel.contrast[1]}
          </ArabicText>
        </span>
      </ExercisePrompt>
      <ListenButton onClick={ex.replay} />
      <OptionGrid count={2}>
        {step.options.map((syllable, i) => (
          <OptionButton key={syllable} index={i} state={ex.optionState(i)} onPick={ex.pick} label={`Option ${i + 1}`}>
            <ArabicText variant="calligraphy" className="text-[44px]">
              {syllable}
            </ArabicText>
          </OptionButton>
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} />
    </div>
  );
}

function Cousin({ step, onComplete }: ExerciseProps<CousinStep>) {
  const tier = useUiTier();
  const root = ROOTS[step.rootId];
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, autoPlay: false });
  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt
        eyebrow="True cousin or impostor?"
        title={
          <span className="flex flex-wrap items-center justify-center gap-x-2">
            Which word grows from
            <ArabicText variant="calligraphy" className="text-3xl text-learn">
              {root.letters.join("-")}
            </ArabicText>
            ?
          </span>
        }
      >
        All three share one word shape. Only one shares the <UiLabelText label={getLabel("root", tier)} />.
      </ExercisePrompt>
      <OptionGrid count={step.options.length}>
        {step.options.map((wordId, i) => (
          <WordOption key={wordId} index={i} wordId={wordId} state={ex.optionState(i)} onPick={ex.pick} reveal={ex.checked} />
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} feedback="Root letters are colored now — the impostors only look alike." />
    </div>
  );
}
