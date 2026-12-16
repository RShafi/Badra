"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { ArabicText, SurfacePlate } from "@/components/ceramic";
import { CursiveMorphStage } from "@/components/morph/CursiveMorphStage";
import { UiLabelText } from "@/components/UiLabelText";
import { wordAudioKey } from "@/data/audioManifest";
import { PATTERNS, ROOTS, WORDS } from "@/data/mvpLexicon";
import type { PatternId } from "@/data/types";
import type { LessonStep } from "@/engine/lessonPlan";
import { getLabel, labelText } from "@/lib/uiLabels";
import { useUiTier } from "@/store/useBadraStore";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";
import { useTapSequence } from "./useTapSequence";
import { CopyText, promptTitle } from "../CopyText";
import { fillTemplate, glossInline, tok } from "@/data/copy";
import { PROMPT_TEMPLATES } from "@/data/promptTemplates";
import { BuildDone, BuildHelpers, SlotRow, TileTray } from "./BuildParts";

type CraftStep = Extract<LessonStep, { kind: "morph_craft" }>;
type DeduceStep = Extract<LessonStep, { kind: "deduce" }>;

/**
 * `morph_craft` (SPEC §5 Beat 2 "Forge", §10A): tap the 3 root letters, right to left, into the glowing
 * slots of the word pattern — the pattern's own letters (like the `م` of `مَفْعَل`) are look-alikes
 * that bounce. Filling the last slot triggers the Cursive Morph. Also hosts Beat 3 "Deduce".
 */
export function MorphCraft(props: ExerciseProps<CraftStep | DeduceStep>) {
  return props.step.kind === "morph_craft" ? <Forge {...props} step={props.step} /> : <Deduce {...props} step={props.step} />;
}

const ORDINALS = UI_COPY.legacy.ordinals.split("|");

function PatternLabel({ pattern }: { pattern: PatternId }) {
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
  const pattern = word.pattern!;
  const audioKey = wordAudioKey(word.id);
  const seq = useTapSequence({ tiles: step.tray, expected: root.letters, onComplete, audioKey });
  const slots = root.letters.map((_, i) => (i < seq.placed.length ? step.tray[seq.placed[i]] : null));

  return (
    <div className="flex flex-col gap-5" data-qa="root-forge">
      <ExercisePrompt eyebrow={UI_COPY.legacy.forgeEyebrow} title={uiText(UI_COPY.legacy.forgeTitle, { english: word.english })}>
        {step.copy?.prompt ? <CopyText line={step.copy.prompt} /> : <span className="flex flex-wrap items-center justify-center gap-x-1.5">
          {UI_COPY.legacy.forgeTap}
          <UiLabelText label={getLabel("root", tier)} />
          <ArabicText variant="calligraphy" className="text-xl text-gold-lip">
            {root.letters.join("-")}
          </ArabicText>
          <span>{uiText(UI_COPY.legacy.forgeInto, { core: root.core })}</span>
        </span>}
      </ExercisePrompt>

      {seq.done ? (
        <CursiveMorphStage word={word.voweled} audioKey={audioKey} rootLetters={root.letters} />
      ) : (
        <>
          <SurfacePlate padding="sm" className="flex flex-col items-center gap-1 px-4" aria-label={UI_COPY.common.wordPattern}>
            <PatternLabel pattern={pattern} />
          </SurfacePlate>
          <SlotRow slots={slots} label={UI_COPY.legacy.rootSlots} captions={ORDINALS} tone="learn" />
          <TileTray tiles={step.tray} used={seq.placed} bounce={seq.bounce} onTap={seq.tap} label={UI_COPY.legacy.letterTray} />
          <BuildHelpers onHint={seq.hint} />
        </>
      )}

      {seq.done ? (
        <BuildDone mistakes={seq.mistakes} hints={seq.hints} onContinue={seq.proceed}>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-[15px] text-ink-muted">
            <ArabicText variant="calligraphy" className="text-2xl text-ink">
              {word.voweled}
            </ArabicText>
            = {word.english}
          </p>
        </BuildDone>
      ) : null}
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
      <ExercisePrompt eyebrow={UI_COPY.legacy.deduceEyebrow} title={promptTitle(step.copy, UI_COPY.legacy.deduceTitle)} />

      <div className="flex justify-center">
        <ArabicText variant="calligraphy" className="text-[56px] text-ink">
          {word.voweled}
        </ArabicText>
      </div>
      <ListenButton onClick={ex.replay} played={ex.played} />

      <SurfacePlate padding="sm" className="flex flex-col gap-1 px-4 text-[15px] text-ink">
        <p className="flex flex-wrap items-center gap-x-1.5">
          <UiLabelText label={getLabel("root", tier)} className="font-bold" />
          <ArabicText variant="calligraphy" className="text-xl text-gold-lip">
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
        feedback={
          drift ? (
            <CopyText line={fillTemplate(PROMPT_TEMPLATES.meaning_drift, { word: tok.wordref(word.id), english: glossInline(word.english) })} />
          ) : undefined
        }
      />
    </div>
  );
}
