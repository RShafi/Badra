"use client";

import { useEffect, useRef, useState } from "react";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import type { ExerciseOutcome } from "./useChoiceExercise";

/** Event-time clock (only ever called from handlers and effects). */
const clock = () => performance.now();

/**
 * Tap-in-order flow shared by the RTL Word Builder and the root-slot Forge (SPEC §10A).
 * A tile is accepted only if it is the next one in `expected`; a wrong tap bounces and counts as a
 * mistake (so the step is graded `correct` only with zero mistakes). `Hint` places the next tile and
 * counts as a hint tap. Keys: `1`–`9` tap tray tiles, `Space` replays audio, `Enter` continues.
 */
export function useTapSequence({
  tiles,
  expected,
  onComplete,
  audioKey,
}: {
  tiles: readonly string[];
  expected: readonly string[];
  onComplete: (outcome: ExerciseOutcome) => void;
  audioKey?: string;
}) {
  const [placed, setPlaced] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [hints, setHints] = useState(0);
  const [replays, setReplays] = useState(0);
  const [bounce, setBounce] = useState<{ index: number; n: number } | null>(null);
  const [missSlot, setMissSlot] = useState<number | null>(null);
  const startedAt = useRef(0);
  const doneAt = useRef(0);
  const completed = useRef(false);

  useEffect(() => {
    startedAt.current = clock();
  }, []);

  const done = placed.length === expected.length;

  const tap = (index: number) => {
    if (done || index < 0 || index >= tiles.length || placed.includes(index)) return;
    if (tiles[index] === expected[placed.length]) {
      const next = [...placed, index];
      if (next.length === expected.length) doneAt.current = clock();
      setPlaced(next);
    } else {
      // Remember which slot the miss was for, so the builder can give a clue for that slot right away.
      setMissSlot(placed.length);
      setMistakes((m) => m + 1);
      setBounce((b) => ({ index, n: (b?.n ?? 0) + 1 }));
    }
  };

  const hint = () => {
    if (done) return;
    const index = tiles.findIndex((t, i) => !placed.includes(i) && t === expected[placed.length]);
    if (index < 0) return;
    setHints((h) => h + 1);
    tap(index);
  };

  const replay = () => {
    if (!audioKey) return;
    if (!done) setReplays((r) => r + 1);
    void playAudio(audioKey);
  };

  const proceed = () => {
    if (!done || completed.current) return;
    completed.current = true;
    onComplete({
      correct: mistakes === 0,
      latencyMs: Math.round(doneAt.current - startedAt.current),
      hintTaps: hints,
      audioReplays: replays,
    });
  };

  useLessonKeys({ onNumber: (n) => tap(n - 1), onEnter: proceed, onSpace: audioKey ? replay : undefined });

  /** The slot (0 = rightmost) the last wrong tap was for, while that slot is still empty. */
  const missedSlot = missSlot !== null && missSlot === placed.length && !done ? missSlot : null;

  return { placed, mistakes, hints, bounce, done, missedSlot, tap, hint, replay, proceed };
}
