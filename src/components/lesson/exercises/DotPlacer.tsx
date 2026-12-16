"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { ArabicSegments, ArabicText, SurfacePlate } from "@/components/ceramic";
import { letterAudioKey, wordAudioKey } from "@/data/audioManifest";
import { DOT_FAMILIES, LETTER_NOTES, type DotConfig, type DotFamilyId } from "@/data/mvpCurriculum";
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

/** Plain-English dot placement ("one dot below", "two dots above", "no dots"), from `UI_COPY.dots`. */
export function describeDots(config: DotConfig): string {
  if (config.zone === "none" || config.count === 0) return UI_COPY.dots.none;
  return UI_COPY.dots[`${config.zone}-${config.count}` as `${"above" | "below"}-${1 | 2 | 3}`];
}

/** What a wrong pick's dots make on this shape, by the letter's name ("With no dots, you get ḥāʼ."). */
function madeLine(config: DotConfig, name: string): string {
  if (config.zone === "none" || config.count === 0) return uiText(UI_COPY.dots.madeNone, { name });
  const dots = describeDots(config).replace(/^./, (c) => c.toUpperCase());
  return uiText(config.count === 1 ? UI_COPY.dots.madeOne : UI_COPY.dots.madeMany, { dots, name });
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
    <span className="flex h-9 flex-col items-center justify-center gap-1 sm:h-12" aria-hidden>
      <span className="flex h-3 items-end">{config.zone === "above" ? <Dots count={config.count} tone={tone} /> : null}</span>
      <span className="h-[3px] w-10 rounded-full bg-ink-muted" />
      <span className="flex h-3 items-start">{config.zone === "below" ? <Dots count={config.count} tone={tone} /> : null}</span>
    </span>
  );
}

/**
 * Where drawn dots sit on a base glyph (the bottom edge of dots above, the top edge of dots below) that has no real letter for the picked dots (two dots above ح): a share of
 * the glyph box's height, set so they sit where a real letter of the family carries its dot (خ's above, ج's below).
 */
const DRAWN_DOT_SPOT: Record<DotFamilyId, { above: string; below: string }> = {
  beh: { above: "44%", below: "80%" },
  hah: { above: "47%", below: "74%" },
  ain: { above: "38%", below: "86%" },
};

