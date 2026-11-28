"use client";

import { ArabicText, CeramicButton, SurfacePlate } from "@/components/ceramic";
import { wordAudioKey } from "@/data/audioManifest";
import { WORDS } from "@/data/mvpLexicon";
import { NON_CONNECTORS, segmentLetters, stripHarakat } from "@/engine/arabicUtils";
import type { LessonStep } from "@/engine/lessonPlan";
import { cn } from "@/lib/cn";
import { ExerciseFooter, ExercisePrompt } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type Step = Extract<LessonStep, { kind: "join_or_break" }>;

const NON_CONNECTOR_LIST = [...NON_CONNECTORS].join(" ");

/**
 * Live Letter Hinge (SPEC §10A, the `join_or_break` upgrade): two ceramic tiles with a toggleable seam.
 * Tap the seam to switch between a Golden Bridge (the first letter joins forward) and a Stopper Wall
 * (it breaks), then Check against the real word. Keys: `1` bridge, `2` wall, `Enter` check / continue.
 */
export function JoinOrBreak({ step, onComplete }: ExerciseProps<Step>) {
  const ex = useChoiceExercise({
    optionCount: 2,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: wordAudioKey(step.wordId),
    autoPlay: false,
  });
  const [first, second] = step.letters;
  const seam = ex.selected === null ? null : ex.selected === 0 ? "bridge" : "wall";
  const shown = ex.checked ? (step.joins ? "bridge" : "wall") : seam;
  const toggle = () => ex.pick(seam === "bridge" ? 1 : 0);
  const clusters = segmentLetters(WORDS[step.wordId].voweled);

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
    <div className="flex flex-col gap-5" data-qa="letter-hinge">
      <ExercisePrompt eyebrow="Letter hinge" title="Does the first letter join the next one?">
        Arabic reads right to left, so the first letter is on the right. Tap the seam to test a bridge or a wall.
      </ExercisePrompt>

      <div dir="rtl" className="flex items-center justify-center" aria-label="Letter pair">
        {tile(first, "left")}
        <button
          type="button"
          onClick={toggle}
          disabled={ex.checked}
          aria-label={seam === null ? "Seam: not set" : seam === "bridge" ? "Seam: golden bridge" : "Seam: stopper wall"}
          data-seam={shown ?? "unset"}
          className="flex h-24 w-14 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default"
        >
          {shown === "bridge" ? (
            <span aria-hidden className="h-[6px] w-full rounded-full bg-gold" />
          ) : shown === "wall" ? (
            <span aria-hidden className="h-16 w-[5px] rounded-sm bg-ink" />
          ) : (
            <span aria-hidden className="h-16 w-[3px] rounded-full border-l-[3px] border-dashed border-divider" />
          )}
        </button>
        {tile(second, "right")}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <CeramicButton variant="neutral" size="md" aria-pressed={seam === "bridge"} disabled={ex.checked} onClick={() => ex.pick(0)} data-state={ex.optionState(0)}>
          Golden bridge
          <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
            1
          </span>
        </CeramicButton>
        <CeramicButton variant="neutral" size="md" aria-pressed={seam === "wall"} disabled={ex.checked} onClick={() => ex.pick(1)} data-state={ex.optionState(1)}>
          Stopper wall
          <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
            2
          </span>
        </CeramicButton>
      </div>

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
            In the word
            <ArabicText variant="calligraphy" className="text-3xl text-ink">
              {clusters.map((c, i) => (
                <span key={i} className={cn((i === step.position || i === step.position + 1) && stripHarakat(c) && "text-learn")}>
                  {c}
                </span>
              ))}
            </ArabicText>
          </p>
        ) : null}
      </ExerciseFooter>
    </div>
  );
}
