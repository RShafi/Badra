"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WordId } from "@/data/types";
import type { AttemptSignal } from "@/engine/fsrsEngine";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { useBadraStore } from "@/store/useBadraStore";

/** What every exercise reports: the implicit FSRS signal (SPEC §5 — zero self-rating buttons). */
export type ExerciseOutcome = Required<AttemptSignal> & {
  /** A multi-word step (the payoff run) also reports each word's own attempt. */
  perWord?: Partial<Record<WordId, Required<AttemptSignal>>>;
  /** Times the Root lens was turned on before answering (a Daily Warm-Up Meaning Recall). */
  rootLens?: number;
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
  /**
   * Manifest key, played only on tap (the speaker button, or Space). v0.1.8: no audio starts on its own,
   * so the first play is never counted as a replay.
   */
  audioKey?: string;
  /**
   * A listening drill (the audio is the question). With Settings › "Auto-play listening drills" on, its
   * clip plays once on entry; otherwise it waits for the Play audio button.
   */
  drill?: boolean;
  /** Tap = answer (Placement Gate). Auto-continues after brief feedback. */
  instant?: boolean;
  /** Overrides the default `1`–`9` = pick option mapping (e.g. the Dot-Placer's zone keys). */
  onNumberKey?: (n: number) => void;
  /** Runs inside the Check tap (button or Enter), e.g. to play the finished word on a right answer. */
  onChecked?: (correct: boolean) => void;
  /** A listening round that can't be answered blind: Check stays off until the clip has played once (the payoff run). */
  requirePlay?: boolean;
}

const INSTANT_FEEDBACK_MS = 650;

/**
 * Shared pick → check → continue flow with the PC keyboard map (`1`–`4` pick, `Enter` check/continue,
 * `Space` play). Latency runs from the first play (or from mount, when nothing has played yet) to the
 * final pick before checking.
 */
export function useChoiceExercise({ optionCount, correctIndex, onComplete, audioKey, drill = false, instant = false, onNumberKey, onChecked, requirePlay = false }: Options) {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [replays, setReplays] = useState(0);
  const [hints, setHints] = useState(0);
  const [played, setPlayed] = useState(false);
  const startedAt = useRef(0);
  const pickedAt = useRef(0);
  const outcome = useRef<ExerciseOutcome | null>(null);
  const completed = useRef(false);

  useEffect(() => {
    startedAt.current = performance.now();
    // Only when the learner turned it on in Settings (read once, on entry).
    if (audioKey && drill && useBadraStore.getState().autoPlayDrills) {
      queueMicrotask(() => setPlayed(true));
      void playAudio(audioKey);
    }
  }, [audioKey, drill]);

  const finish = useCallback(() => {
    if (!outcome.current || completed.current) return;
    completed.current = true;
    onComplete(outcome.current);
  }, [onComplete]);

  const check = useCallback(
    (index: number | null = selected) => {
      if (index === null || checked || (requirePlay && !played)) return;
      outcome.current = {
        correct: index === correctIndex,
        latencyMs: Math.max(0, Math.round(pickedAt.current - startedAt.current)),
        hintTaps: hints,
        audioReplays: replays,
      };
      setChecked(true);
      onChecked?.(index === correctIndex);
      if (instant) window.setTimeout(finish, INSTANT_FEEDBACK_MS);
    },
    [selected, checked, correctIndex, hints, replays, instant, finish, onChecked, requirePlay, played],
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

  /** Plays the clip. The first play starts the latency clock (if nothing is picked yet); later plays count as replays. */
  const replay = useCallback(() => {
    if (!audioKey) return;
    if (!played) {
      setPlayed(true);
      if (pickedAt.current === 0) startedAt.current = performance.now();
    } else if (!checked) {
      setReplays((r) => r + 1);
    }
    void playAudio(audioKey);
  }, [audioKey, checked, played]);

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
    /** The clip has played at least once (the Play button then reads "Play again"). */
    played,
    /** Check waits for the first play (`requirePlay`). */
    needsPlay: requirePlay && !played,
  };
}

export type ChoiceExercise = ReturnType<typeof useChoiceExercise>;
