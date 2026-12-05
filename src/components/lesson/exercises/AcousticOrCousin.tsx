"use client";

import { ArabicText, WordTile } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { duelAudioKey } from "@/data/audioManifest";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, GLUE_WORDS, PATTERNS, ROOTS, WORDS } from "@/data/mvpLexicon";
import type { CousinOption, ImpostorReason } from "@/data/types";
import type { LessonStep } from "@/engine/lessonPlan";
import { getLabel } from "@/lib/uiLabels";
import { useUiTier } from "@/store/useBadraStore";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid, TextTileOption } from "./ExerciseParts";
import { guidedFeedback, promptTitle } from "../CopyText";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type DuelStep = Extract<LessonStep, { kind: "acoustic_duel" }>;
type CousinStep = Extract<LessonStep, { kind: "cousin" }>;

/**
 * `acoustic_or_cousin` (SPEC §5):
 * - Acoustic Duel: a minimal-pair listening duel (`ح/ه`, `ع/ا`).
 * - True Cousin vs. Impostor: given an anchor word, pick its true root cousin over 2 look-alikes
 *   (shared letters, a shared word shape, or a rootless glue word).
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
    drill: true,
  });
  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow="Listening duel" title={promptTitle(step.copy, "Which sound did you hear?")}>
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
      <ListenButton onClick={ex.replay} played={ex.played} prominent />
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

function optionText(option: CousinOption) {
  if (option.kind === "glue") {
    const g = GLUE_WORDS[option.id];
    return { voweled: g.text, english: g.english, rootLetters: undefined };
  }
  const w = WORDS[option.id];
  return { voweled: w.voweled, english: w.english, rootLetters: w.rootId ? ROOTS[w.rootId].letters : undefined };
}

/** Plain-English explanation for an impostor; Arabic parts come from ROOTS / PATTERNS / the data. */
function ImpostorNote({ option, reason }: { option: CousinOption; reason: ImpostorReason }) {
  const { voweled, english } = optionText(option);
  const word = option.kind === "word" ? WORDS[option.id] : null;
  const root = word?.rootId ? ROOTS[word.rootId] : null;
  const ar = (text: string, tone = "text-ink") => (
    <ArabicText variant="calligraphy" className={`text-lg ${tone}`}>
      {text}
    </ArabicText>
  );
  const rootPart = root ? <>, but its root is {ar(root.letters.join("-"), "text-gold-lip")}</> : null;
  return (
    <li className="flex flex-wrap items-center gap-x-1.5">
      {ar(voweled)}
      {reason === "shared_letters" ? <>shares some letters{rootPart}.</> : null}
      {reason === "shared_shape" && word?.pattern ? <>shares the {ar(PATTERNS[word.pattern])} word pattern{rootPart}.</> : null}
      {reason === "same_role" ? <>is the same kind of word{rootPart}.</> : null}
      {reason === "glue_no_root" ? <>looks close, but it&apos;s a glue word (“{english}”) with no root.</> : null}
    </li>
  );
}

function Cousin({ step, onComplete }: ExerciseProps<CousinStep>) {
  const tier = useUiTier();
  const set = COUSIN_FOIL_SETS.find((s) => s.id === step.setId)!;
  const anchor = WORDS[step.anchorId];
  const root = ROOTS[step.rootId];
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete });
  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow="True cousin or impostor?" title={promptTitle(step.copy, "Which word is a true cousin of this one?")}>
        {step.copy?.prompt ? null : (
          <>
            True cousins share the same 3-letter <UiLabelText label={getLabel("root", tier)} />, in the same order.
          </>
        )}
      </ExercisePrompt>
      <div className="flex justify-center">
        <WordTile stars={1} voweled={anchor.voweled} english={anchor.english} rootLetters={root.letters} showStars={false} size="lg" tabIndex={-1} />
      </div>
      <OptionGrid count={step.options.length}>
        {step.options.map((option, i) => (
          <TextTileOption key={`${option.kind}:${option.id}`} index={i} state={ex.optionState(i)} onPick={ex.pick} reveal={ex.checked} showRoot {...optionText(option)} />
        ))}
      </OptionGrid>
      <ExerciseFooter
        ex={ex}
        feedback={
          guidedFeedback(step.copy, ex.correct) ?? <ul className="flex flex-col gap-1">
            <li className="flex flex-wrap items-center gap-x-1.5 font-semibold text-ink">
              The family root:
              <ArabicText variant="calligraphy" className="text-xl text-gold-lip">
                {root.letters.join("-")}
              </ArabicText>
              (“{root.core}”)
            </li>
            {set.impostors.map((option, i) => (
              <ImpostorNote key={i} option={option} reason={set.impostorReasons[i]} />
            ))}
          </ul>
        }
      />
    </div>
  );
}
