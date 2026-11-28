"use client";

import { ArabicText, CeramicButton, SurfacePlate } from "@/components/ceramic";
import { wordAudioKey } from "@/data/audioManifest";
import { DOT_FAMILIES, LETTER_NOTES, type DotConfig } from "@/data/mvpCurriculum";
import { WORDS } from "@/data/mvpLexicon";
import { segmentLetters } from "@/engine/arabicUtils";
import { DOT_OPTIONS, sameDots, type LessonStep } from "@/engine/lessonPlan";
import { cn } from "@/lib/cn";
import { ExerciseFooter, ExercisePrompt, ListenButton } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type Step = Extract<LessonStep, { kind: "dot_placer" }>;

const COUNT_WORD = ["no", "one", "two", "three"] as const;

/** Plain-English dot placement: "one dot below", "two dots above", "no dots". */
export function describeDots(config: DotConfig): string {
  if (config.zone === "none" || config.count === 0) return "no dots";
  return `${COUNT_WORD[config.count]} dot${config.count > 1 ? "s" : ""} ${config.zone}`;
}

/** The dots themselves: small ink circles (UI marks only — the real letter glyph appears on Check). */
function Dots({ count, tone }: { count: number; tone: string }) {
  return (
    <span className="flex h-4 items-center justify-center gap-1.5" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={cn("h-3 w-3 rounded-full", tone)} />
      ))}
    </span>
  );
}

/**
 * Dot-Placer (SPEC §10A, the `sound_dot_match` upgrade): hear the word, then place the dots on the bare
 * base shape — tap a zone (above / below) to add 1 → 2 → 3 dots, or choose "No dots". Check reveals the
 * real letter. Keys: `1` above, `2` below, `3` no dots, `Space` replay, `Enter` check / continue.
 */
export function DotPlacer({ step, onComplete }: ExerciseProps<Step>) {
  const family = DOT_FAMILIES.find((f) => f.id === step.familyId)!;
  const word = WORDS[step.wordId];
  const note = LETTER_NOTES[step.letter];
  const target = DOT_OPTIONS[step.correctIndex];

  const ex = useChoiceExercise({
    optionCount: DOT_OPTIONS.length,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: wordAudioKey(step.wordId),
    onNumberKey: (n) => (n === 1 ? tapZone("above") : n === 2 ? tapZone("below") : n === 3 ? choose({ zone: "none", count: 0 }) : undefined),
  });

  const current = ex.selected === null ? null : DOT_OPTIONS[ex.selected];
  const choose = (config: DotConfig) => ex.pick(DOT_OPTIONS.findIndex((o) => sameDots(o, config)));
  function tapZone(zone: "above" | "below") {
    const count = current?.zone === zone ? ((current.count % 3) + 1) as 1 | 2 | 3 : 1;
    choose({ zone, count });
  }

  // After Check the base turns into the real letter for the placed dots (when that pattern is a letter of this family).
  const placedMember = current ? family.members.find((m) => sameDots(m, current)) : undefined;
  const glyph = ex.checked ? (ex.correct ? step.letter : (placedMember?.letter ?? family.base)) : family.base;
  const dotTone = ex.checked ? (ex.correct ? "bg-learn" : "bg-error") : "bg-ink";
  const clusters = segmentLetters(word.voweled);

  return (
    <div className="flex flex-col gap-5" data-qa="dot-placer">
      <ExercisePrompt eyebrow="Dot-Placer" title={`Place the dots for the “${note?.latin ?? step.letter}” you hear`}>
        Same base shape, different dots. Tap above or below to add dots — tap again for more.
      </ExercisePrompt>
      <ListenButton onClick={ex.replay} />

      <div className="flex items-stretch justify-center gap-3">
        <SurfacePlate tone="elevated" padding="sm" className="flex w-44 flex-col items-center gap-2">
          <CeramicButton
            variant="neutral"
            size="sm"
            fullWidth
            onClick={() => tapZone("above")}
            disabled={ex.checked}
            aria-label="Dots above"
            data-zone="above"
            aria-pressed={current?.zone === "above"}
          >
            {current?.zone === "above" && !ex.checked ? <Dots count={current.count} tone={dotTone} /> : <span className="text-xs font-semibold text-ink-muted">Above</span>}
          </CeramicButton>
          <span className="flex h-28 items-center justify-center" data-glyph={glyph}>
            <ArabicText variant="calligraphy" className={cn("text-[84px]", ex.checked ? (ex.correct ? "text-learn" : "text-error") : "text-ink")}>
              {glyph}
            </ArabicText>
          </span>
          <CeramicButton
            variant="neutral"
            size="sm"
            fullWidth
            onClick={() => tapZone("below")}
            disabled={ex.checked}
            aria-label="Dots below"
            data-zone="below"
            aria-pressed={current?.zone === "below"}
          >
            {current?.zone === "below" && !ex.checked ? <Dots count={current.count} tone={dotTone} /> : <span className="text-xs font-semibold text-ink-muted">Below</span>}
          </CeramicButton>
        </SurfacePlate>
      </div>

      <div className="flex flex-col items-center gap-1">
        <CeramicButton
          variant="neutral"
          size="sm"
          onClick={() => choose({ zone: "none", count: 0 })}
          disabled={ex.checked}
          aria-pressed={current?.zone === "none"}
          data-zone="none"
        >
          No dots
        </CeramicButton>
        <p className="text-sm text-ink-muted" aria-live="polite">
          {current ? `Placed: ${describeDots(current)}` : "Nothing placed yet"}
          <span aria-hidden className="hidden lg:inline"> · keys 1 above · 2 below · 3 none</span>
        </p>
      </div>

      <ExerciseFooter
        ex={ex}
        feedback={
          <span className="flex flex-wrap items-center justify-center gap-x-1.5">
            <ArabicText variant="calligraphy" className="text-2xl text-ink">
              {step.letter}
            </ArabicText>
            ({note?.latin}) has {describeDots(target)}.
          </span>
        }
      >
        {ex.checked ? (
          <p className="flex items-center justify-center gap-2 text-sm text-ink-muted">
            In
            <ArabicText variant="calligraphy" className="text-3xl text-ink">
              {clusters.map((c, i) => (
                <span key={i} className={cn(i === step.position && "text-learn")}>
                  {c}
                </span>
              ))}
            </ArabicText>
            = {word.english}
          </p>
        ) : null}
      </ExerciseFooter>
    </div>
  );
}
