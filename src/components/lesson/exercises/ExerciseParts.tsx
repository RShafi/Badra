"use client";

import type { ReactNode } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { LESSON_UI } from "@/data/promptTemplates";
import { useAudioStatus } from "@/hooks/useAudioStatus";
import { cn } from "@/lib/cn";
import { CopyText } from "../CopyText";
import { FooterAction } from "../LessonFooter";
import type { ChoiceExercise, OptionState } from "./useChoiceExercise";

/** Prompt plate shared by every exercise. */
export function ExercisePrompt({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 text-center">
      <p className="text-sm font-semibold text-ink-muted">{eyebrow}</p>
      <h2 className="text-xl leading-snug font-extrabold text-ink lg:text-2xl">{title}</h2>
      {children ? <div className="mt-1 text-[15px] text-ink-muted">{children}</div> : null}
    </div>
  );
}

const OPTION_STATE: Record<OptionState, string> = {
  idle: "",
  selected: "translate-y-[2px] shadow-[0_1px_0_var(--ink)] bg-surface",
  correct: "bg-[color-mix(in_srgb,var(--learn)_14%,var(--surface-elevated))] text-learn-lip",
  wrong: "bg-[color-mix(in_srgb,var(--error)_14%,var(--surface-elevated))] text-error-lip",
  dim: "opacity-55",
};

function KeyHint({ n }: { n: number }) {
  return (
    <span aria-hidden className="pointer-events-none hidden text-xs font-bold text-ink-muted lg:block">
      {n}
    </span>
  );
}

/** A ceramic option button (letters, shapes, meanings, sounds) with its PC key number. */
export function OptionButton({
  index,
  state,
  onPick,
  children,
  className,
  label,
}: {
  index: number;
  state: OptionState;
  onPick: (i: number) => void;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    // `h-full` + `flex-1`: every option in a grid row is as tall as the tallest, so height never singles one out.
    <div className="flex h-full flex-col items-center gap-1.5">
      <CeramicButton
        variant="neutral"
        size="lg"
        fullWidth
        aria-pressed={state === "selected"}
        aria-label={label}
        data-state={state}
        data-qa="option"
        className={cn("min-h-16 flex-1 py-2", OPTION_STATE[state], className)}
        onClick={() => onPick(index)}
      >
        {children}
      </CeramicButton>
      <KeyHint n={index + 1} />
    </div>
  );
}

/** A WordTile option showing any vetted 1★ text (a word or a glue word). English hidden until `reveal`. */
export function TextTileOption({
  index,
  state,
  onPick,
  voweled,
  english,
  rootLetters,
  reveal = false,
  showRoot = false,
  speaker = false,
}: {
  index: number;
  state: OptionState;
  onPick: (i: number) => void;
  voweled: string;
  english: string;
  rootLetters?: readonly string[];
  reveal?: boolean;
  /** After checking, print the option's 3 root letters (or "no root") under it (cousin checks). */
  showRoot?: boolean;
  /** Tapping the tile also plays it: a small speaker icon says so. */
  speaker?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <WordTile
        stars={1}
        voweled={voweled}
        english={english}
        showGloss={reveal}
        rootLetters={reveal ? rootLetters : undefined}
        showStars={false}
        selected={state === "selected"}
        state={state === "correct" ? "correct" : state === "wrong" ? "wrong" : "idle"}
        className={cn("w-full", state === "dim" && "opacity-55")}
        // No aria-label: the tile's own content names it, the Arabic word in `lang="ar"` (ArabicText), plus the
        // English meaning only once it is shown after Check.
        data-option={index + 1}
        data-state={state}
        onClick={() => onPick(index)}
      />
      {reveal && showRoot ? (
        <span className="flex items-center gap-1 text-xs font-semibold text-ink-muted" data-qa="option-root">
          {rootLetters ? (
            <>
              root
              <ArabicText variant="calligraphy" className="text-lg text-gold-lip">
                {rootLetters.join("-")}
              </ArabicText>
            </>
          ) : (
            "no root"
          )}
        </span>
      ) : null}
      {speaker ? <CustomGlyph name="speaker" size={16} className="text-ink-muted" /> : null}
      <KeyHint n={index + 1} />
    </div>
  );
}

