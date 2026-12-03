"use client";

import { useState } from "react";
import { ArabicText, CeramicButton, SurfacePlate, WordTile } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { passageAudioKey, passageTokenAudioKey, sentenceAudioKey, wordAudioKey } from "@/data/audioManifest";
import { LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { LessonId, WordId } from "@/data/types";
import { splitArabicTokens, splitSentences } from "@/engine/arabicUtils";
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
import { ReadMeaning } from "./exercises/ReadMeaning";
import { TeachBeat, TeachFrame } from "./TeachBeat";
import { CopyText, promptTitle } from "./CopyText";
import { AnalogyMirror, Comprehension, Decode, EnglishToggle, LetterSpot, ListenContrast, MeaningPick, PayoffRun, StoryCard } from "./GuidedSteps";
import type { CopyLine } from "@/data/lessonCopy";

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
    case "story":
      return <StoryCard step={step} onContinue={() => onComplete(null)} />;
    case "passage":
      return <Passage lessonId={step.lessonId} text={step.text} prompt={step.copy?.prompt} onContinue={() => onComplete(null)} />;
    case "letter_spot":
      return <LetterSpot step={step} onComplete={onComplete} />;
    case "listen_contrast":
      return <ListenContrast step={step} onComplete={onComplete} />;
    case "analogy":
      return <AnalogyMirror step={step} onComplete={onComplete} />;
    case "decode":
      return <Decode step={step} onComplete={onComplete} />;
    case "meaning_pick":
      return <MeaningPick step={step} onComplete={onComplete} />;
    case "payoff_run":
      return <PayoffRun step={step} onComplete={onComplete} />;
    case "comprehension":
      return <Comprehension step={step} onComplete={onComplete} />;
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
      return (
        <RootSpotter
          word={word.voweled}
          rootLetters={ROOTS[word.rootId!].letters}
          onComplete={onComplete}
          title={promptTitle(step.copy, retry ? "Try again: tap the 3 root letters" : "Tap the 3 root letters")}
          reveal={step.copy?.reveal ? <CopyText line={step.copy.reveal} /> : undefined}
        />
      );
    }
    case "phrase_fill":
      return <PhraseFill step={step} onComplete={onComplete} />;
    case "acoustic_duel":
    case "cousin":
      return <AcousticOrCousin step={step} onComplete={onComplete} />;
    case "read_meaning":
      return <ReadMeaning step={step} onComplete={onComplete} />;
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

/**
 * Mini-passage (L1-P, L2-P), one sentence at a time: tap any word to hear it, hear the whole sentence,
 * and toggle its plain-English meaning. The last sentence offers the full passage audio + echo cue.
 * Keys: `Space` hear the sentence, `Enter` next sentence / continue.
 */
function Passage({ lessonId, text, prompt, onContinue }: { lessonId: LessonId; text: string; prompt?: CopyLine; onContinue: () => void }) {
  const sentences = splitSentences(text);
  const english = LESSONS_BY_ID[lessonId].passage?.sentenceEnglish ?? [];
  const [index, setIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const last = index === sentences.length - 1;
  const sentenceKey = sentenceAudioKey(lessonId, index);
  const next = () => {
    if (last) return onContinue();
    setIndex((i) => i + 1);
    setShowMeaning(false);
  };
  useLessonKeys({ onSpace: () => void playAudio(sentenceKey) });

  return (
    <TeachFrame
      eyebrow={`Mini-passage · sentence ${index + 1} of ${sentences.length}`}
      title={prompt ? <CopyText line={prompt} className="block text-[17px] leading-relaxed font-bold lg:text-lg" /> : "Read it, tap a word to hear it"}
      body={prompt ? undefined : "Read the sentence yourself first, then check with the audio. Say it aloud once."}
      onContinue={next}
      continueLabel={last ? "Continue" : "Next sentence"}
    >
      <SurfacePlate tone="elevated" padding="lg" className="flex flex-col items-center gap-3" data-qa="passage-sentence" data-sentence={index}>
        <div dir="rtl" className="flex flex-wrap justify-center gap-2" role="group" aria-label="Words in this sentence">
          {splitArabicTokens(sentences[index]).map((token, i) => {
            const key = passageTokenAudioKey(token);
            return (
              <CeramicButton
                key={`${index}-${i}`}
                variant="neutral"
                size="md"
                onClick={() => key && void playAudio(key)}
                disabled={!key}
                aria-label={`Hear word ${i + 1}`}
                data-qa="passage-word"
                className="px-3"
              >
                <ArabicText variant="body" className="text-[26px] lg:text-[30px]">
                  {token}
                </ArabicText>
              </CeramicButton>
            );
          })}
        </div>
        <EnglishToggle shown={showMeaning} onToggle={() => setShowMeaning((v) => !v)} text={english[index] ?? ""} />
      </SurfacePlate>
      <CeramicButton variant="neutral" onClick={() => void playAudio(sentenceKey)} className="self-center">
        Hear the sentence
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          Space
        </span>
      </CeramicButton>
      {last ? <EchoCue audioKey={passageAudioKey(lessonId)} label="Now say the whole passage aloud once" /> : null}
    </TeachFrame>
  );
}