/** Ink dots drawn over the base glyph (one, two side by side, or three as a small triangle, as Arabic writes them). */
function DrawnDots({ config, familyId }: { config: DotConfig; familyId: DotFamilyId }) {
  if (config.zone === "none" || config.count === 0) return null;
  const dot = <span className="h-2 w-2 rounded-full bg-ink" />;
  return (
    <span
      className={cn("pointer-events-none absolute inset-x-0 flex flex-col items-center gap-0.5", config.zone === "above" && "-translate-y-full")}
      style={{ top: DRAWN_DOT_SPOT[familyId][config.zone] }}
      aria-hidden
      data-qa="dot-preview-dots"
    >
      {config.count === 3 ? <span className="flex">{dot}</span> : null}
      <span className="flex gap-0.5">
        {Array.from({ length: config.count === 3 ? 2 : config.count }, (_, i) => (
          <span key={i} className="flex">
            {dot}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Dot-Placer (SPEC §10A, the `sound_dot_match` upgrade): hear the letter (its own clip; the word's clip
 * only for a letter without one), look at the bare base shape,
 * then pick where its dots go. Every choice is its own button — no dots, 1 / 2 / 3 dots above, or
 * 1 dot below — so “two dots above” (ت) is one direct tap. Each pick previews live on the glyph, in ink and unnamed:
 * the letter those dots make on this base (ح → خ, ٮ → ن), or the base with the dots drawn on it when they make no
 * letter. Check then shows the right letter, named.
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
  // Before Check the glyph previews the pick: the letter its dots make on this base (a family member or a relative,
  // ٮ + one dot above = ن), else the base with the dots drawn on. After Check it is the right letter, named; a wrong
  // pick also says which letter its dots made, so a caption never names the wrong shape.
  const placedMember = current ? [...family.members, ...(family.relatives ?? [])].find((m) => sameDots(m, current)) : undefined;
  const placed = ex.checked && !ex.correct && placedMember && placedMember.letter !== step.letter ? letterByGlyph(placedMember.letter) : undefined;
  const glyph = ex.checked ? step.letter : (placedMember?.letter ?? family.base);
  const drawn = !ex.checked && current && !placedMember ? current : null;
  const made = placed && current ? madeLine(current, placed.name) : null;
  const clusters = segmentLetters(word.voweled);
  // The letter's own glossary term stays plain until Check, so its popover can't show the answer.
  const scope = useCopyScope();
  const target = letterByGlyph(step.letter);
  const targetTerms = target ? letterGlossaryIds(target.id) : [];
  const prompt = (
    <ExercisePrompt eyebrow={UI_COPY.dots.eyebrow} title={promptTitle(step.copy, uiText(UI_COPY.dots.title, { letter: note?.name ?? step.letter }))}>
      {step.copy?.prompt ? null : UI_COPY.dots.body}
    </ExercisePrompt>
  );

  return (
    // Tighter gaps on a phone, so both rows of dot choices sit above the dock at 390x720.
    <div className="flex flex-col gap-3 sm:gap-5" data-qa="dot-placer">
      {!ex.checked && targetTerms.length > 0 ? <CopyScopeProvider value={{ ...scope, plainTerms: new Set(targetTerms) }}>{prompt}</CopyScopeProvider> : prompt}
      <ListenButton onClick={ex.replay} played={ex.played} />

      <div className="flex flex-col items-center gap-2">
        {/* The glyph box keeps the 1.9 line box of a deep letter (ح) whole; no caption until Check, when it names the
            right letter. The live preview stays ink and unnamed until then (its name would give the answer away). */}
        <SurfacePlate
          tone="elevated"
          padding="sm"
          className="flex w-36 flex-col items-center py-1 sm:w-44 sm:py-2"
          aria-label={ex.checked ? UI_COPY.dots.glyphAfter : current ? UI_COPY.dots.glyphPicked : UI_COPY.dots.glyphBefore}
          aria-live="polite"
        >
          <span className="relative flex h-28 w-full items-center justify-center sm:h-36" data-glyph={glyph} data-qa="dot-glyph" data-preview={!ex.checked && current ? "1" : undefined}>
            <ArabicText variant="calligraphy" className="text-[56px] text-ink sm:text-[72px]">
              {glyph}
            </ArabicText>
            {drawn ? <DrawnDots config={drawn} familyId={family.id} /> : null}
          </span>
          {ex.checked ? (
            <span className="text-xs font-semibold text-ink-muted" data-qa="dot-caption">
              {uiText(UI_COPY.dots.theLetter, { name: note?.name ?? "" })}
            </span>
          ) : null}
        </SurfacePlate>
        {made ? (
          <p className="text-center text-sm text-ink-muted" data-qa="dot-placed">
            {made}
          </p>
        ) : ex.checked && !ex.correct && current ? (
          <p className="text-center text-sm text-ink-muted" data-qa="dot-placed">
            {uiText(UI_COPY.dots.noLetter, { dots: describeDots(current).replace(/^./, (c) => c.toUpperCase()) })}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" aria-label={UI_COPY.dots.choices} data-qa="dot-options">
        {step.options.map((config, i) => (
          <OptionButton key={`${config.zone}-${config.count}`} index={i} state={ex.optionState(i)} onPick={ex.pick} label={describeDots(config)} className="flex-col gap-0.5 py-1.5 sm:gap-1 sm:py-2">
            <span data-dots={`${config.zone}-${config.count}`} className="flex flex-col items-center gap-0.5 sm:gap-1">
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
            {UI_COPY.dots.inWord}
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