/** A WordTile option: 1★ voweled form, no English (audio-first). */
export function WordOption({
  wordId,
  ...rest
}: {
  index: number;
  state: OptionState;
  onPick: (i: number) => void;
  wordId: WordId;
  /** Vetted text to show instead of the bare word (its definite form, النَّاظِر). */
  text?: string;
  /** After checking: show the gloss and root colors. */
  reveal?: boolean;
  speaker?: boolean;
}) {
  const word = WORDS[wordId];
  const { text, ...tile } = rest;
  return <TextTileOption {...tile} voweled={text ?? word.voweled} english={word.english} rootLetters={word.rootId ? ROOTS[word.rootId].letters : undefined} />;
}

export function OptionGrid({ count, children }: { count: number; children: ReactNode }) {
  return (
    <div
      className={cn("grid gap-3", count === 2 ? "grid-cols-2" : count === 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-3")}
      role="group"
      aria-label="Choices"
    >
      {children}
    </div>
  );
}

/**
 * Speaker button. Audio is tap-to-play (v0.1.8): before the first play a listening drill shows a
 * prominent, centered "Play audio"; afterwards it reads "Play again". If the browser still blocks the
 * sound (iOS Safari before any tap), it switches to the Terracotta style and says "Tap to hear".
 */
export function ListenButton({
  onClick,
  played = true,
  prominent = false,
  label,
}: {
  onClick: () => void;
  /** Whether the clip has played yet (`ex.played`). */
  played?: boolean;
  /** A listening drill: the button is the question, so it's large until the first play. */
  prominent?: boolean;
  label?: string;
}) {
  const { blocked } = useAudioStatus();
  const text = label ?? (played ? LESSON_UI.playAgain : LESSON_UI.playAudio);
  const big = prominent && !played;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <CeramicButton
        variant={blocked ? "play" : big ? "learn" : "neutral"}
        size={big ? "lg" : "md"}
        onClick={onClick}
        className={cn("self-center", big && "min-w-56")}
        aria-label={blocked ? `${LESSON_UI.tapToHear}: ${text}` : text}
        data-blocked={blocked ? "1" : undefined}
        data-qa="listen"
        data-played={played ? "1" : "0"}
      >
        <CustomGlyph name="speaker" size={big ? 24 : 20} />
        {blocked ? LESSON_UI.tapToHear : text}
        <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
          Space
        </span>
      </CeramicButton>
      <VoiceNotice />
    </div>
  );
}

/** Quiet inline notice when a clip had to use the device voice and the device has no Arabic voice. */
export function VoiceNotice() {
  const { noArabicVoice } = useAudioStatus();
  if (!noArabicVoice) return null;
  return (
    <p className="max-w-xs text-center text-xs text-ink-muted" role="status" data-qa="voice-notice">
      This device has no Arabic voice installed, so some sounds may be missing. Read along with the text.
    </p>
  );
}

/** Feedback line + Check / Continue. Hidden for instant (tap = answer) exercises. */
export function ExerciseFooter({
  ex,
  feedback,
  headline,
  children,
  continueLabel = "Continue",
}: {
  ex: ChoiceExercise;
  /** Extra copy shown after checking (e.g. the explanation). */
  feedback?: ReactNode;
  /** A punchy line (“Nice!”) that replaces the generic right-answer headline (`guidedHeadline`). */
  headline?: ReactNode;
  children?: ReactNode;
  /** The button after Check (e.g. "Next question" inside a multi-question step). */
  continueLabel?: string;
}) {
  if (ex.instant) return null;
  return (
    <div className="flex flex-col gap-3">
      {ex.checked ? (
        <SurfacePlate
          padding="sm"
          className={cn("flex flex-col gap-1 px-4 text-[15px]", ex.correct ? "text-learn-lip" : "text-error-lip")}
          aria-live="polite"
        >
          <p className="flex items-center gap-2 font-bold">
            {ex.correct ? <CustomGlyph name="check" size={18} /> : null}
            {ex.correct ? (headline ?? <CopyText line={LESSON_UI.correct} />) : <CopyText line={LESSON_UI.wrong} />}
          </p>
          {feedback ? <div className="text-ink-muted">{feedback}</div> : null}
        </SurfacePlate>
      ) : null}
      {children}
      <FooterAction>
        {ex.checked ? (
          <CeramicButton variant="learn" size="lg" fullWidth onClick={ex.proceed} data-qa="exercise-continue">
            {continueLabel}
            <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
              Enter
            </span>
          </CeramicButton>
        ) : (
          <CeramicButton variant="learn" size="lg" fullWidth disabled={ex.selected === null} onClick={ex.check} data-qa="exercise-check">
            Check
            <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
              Enter
            </span>
          </CeramicButton>
        )}
      </FooterAction>
    </div>
  );
}
