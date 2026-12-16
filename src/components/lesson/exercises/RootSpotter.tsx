"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArabicSegments, ArabicText, CeramicButton, CustomGlyph, ROLE_TONE } from "@/components/ceramic";
import { getWordClusterRoles } from "@/engine/arabicUtils";
import { rootSpotHint, rootSpotResult, rootSpotSelected, rootSpotToggle, type RootSpotState } from "@/engine/rootSpot";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { RoleKey } from "@/components/ui/RoleKey";
import { fillTemplate, tok } from "@/data/copy";
import { PROMPT_TEMPLATES } from "@/data/promptTemplates";
import type { RootId } from "@/data/types";
import { CopyText, isGuidedFeedback } from "../CopyText";
import { FooterAction, FooterFeedback } from "../LessonFooter";
import { FeedbackLines, ListenButton } from "./ExerciseParts";
import type { ExerciseOutcome } from "./useChoiceExercise";

/** Event-time clock (only ever called from click / key handlers and effects). */
const clock = () => performance.now();

type RootSpotterProps = {
  /** Vetted voweled word. */
  word: string;
  /** The word's 3 root letters (from ROOTS). */
  rootLetters: readonly string[];
  onComplete: (outcome: ExerciseOutcome) => void;
  eyebrow?: string;
  title?: ReactNode;
  /** Shown under the result after checking (guided lessons). */
  reveal?: ReactNode;
  /** Guided feedback after checking, right or wrong (replaces `reveal`; lessons pass `guidedFeedback`). */
  feedback?: (correct: boolean) => ReactNode;
  /** Label for the final button (e.g. "Break the Seal" in BossSealModal). */
  continueLabel?: string;
  /** The word's clip: adds a tap-to-hear button (`Space` plays it too). Nothing plays on its own. */
  audioKey?: string;
  /** The word's vetted pattern template: root letters come from its ف / ع / ل slots (semantic roles). */
  template?: string;
  /** The vetted root: the result line names it with a `{root:id}` popover (lessons always pass it). */
  rootId?: RootId;
};

/**
 * `root_spotter` (SPEC §5): tap the 3 root letters inside a joined word. Reused by the Sprint 3
 * BossSealModal, so it takes a plain word + root letters rather than a lesson step.
 * Keys: `1`–`9` toggle letters (right to left), `Enter` checks / continues.
 */
