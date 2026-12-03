"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";

/** What every exercise reports: the implicit FSRS signal (SPEC §5 — zero self-rating buttons). */
export type ExerciseOutcome = Required<AttemptSignal> & {
  /** A multi-word step (the payoff run) also reports each word's own attempt. */
  perWord?: Partial<Record<WordId, Required<AttemptSignal>>>;
};

export interface ExerciseProps<S> {
  step: S;
  onComplete: (outcome: ExerciseOutcome) => void;
}

export type OptionState = "idle" | "selected" | "correct" | "wrong" | "dim";

interface Options {
  optionCount: number;
  correctIndex: number;
  onComplete: (outcome: ExerciseOutcome) => void;
  /** Manifest key: auto-plays once on mount (not counted); Space replays (counted). */
  audioKey?: string;
  autoPlay?: boolean;
  /** Tap = answer (Placement Gate). Auto-continues after brief feedback. */
  instant?: boolean;
  /** Overrides the default `1`–`9` = pick option mapping (e.g. the Dot-Placer's zone keys). */
  onNumberKey?: (n: number) => void;
}

const INSTANT_FEEDBACK_MS = 650;

/**
 * Shared pick → check → continue flow with the PC keyboard map (`1`–`4` pick, `Enter` check/continue,
 * `Space` replay). Latency runs from mount to the final pick before checking.
 */
export function useChoiceExercise({ optionCount, correctIndex, onComplete, audioKey, autoPlay = true, instant = false, onNumberKey }: Options) {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [replays, setReplays] = useState(0);
  const [hints, setHints] = useState(0);
  const startedAt = useRef(0);
  const pickedAt = useRef(0);
  const outcome = useRef<ExerciseOutcome | null>(null);
  const completed = useRef(false);

  useEffect(() => {
    startedAt.current = performance.now();
    if (audioKey && autoPlay) void playAudio(audioKey);
  }, [audioKey, autoPlay]);

  const finish = useCallback(() => {
    if (!outcome.current || completed.current) return;
    completed.current = true;
    onComplete(outcome.current);
  }, [onComplete]);

  const check = useCallback(
    (index: number | null = selected) => {
      if (index === null || checked) return;
      outcome.current = {
        correct: index === correctIndex,
        latencyMs: Math.round(pickedAt.current - startedAt.current),
        hintTaps: hints,
        audioReplays: replays,
      };
      setChecked(true);
      if (instant) window.setTimeout(finish, INSTANT_FEEDBACK_MS);
    },
    [selected, checked, correctIndex, hints, replays, instant, finish],
  );

  const pick = useCallback(
    (index: number) => {
      if (checked || index < 0 || index >= optionCount) return;
      pickedAt.current = performance.now();
      setSelected(index);
      if (instant) check(index);
    },
    [checked, optionCount, instant, check],
  );

  const replay = useCallback(() => {
    if (!audioKey) return;
    if (!checked) setReplays((r) => r + 1);
    void playAudio(audioKey);
  }, [audioKey, checked]);

  const hint = useCallback(() => {
    if (!checked) setHints((h) => h + 1);
  }, [checked]);

  useLessonKeys({
    onNumber: (n) => (onNumberKey ? !checked && onNumberKey(n) : pick(n - 1)),
    onEnter: () => (checked ? !instant && finish() : check()),
    onSpace: audioKey ? replay : undefined,
  });

  const optionState = (i: number): OptionState => {
    if (!checked) return selected === i ? "selected" : "idle";
    if (i === correctIndex) return "correct";
    return i === selected ? "wrong" : "dim";
  };

  return {
    selected,
    checked,
    correct: checked && selected === correctIndex,
    optionState,
    pick,
    check: () => check(),
    proceed: finish,
    replay,
    hint,
    hints,
    replays,
    instant,
  };
}

export type ChoiceExercise = ReturnType<typeof useChoiceExercise>;
