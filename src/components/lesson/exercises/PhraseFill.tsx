"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { phraseAudioKey } from "@/data/audioManifest";
import { WORDS } from "@/data/mvpLexicon";
import { hasDefiniteArticle } from "@/engine/arabicUtils";
import { DEFINITE_BLANK_PREFIX, type LessonStep } from "@/engine/lessonPlan";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid } from "./ExerciseParts";
import { promptTitle } from "../CopyText";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type Step = Extract<LessonStep, { kind: "phrase_fill" }>;

const STAR_COPY = {
  1: UI_COPY.legacy.star1,
  2: UI_COPY.legacy.star2,
  3: UI_COPY.legacy.star3Phrase,
} as const;

/**
 * `phrase_fill` (SPEC §5): hear a 2–4 word MSA phrase and tap the missing tile. The blank sits at the
 * vetted `phraseTargetIndex`; the phrase is the 1★ voweled, 2★ vetted partial, or 3★
 * `stripHarakat(phraseVoweled)` form. Ends with a light "Say it aloud once" echo cue.
 */
export function PhraseFill({ step, onComplete }: ExerciseProps<Step>) {
  const word = WORDS[step.wordId];
  const audioKey = phraseAudioKey(step.wordId);
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey });
  const [showEnglish, setShowEnglish] = useState(step.star === 1);
  const answer = step.options[step.correctIndex];
  // A definite answer keeps its `الـ` outside the blank (`الـ[___]`), and every option is definite too
  // (the planner guarantees it), so the phrase reads grammatically before and after the answer.
  const definite = hasDefiniteArticle(answer);

  const revealEnglish = () => {
    if (showEnglish) return;
    ex.hint();
    setShowEnglish(true);
  };

  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow={uiText(UI_COPY.legacy.phraseFillEyebrow, { level: STAR_COPY[step.star] })} title={promptTitle(step.copy, UI_COPY.legacy.phraseFillTitle)} />

      <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-2">
        <ArabicText variant="body" as="p" className="text-center text-[30px] text-ink lg:text-[34px]">
          {step.tokens.map((token, i) => (
            <span key={i}>
              {i > 0 ? " " : null}
              {i === step.targetIndex ? (
                ex.checked ? (
                  <span className="rounded-lg bg-[color-mix(in_srgb,var(--gold)_22%,transparent)] px-1 text-ink" data-qa="phrase-answer">
                    {answer}
                  </span>
                ) : (
                  <span data-qa="phrase-blank-group" data-definite={definite ? "1" : undefined}>
                    {definite ? <span data-qa="blank-article">{DEFINITE_BLANK_PREFIX}</span> : null}
                    <span
                      className="well inline-block h-[1.1em] w-[3.2em] translate-y-[0.2em] rounded-lg border-[1.5px]! border-line2! align-baseline"
                      aria-label={definite ? UI_COPY.legacy.missingWordAl : UI_COPY.legacy.missingWord}
                      data-qa="phrase-blank"
                    />
                  </span>
                )
              ) : (
                token
              )}
            </span>
          ))}
        </ArabicText>
        {showEnglish ? (
          <p className="text-sm text-ink-muted">{word.phraseEnglish}</p>
        ) : (
          <button type="button" onClick={revealEnglish} className="min-h-10 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink">
            {UI_COPY.legacy.showEnglishHint}
          </button>
        )}
      </SurfacePlate>

      <ListenButton onClick={ex.replay} label={UI_COPY.teach.hearThePhrase} />

      <OptionGrid count={step.options.length}>
        {step.options.map((token, i) => (
          <OptionButton key={token} index={i} state={ex.optionState(i)} onPick={ex.pick} label={uiText(UI_COPY.common.optionN, { n: i + 1 })}>
            <ArabicText variant="body" className="text-[26px]">
              {token}
            </ArabicText>
          </OptionButton>
        ))}
      </OptionGrid>

      <ExerciseFooter ex={ex}>{ex.checked ? <EchoCue audioKey={audioKey} /> : null}</ExerciseFooter>
    </div>
  );
}

/** Lightweight "Say it aloud once" cue (SPEC §5 Beat 4). Never graded. */
export function EchoCue({ audioKey, label = UI_COPY.read.sayAloud }: { audioKey: string; label?: string }) {
  const [said, setSaid] = useState(false);
  return (
    <SurfacePlate padding="sm" className="flex items-center justify-between gap-3 px-4" data-qa="echo-cue">
      <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
        <CustomGlyph name="speaker" size={18} className="text-mut" />
        {label}
      </span>
      <CeramicButton
        size="sm"
        variant={said ? "learn" : "neutral"}
        onClick={() => {
          setSaid(true);
          void playAudio(audioKey);
        }}
        className={cn(said && "pointer-events-none")}
      >
        {said ? UI_COPY.read.said : UI_COPY.common.hearIt}
      </CeramicButton>
    </SurfacePlate>
  );
}
