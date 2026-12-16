"use client";

import { useRef, useState } from "react";
import { ArabicRoles, ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { RoleKey } from "@/components/ui/RoleKey";
import { wordAudioKey } from "@/data/audioKeys";
import { fillTemplate, tok } from "@/data/copy";
import { wordLetterRoles } from "@/data/entities/patterns";
import { WORDS } from "@/data/mvpLexicon";
import { LESSON_UI, MASTERY_UI } from "@/data/promptTemplates";
import type { LessonStep } from "@/engine/lessonPlan";
import { playAudio } from "@/lib/audio";
import { CopyText } from "../CopyText";
import { RootLensToggle } from "../ReadAlong";
import { ExerciseFooter, ExercisePrompt, OptionButton, OptionGrid } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type Step = Extract<LessonStep, { kind: "meaning_recall" }>;

/**
 * Daily Warm-Up Meaning Recall (SPEC §13): an unlocked word in neutral ink (tap it to hear it; nothing plays on
 * its own), three English meanings, and an optional Root lens. The lens starts off; while on, the word shows its
 * root letters gold and pattern letters green, with the “● Root ● Pattern” key only when both colors show.
 * Turning the lens on before answering is reported (`rootLens`), so the invisible grade is Hard, never a penalty.
 */
export function MeaningRecall({ step, onComplete }: ExerciseProps<Step>) {
  const word = WORDS[step.wordId];
  const lensUses = useRef(0);
  const [lens, setLens] = useState(false);
  const ex = useChoiceExercise({
    optionCount: step.options.length,
    correctIndex: step.correctIndex,
    onComplete: (outcome) => onComplete({ ...outcome, rootLens: lensUses.current }),
  });
  const roles = wordLetterRoles(step.wordId);
  const both = roles.some((c) => c.role === "root") && roles.some((c) => c.role === "pattern");
  const toggleLens = () => {
    if (!lens && !ex.checked) lensUses.current += 1;
    setLens(!lens);
  };
  const miss = word.rootId
    ? fillTemplate(MASTERY_UI.missMeaning, { word: tok.wordref(step.wordId), root: tok.root(word.rootId) })
    : fillTemplate(MASTERY_UI.missMeaningWhole, { word: tok.wordref(step.wordId) });

  return (
    <div className="flex flex-col gap-5" data-qa="meaning-recall" data-lens={lens ? "1" : undefined}>
      <ExercisePrompt eyebrow={MASTERY_UI.warmUp} title={MASTERY_UI.meaningPrompt} />
      <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-3">
        <CeramicButton
          variant="neutral"
          size="lg"
          onClick={() => void playAudio(wordAudioKey(step.wordId))}
          aria-label={LESSON_UI.tapToHear}
          data-qa="recall-word"
          className="min-h-24 min-w-40 px-6"
        >
          {lens && word.rootId ? (
            <ArabicRoles roles={roles} show={["root", "pattern"]} className="text-[44px] text-ink" />
          ) : (
            <ArabicText variant="calligraphy" className="text-[44px] text-ink">
              {word.voweled}
            </ArabicText>
          )}
          <CustomGlyph name="speaker" size={18} className="text-ink-muted" />
        </CeramicButton>
        {word.rootId ? <RootLensToggle on={lens} onToggle={toggleLens} /> : null}
        {lens && word.rootId && both ? <RoleKey /> : null}
      </SurfacePlate>
      <OptionGrid count={step.options.length}>
        {step.options.map((id, i) => (
          <OptionButton key={id} index={i} state={ex.optionState(i)} onPick={ex.pick}>
            {WORDS[id].english}
          </OptionButton>
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} feedback={ex.checked && !ex.correct ? <CopyText line={miss} /> : undefined} />
    </div>
  );
}