export function RootSpotter({ word, rootLetters, onComplete, eyebrow = UI_COPY.spot.rootEyebrow, title, reveal, feedback, continueLabel = UI_COPY.common.continue, audioKey, template, rootId }: RootSpotterProps) {
  // The shared role rule (root / pattern / الـ prefix); roots stay ink until the learner checks.
  const segments = getWordClusterRoles(word, rootLetters, { template }).map((c) => ({ text: c.text, role: c.role, isRoot: c.role === "root" }));
  const rootIdx = segments.flatMap((s, i) => (s.isRoot ? [i] : []));
  const tight = segments.length > 5;
  // Picks, hints and the check all work on base-letter cluster indices (`rootSpot.ts`), never on letter
  // equality, so a repeated letter (the pattern مَـ and the root م of مَعْلُوم) is graded by its position.
  const [tray, setTray] = useState<RootSpotState>({ picked: [], hinted: [] });
  const [checked, setChecked] = useState(false);
  const startedAt = useRef(0);
  const pickedAt = useRef(0);
  const outcome = useRef<ExerciseOutcome | null>(null);
  const size = rootLetters.length;

  useEffect(() => {
    startedAt.current = clock();
  }, []);

  const toggle = (i: number) => {
    if (checked || i < 0 || i >= segments.length) return;
    pickedAt.current = clock();
    // The tray holds the root's letter count, hinted letters included.
    setTray((t) => rootSpotToggle(t, i, size));
  };

  const { hinted } = tray;
  const selected = rootSpotSelected(tray);
  const { ready, correct } = rootSpotResult(tray, rootIdx, size);

  const check = () => {
    if (!ready || checked) return;
    outcome.current = { correct, latencyMs: Math.round(pickedAt.current - startedAt.current), hintTaps: hinted.length, audioReplays: 0 };
    setChecked(true);
  };
  const proceed = () => outcome.current && onComplete(outcome.current);

  const hint = () => {
    if (checked) return;
    // A full tray makes room for the hinted letter by dropping the latest wrong pick, so Check stays reachable.
    setTray((t) => rootSpotHint(t, rootIdx, size));
  };

  const hear = audioKey ? () => void playAudio(audioKey) : undefined;
  useLessonKeys({ onNumber: (n) => toggle(n - 1), onEnter: () => (checked ? proceed() : check()), onSpace: hear });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-sm font-semibold text-ink-muted">{eyebrow}</p>
        <h2 className="text-xl font-extrabold text-ink lg:text-2xl">{title ?? UI_COPY.spot.tapRoot}</h2>
      </div>

      {hear ? <ListenButton onClick={hear} label={UI_COPY.common.hearTheWord} /> : null}

      <div className="flex justify-center">
        <ArabicSegments className="text-[60px] text-ink" segments={segments.map((s, i) => {
            // Before checking, each pick (and a hinted letter) turns gold inside the word the moment its tile is
            // tapped, and back to ink when it is tapped again: the word mirrors the tray. After: every role in its
            // own color (root gold, pattern green, الـ ink), so a wrong pick drops back to its real role.
            const tone = checked ? ROLE_TONE[s.role] : selected.includes(i) ? ROLE_TONE.root : undefined;
            return { text: s.text, marked: Boolean(tone), tone, role: checked ? s.role : undefined };
          })} />
      </div>
      {/* After Check the word shows both colors (root gold, pattern green), so the micro-key explains them. */}
      {checked && segments.some((s) => s.role === "pattern") ? <RoleKey /> : null}

      {/* A word longer than 5 letters (النَّاظِر: الـ + 4) gets narrower tiles on phones, so one row still fits 390px. */}
      <div dir="rtl" className={cn("flex flex-wrap justify-center", tight ? "gap-1.5 lg:gap-2" : "gap-2")} role="group" aria-label={UI_COPY.common.letters}>
        {segments.map((s, i) => {
          const on = selected.includes(i);
          const state = checked ? (s.isRoot ? "correct" : on ? "wrong" : "dim") : on ? "selected" : "idle";
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <CeramicButton
                variant="neutral"
                aria-pressed={on}
                aria-label={uiText(UI_COPY.common.letterN, { n: i + 1 })}
                data-state={state}
                onClick={() => toggle(i)}
                className={cn(
                  "h-[72px] px-0",
                  tight ? "w-[52px] lg:w-16" : "w-16",
                  // A pick shows at once: a gold edge, a warm gold tint and a soft gold ring on the tile (its own letter
                  // stays ink), and the same letter turns gold in the word above.
                  state === "selected" && "-translate-y-0.5 border-2 border-gold! bg-gold-tint! ring-4 ring-gold/25 shadow-[var(--raise-sh)]",
                  state === "correct" && "border-ink! bg-surface-hover",
                  state === "wrong" && "bg-[color-mix(in_srgb,var(--error)_14%,var(--surface-elevated))]",
                  state === "dim" && "opacity-55",
                  hinted.includes(i) && !checked && "text-gold-lip",
                )}
              >
                <ArabicText variant="calligraphy" className="text-[32px]">
                  {s.text}
                </ArabicText>
              </CeramicButton>
              <span aria-hidden className="hidden text-xs font-bold text-ink-muted lg:block">
                {i + 1}
              </span>
            </div>
          );
        })}
      </div>

      {checked && isGuidedFeedback(feedback?.(correct)) ? (
        // The lesson's own feedback (it names the root itself) replaces the generic root line.
        <FooterFeedback correct={correct}>
          <FeedbackLines correct={correct} feedback={feedback!(correct)} />
        </FooterFeedback>
      ) : checked ? (
        <FooterFeedback correct={correct} className="font-bold">
          <span className="flex flex-wrap items-center gap-2">
            {correct ? <CustomGlyph name="check" size={18} /> : null}
            {rootId ? (
              <CopyText line={fillTemplate(correct ? PROMPT_TEMPLATES.root_found : PROMPT_TEMPLATES.root_missed, { root: tok.root(rootId) })} />
            ) : (
              <>
                {correct ? UI_COPY.spot.rootFound : UI_COPY.spot.rootIs}
                <ArabicText variant="calligraphy" className="text-xl text-gold-lip">
                  {rootLetters.join("-")}
                </ArabicText>
              </>
            )}
          </span>
          {(feedback ? feedback(correct) : reveal) ? <span className="mt-1 block font-normal text-ink-muted">{feedback ? feedback(correct) : reveal}</span> : null}
        </FooterFeedback>
      ) : null}

      {!checked ? (
        <div className="flex justify-center">
          <CeramicButton variant="neutral" size="md" onClick={hint} disabled={hinted.length >= rootLetters.length - 1}>
            {UI_COPY.common.hint}
          </CeramicButton>
        </div>
      ) : null}
      <FooterAction>
        <CeramicButton variant="learn" size="lg" fullWidth disabled={!checked && !ready} onClick={checked ? proceed : check} data-qa="root-spot-check">
          {checked ? continueLabel : uiText(UI_COPY.common.checkCount, { picked: selected.length, need: rootLetters.length })}
        </CeramicButton>
      </FooterAction>
    </div>
  );
}
