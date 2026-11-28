"use client";

import { ArabicText, CeramicButton, SurfacePlate, WordTile } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { passageAudioKey, wordAudioKey } from "@/data/audioManifest";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import type { LessonStep } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { getLabel, labelText } from "@/lib/uiLabels";
import { useUiTier } from "@/store/useBadraStore";
import { AcousticOrCousin } from "./exercises/AcousticOrCousin";
import { DotPlacer } from "./exercises/DotPlacer";
import { JoinOrBreak } from "./exercises/JoinOrBreak";
import { MorphCraft } from "./exercises/MorphCraft";
import { EchoCue, PhraseFill } from "./exercises/PhraseFill";
import { RootSpotter } from "./exercises/RootSpotter";
import { SoundDotMatch } from "./exercises/SoundDotMatch";
import type { ExerciseOutcome } from "./exercises/useChoiceExercise";
import { WordBuilder } from "./exercises/WordBuilder";
import { TeachBeat, TeachFrame } from "./TeachBeat";

type StepViewProps = {
  step: LessonStep;
  /** `null` for teaching steps (nothing to grade). */
  onComplete: (outcome: ExerciseOutcome | null) => void;
  /** Re-queued attempt: show the root letters as extra support. */
  retry?: boolean;
};

/** Renders one planned lesson / review step. Every Arabic string comes from the step or the data files. */
export function StepView({ step, onComplete, retry }: StepViewProps) {
  switch (step.kind) {
    case "teach":
      return <TeachBeat card={step.card} onContinue={() => onComplete(null)} />;
    case "root_reveal":
      return <RootReveal rootId={step.rootId} wordIds={step.wordIds} onContinue={() => onComplete(null)} />;
    case "passage":
      return <Passage text={step.text} audioKey={passageAudioKey(step.lessonId)} onContinue={() => onComplete(null)} />;
    case "dot_placer":
      return <DotPlacer step={step} onComplete={onComplete} />;
    case "word_build":
      return <WordBuilder step={step} onComplete={onComplete} />;
    case "blind_audio":
      return <SoundDotMatch step={step} onComplete={onComplete} />;
    case "join_or_break":
      return <JoinOrBreak step={step} onComplete={onComplete} />;
    case "morph_craft":
    case "deduce":
      return <MorphCraft step={step} onComplete={onComplete} />;
    case "root_spotter": {
      const word = WORDS[step.wordId];
      return <RootSpotter word={word.voweled} rootLetters={ROOTS[word.rootId!].letters} onComplete={onComplete} title={retry ? "Try again: tap the 3 root letters" : undefined} />;
    }
    case "phrase_fill":
      return <PhraseFill step={step} onComplete={onComplete} />;
    case "acoustic_duel":
    case "cousin":
      return <AcousticOrCousin step={step} onComplete={onComplete} />;
  }
}

/* ---------- Teaching steps ---------- */

function RootReveal({ rootId, wordIds, onContinue }: { rootId: keyof typeof ROOTS; wordIds: readonly WordId[]; onContinue: () => void }) {
  const tier = useUiTier();
  const root = ROOTS[rootId];
  return (
    <TeachFrame
      eyebrow={`${labelText(getLabel("root", 1))} reveal`}
      title={
        <span className="flex flex-col items-center gap-1">
          <ArabicText variant="calligraphy" className="text-[64px] text-learn">
            {root.letters.join("-")}
          </ArabicText>
          <span>
            <UiLabelText label={getLabel("root", tier)} /> meaning “{root.core}”
          </span>
        </span>
      }
      body="The same three letters, in the same order, live inside every word of this family."
      onContinue={onContinue}
    >
      <div className="flex flex-wrap justify-center gap-3">
        {wordIds.map((id) => {
          const w = WORDS[id];
          return (
            <WordTile
              key={id}
              stars={1}
              voweled={w.voweled}
              english={w.english}
              rootLetters={root.letters}
              showStars={false}
              size="lg"
              onClick={() => void playAudio(wordAudioKey(id))}
              aria-label={`Hear ${w.english}`}
            />
          );
        })}
      </div>
    </TeachFrame>
  );
}

function Passage({ text, audioKey, onContinue }: { text: string; audioKey: string; onContinue: () => void }) {
  useLessonKeys({ onSpace: () => void playAudio(audioKey) });
  return (
    <TeachFrame eyebrow="Mini-passage" title="Read along, then tap the phrases" body="Listen once, read it yourself, then say it aloud." onContinue={onContinue}>
      <SurfacePlate tone="elevated" padding="lg">
        <ArabicText variant="body" as="p" className="text-center text-[28px] text-ink lg:text-[32px]">
          {text}
        </ArabicText>
      </SurfacePlate>
      <CeramicButton variant="neutral" onClick={() => void playAudio(audioKey)} className="self-center">
        Hear the passage
      </CeramicButton>
      <EchoCue audioKey={audioKey} />
    </TeachFrame>
  );
}

