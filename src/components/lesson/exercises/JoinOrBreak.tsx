"use client";

import { ArabicText, CeramicButton, SurfacePlate } from "@/components/ceramic";
import { wordAudioKey } from "@/data/audioManifest";
import { WORDS } from "@/data/mvpLexicon";
import { NON_CONNECTORS } from "@/engine/arabicUtils";
import type { LessonStep } from "@/engine/lessonPlan";
import { cn } from "@/lib/cn";
import { WordRef } from "@/components/ui/WordRef";
import { ExerciseFooter, ExercisePrompt } from "./ExerciseParts";
import { CopyText, guidedFeedback, guidedHeadline, promptTitle } from "../CopyText";
import { PROMPT_TEMPLATES } from "@/data/promptTemplates";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type Step = Extract<LessonStep, { kind: "join_or_break" }>;

const NON_CONNECTOR_LIST = [...NON_CONNECTORS].join(" ");

/**
 * Connect-or-break (SPEC §10A, the `join_or_break` upgrade): two ceramic tiles with a toggleable seam.
 * Tap the seam (or a button) to choose "connects" (the first letter joins the next one) or "does not
 * connect" (a non-connecting letter), then Check against the real word.
 * Keys: `1` connects, `2` does not connect, `Enter` check / continue.
 */
export function JoinOrBreak({ step, onComplete }: ExerciseProps<Step>) {
  const ex = useChoiceExercise({
    optionCount: 2,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: wordAudioKey(step.wordId),
  });
  const [first, second] = step.letters;
  const seam = ex.selected === null ? null : ex.selected === 0 ? "bridge" : "wall";
  const shown = ex.checked ? (step.joins ? "bridge" : "wall") : seam;
  const toggle = () => ex.pick(seam === "bridge" ? 1 : 0);

  const tile = (letter: string, edge: "left" | "right") => (
    <SurfacePlate
      tone="elevated"
      padding="none"
      className={cn(
        "flex h-24 w-20 items-center justify-center",
        edge === "left" && shown === "wall" && "rounded-l-sm border-l-[3px] border-l-ink",
        edge === "right" && shown === "bridge" && "rounded-r-sm",
      )}
    >
      <ArabicText variant="calligraphy" className="text-[44px] text-ink">
        {letter}
      </ArabicText>
    </SurfacePlate>
  );

  return (
    <div className="flex flex-col gap-5" data-qa="connect-or-break">
      <ExercisePrompt eyebrow="Connect or break" title={promptTitle(step.copy, "Does the first letter connect to the next one?")}>
        {step.copy?.prompt ? null : "Arabic reads right to left, so the first letter is on the right. Is it a connecting or a non-connecting letter?"}
      </ExercisePrompt>

      <div dir="rtl" className="flex items-center justify-center" aria-label="Letter pair">
        {tile(first, "left")}
        <button
          type="button"
          onClick={toggle}
          disabled={ex.checked}
          aria-label={seam === null ? "Join: not set" : seam === "bridge" ? "Join: connects" : "Join: does not connect"}
          data-seam={shown ?? "unset"}
          className="flex h-24 w-14 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default"
        >
          {shown === "bridge" ? (
            <span aria-hidden className="h-[6px] w-full rounded-full bg-gold" />
          ) : shown === "wall" ? (
            <span aria-hidden className="h-16 w-[5px] rounded-sm bg-ink" />
          ) : (
            <span aria-hidden className="h-16 w-[3px] rounded-full bg-line2" />
          )}
        </button>
        {tile(second, "right")}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <CeramicButton variant="neutral" size="md" aria-pressed={seam === "bridge"} disabled={ex.checked} onClick={() => ex.pick(0)} data-state={ex.optionState(0)}>
          Connects
          <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
            1
          </span>
        </CeramicButton>
        <CeramicButton variant="neutral" size="md" aria-pressed={seam === "wall"} disabled={ex.checked} onClick={() => ex.pick(1)} data-state={ex.optionState(1)}>
          Does not connect
          <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
            2
          </span>
        </CeramicButton>
      </div>

      <ExerciseFooter
        ex={ex}
        headline={guidedHeadline(step.copy, ex.correct)}
        feedback={
          guidedFeedback(step.copy, ex.correct) ?? (
            <span className="flex flex-wrap items-center justify-center gap-x-2">
              <CopyText line={step.joins ? PROMPT_TEMPLATES.joins_yes : PROMPT_TEMPLATES.joins_no} />
              <ArabicText variant="calligraphy" className="text-xl text-ink">
                {NON_CONNECTOR_LIST}
              </ArabicText>
            </span>
          )
        }
      >
        {/* The real word after Check, all neutral ink: the pair's letters are not marked in green (pattern only) or
            gold (root only), since the drill is about joining, not roles. */}
        {ex.checked ? (
          <p className="flex items-center justify-center gap-2 text-sm text-ink-muted">
            In the word
            {/* A word popover (meaning, clip, letters) once the drill is answered; the word itself stays ink. */}
            <span className="text-[22px]">
              <WordRef wordId={step.wordId} text={WORDS[step.wordId].voweled} />
            </span>
          </p>
        ) : null}
      </ExerciseFooter>
    </div>
  );
}
