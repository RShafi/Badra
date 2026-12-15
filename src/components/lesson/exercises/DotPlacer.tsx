"use client";

import { ArabicSegments, ArabicText, SurfacePlate } from "@/components/ceramic";
import { letterAudioKey, wordAudioKey } from "@/data/audioManifest";
import { DOT_FAMILIES, LETTER_NOTES, type DotConfig } from "@/data/mvpCurriculum";
import { WORDS } from "@/data/mvpLexicon";
import { segmentLetters } from "@/engine/arabicUtils";
import { sameDots, type LessonStep } from "@/engine/lessonPlan";
import { cn } from "@/lib/cn";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton } from "./ExerciseParts";
import { CopyText, guidedFeedback, guidedHeadline, promptTitle } from "../CopyText";
import { fillTemplate, tok } from "@/data/copy";
import { letterByGlyph } from "@/data/entities/letters";
import { letterGlossaryIds } from "@/data/entities/glossary";
import { CopyScopeProvider, useCopyScope } from "@/components/ui/CopyScope";
import { PROMPT_TEMPLATES } from "@/data/promptTemplates";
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
    <span className="flex h-3 items-center justify-center gap-1.5" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={cn("h-2.5 w-2.5 rounded-full", tone)} />
      ))}
    </span>
  );
}

/** One dot choice drawn plainly: dots above or below a short base line, or the base alone. */
function DotDiagram({ config, tone }: { config: DotConfig; tone: string }) {
  return (
    <span className="flex h-12 flex-col items-center justify-center gap-1" aria-hidden>
      <span className="flex h-3 items-end">{config.zone === "above" ? <Dots count={config.count} tone={tone} /> : null}</span>
      <span className="h-[3px] w-10 rounded-full bg-ink-muted" />
      <span className="flex h-3 items-start">{config.zone === "below" ? <Dots count={config.count} tone={tone} /> : null}</span>
    </span>
  );
}

/**
 * Dot-Placer (SPEC §10A, the `sound_dot_match` upgrade): hear the letter (its own clip; the word's clip
 * only for a letter without one), look at the bare base shape,
 * then pick where its dots go. Every choice is its own button — no dots, 1 / 2 / 3 dots above, or
 * 1 dot below — so “two dots above” (ت) is one direct tap. Check reveals the real letter.
 * Keys: `1`–`5` pick, `Space` replay, `Enter` check / continue.
 */
export function DotPlacer({ step, onComplete }: ExerciseProps<Step>) {
  const family = DOT_FAMILIES.find((f) => f.id === step.familyId)!;
  const word = WORDS[step.wordId];
  const note = LETTER_NOTES[step.letter];
  const answer = step.options[step.correctIndex];

  const ex = useChoiceExercise({
    optionCount: step.options.length,
    correctIndex: step.correctIndex,
    onComplete,
    // The prompt asks for a letter, so the speaker plays that letter, not the word it was taken from.
    audioKey: letterAudioKey(step.letter) ?? wordAudioKey(step.wordId),
  });

  const current = ex.selected === null ? null : step.options[ex.selected];
  // After Check the base turns into the right letter, named; a wrong pick also says which letter its dots made
  // (when that pattern is a letter of this family), so a caption never names the wrong shape.
  const placedMember = current ? family.members.find((m) => sameDots(m, current)) : undefined;
  const placed = ex.checked && !ex.correct && placedMember && placedMember.letter !== step.letter ? letterByGlyph(placedMember.letter) : undefined;
  const glyph = ex.checked ? step.letter : family.base;
  const clusters = segmentLetters(word.voweled);
  // The letter's own glossary term stays plain until Check, so its popover can't show the answer.
  const scope = useCopyScope();
  const target = letterByGlyph(step.letter);
  const targetTerms = target ? letterGlossaryIds(target.id) : [];
  const prompt = (
    <ExercisePrompt eyebrow="Place the dots" title={promptTitle(step.copy, `Where do the dots go for the ${note?.name ?? step.letter} you hear?`)}>
      {step.copy?.prompt ? null : "Same base shape, different dots. Pick the number of dots and where they sit."}
    </ExercisePrompt>
  );

  return (
    <div className="flex flex-col gap-5" data-qa="dot-placer">
      {!ex.checked && targetTerms.length > 0 ? <CopyScopeProvider value={{ ...scope, plainTerms: new Set(targetTerms) }}>{prompt}</CopyScopeProvider> : prompt}
      <ListenButton onClick={ex.replay} played={ex.played} />

      <div className="flex flex-col items-center gap-2">
        {/* A tall glyph box: the 1.9 line box holds a deep letter's tail (ح) clear of the caption under it. */}
        <SurfacePlate tone="elevated" padding="sm" className="flex w-44 flex-col items-center gap-1" aria-label={ex.checked ? "The right letter" : "Base shape"}>
          <span className="flex h-36 items-center justify-center" data-glyph={glyph}>
            <ArabicText variant="calligraphy" className="text-[72px] text-ink">
              {glyph}
            </ArabicText>
          </span>
          <span className="text-xs font-semibold text-ink-muted" data-qa="dot-caption">
            {ex.checked ? `the letter ${note?.name ?? ""}` : "base shape"}
          </span>
        </SurfacePlate>
        {placed ? (
          <p className="flex items-center gap-1.5 text-sm text-ink-muted" data-qa="dot-placed">
            Your dots made
            <ArabicText className="text-2xl text-error">{placed.glyph}</ArabicText>
            {placed.name}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" aria-label="Dot choices" data-qa="dot-options">
        {step.options.map((config, i) => (
          <OptionButton key={`${config.zone}-${config.count}`} index={i} state={ex.optionState(i)} onPick={ex.pick} label={describeDots(config)} className="flex-col gap-1">
            <span data-dots={`${config.zone}-${config.count}`} className="flex flex-col items-center gap-1">
              <DotDiagram config={config} tone={ex.optionState(i) === "wrong" ? "bg-error" : "bg-ink"} />
              <span className="text-xs leading-tight font-semibold">{describeDots(config)}</span>
            </span>
          </OptionButton>
        ))}
      </div>

      <ExerciseFooter
        ex={ex}
        headline={guidedHeadline(step.copy, ex.correct)}
        feedback={
          guidedFeedback(step.copy, ex.correct) ?? (
            <CopyText
              line={fillTemplate(PROMPT_TEMPLATES.dot_reveal, { letter: tok.letter(letterByGlyph(step.letter)!.id), dots: describeDots(answer) })}
            />
          )
        }
      >
        {ex.checked ? (
          <p className="flex items-center justify-center gap-2 text-sm text-ink-muted">
            In
            {/* Not a root hunt: the letter stays ink and the rest of the word quiets (green is for pattern letters only). */}
            <ArabicSegments
              className="text-3xl text-ink"
              segments={clusters.map((text, i) => ({ text, marked: true, tone: i === step.position ? "ink" : "muted" }))}
            />
            = {word.english}
          </p>
        ) : null}
      </ExerciseFooter>
    </div>
  );
}
