"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArabicSegments, ArabicText, CeramicButton, CustomGlyph, ROLE_TONE, SurfacePlate } from "@/components/ceramic";
import { getWordClusterRoles } from "@/engine/arabicUtils";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { RoleKey } from "@/components/ui/RoleKey";
import { FooterAction } from "../LessonFooter";
import { ListenButton } from "./ExerciseParts";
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
};

/**
 * `root_spotter` (SPEC §5): tap the 3 root letters inside a joined word. Reused by the Sprint 3
 * BossSealModal, so it takes a plain word + root letters rather than a lesson step.
 * Keys: `1`–`9` toggle letters (right to left), `Enter` checks / continues.
 */
export function RootSpotter({ word, rootLetters, onComplete, eyebrow = "Root spotter", title, reveal, feedback, continueLabel = "Continue", audioKey, template }: RootSpotterProps) {
  // The shared role rule (root / pattern / الـ prefix); roots stay ink until the learner checks.
  const segments = getWordClusterRoles(word, rootLetters, { template }).map((c) => ({ text: c.text, role: c.role, isRoot: c.role === "root" }));
  const rootIdx = segments.flatMap((s, i) => (s.isRoot ? [i] : []));
  const [picked, setPicked] = useState<number[]>([]);
  const [hinted, setHinted] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const startedAt = useRef(0);
  const pickedAt = useRef(0);
  const outcome = useRef<ExerciseOutcome | null>(null);

  useEffect(() => {
    startedAt.current = clock();
  }, []);

  const toggle = (i: number) => {
    if (checked || i < 0 || i >= segments.length || hinted.includes(i)) return;
    pickedAt.current = clock();
    // The tray holds the root's letter count, hinted letters included.
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length + hinted.length < rootLetters.length ? [...p, i] : p));
  };

  const selected = [...new Set([...picked, ...hinted])];
  const ready = selected.length === rootLetters.length;
  const correct = ready && rootIdx.every((i) => selected.includes(i));

  const check = () => {
    if (!ready || checked) return;
    outcome.current = { correct, latencyMs: Math.round(pickedAt.current - startedAt.current), hintTaps: hinted.length, audioReplays: 0 };
    setChecked(true);
  };
  const proceed = () => outcome.current && onComplete(outcome.current);

  const hint = () => {
    if (checked) return;
    const next = rootIdx.find((i) => !hinted.includes(i) && !picked.includes(i));
    if (next === undefined) return;
    // A full tray makes room for the hinted letter by dropping the latest wrong pick, so Check stays reachable.
    setPicked((p) => {
      let room = p;
      while (room.length + hinted.length + 1 > rootLetters.length && room.length > 0) {
        const drop = [...room].reverse().find((x) => !rootIdx.includes(x)) ?? room[room.length - 1];
        room = room.filter((x) => x !== drop);
      }
      return room;
    });
    setHinted((h) => [...h, next]);
  };

  const hear = audioKey ? () => void playAudio(audioKey) : undefined;
  useLessonKeys({ onNumber: (n) => toggle(n - 1), onEnter: () => (checked ? proceed() : check()), onSpace: hear });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-sm font-semibold text-ink-muted">{eyebrow}</p>
        <h2 className="text-xl font-extrabold text-ink lg:text-2xl">{title ?? "Tap the 3 root letters"}</h2>
      </div>

      {hear ? <ListenButton onClick={hear} label="Hear the word" /> : null}

      <div className="flex justify-center">
        <ArabicSegments className="text-[60px] text-ink" segments={segments.map((s, i) => {
            // Before checking: the learner's picks in the root color. After: every role in its own color.
            const tone = checked ? ROLE_TONE[s.role] : selected.includes(i) ? ROLE_TONE.root : undefined;
            return { text: s.text, marked: Boolean(tone), tone, role: checked ? s.role : undefined };
          })} />
      </div>
      {/* After Check the word shows both colors (root gold, pattern green), so the micro-key explains them. */}
      {checked && segments.some((s) => s.role === "pattern") ? <RoleKey /> : null}

      <div dir="rtl" className="flex flex-wrap justify-center gap-2" role="group" aria-label="Letters">
        {segments.map((s, i) => {
          const on = selected.includes(i);
          const state = checked ? (s.isRoot ? "correct" : on ? "wrong" : "dim") : on ? "selected" : "idle";
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <CeramicButton
                variant="neutral"
                aria-pressed={on}
                aria-label={`Letter ${i + 1}`}
                data-state={state}
                onClick={() => toggle(i)}
                className={cn(
                  "h-[72px] w-16 px-0",
                  state === "selected" && "translate-y-[2px] bg-surface shadow-[0_1px_0_var(--ink)]",
                  state === "correct" && "bg-[color-mix(in_srgb,var(--learn)_14%,var(--surface-elevated))]",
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

      {checked ? (
        <SurfacePlate padding="sm" className={cn("px-4 text-[15px] font-bold", correct ? "text-learn-lip" : "text-error-lip")} aria-live="polite">
          <span className="flex flex-wrap items-center gap-2">
            {correct ? <CustomGlyph name="check" size={18} /> : null}
            {correct ? "Root found:" : "Not quite. The root is"}
            <ArabicText variant="calligraphy" className="text-xl text-gold-lip">
              {rootLetters.join("-")}
            </ArabicText>
          </span>
          {(feedback ? feedback(correct) : reveal) ? <span className="mt-1 block font-normal text-ink-muted">{feedback ? feedback(correct) : reveal}</span> : null}
        </SurfacePlate>
      ) : null}

      {!checked ? (
        <div className="flex justify-center">
          <CeramicButton variant="neutral" size="md" onClick={hint} disabled={hinted.length >= rootLetters.length - 1}>
            Hint
          </CeramicButton>
        </div>
      ) : null}
      <FooterAction>
        <CeramicButton variant="learn" size="lg" fullWidth disabled={!checked && !ready} onClick={checked ? proceed : check} data-qa="root-spot-check">
          {checked ? continueLabel : `Check (${selected.length}/${rootLetters.length})`}
        </CeramicButton>
      </FooterAction>
    </div>
  );
}
