"use client";

import { useCallback, useState } from "react";
import { isGradedStep, type LessonStep } from "@/engine/lessonPlan";
import type { ExerciseOutcome } from "./exercises/useChoiceExercise";

export interface QueueItem {
  step: LessonStep;
  /** A gentle second try at the end of the sprint (SPEC §5: missed items re-queue softly). */
  retry: boolean;
  /** Unique render key (a re-queued step remounts fresh). */
  key: string;
}

/**
 * Runs steps in order. A missed graded step is re-queued once at the end; only the FIRST attempt of
 * each step is kept for grading, so the retry never inflates FSRS.
 *
 * `back()` steps to the previous item, which remounts fresh (its render key changes). Answering a step
 * again after stepping back never overwrites its first attempt and never queues a second retry, so
 * FSRS grades and completion are counted once.
 */
export function useStepQueue(steps: readonly LessonStep[]) {
  const [queue, setQueue] = useState<QueueItem[]>(() => steps.map((step) => ({ step, retry: false, key: step.id })));
  const [index, setIndex] = useState(0);
  const [firstOutcomes, setFirstOutcomes] = useState<ReadonlyMap<string, ExerciseOutcome>>(() => new Map());

  const current = queue[index] ?? null;

  const complete = useCallback(
    (outcome: ExerciseOutcome | null) => {
      const item = queue[index];
      if (!item) return;
      if (outcome && !item.retry) setFirstOutcomes((m) => (m.has(item.step.id) ? m : new Map(m).set(item.step.id, outcome)));
      const retryKey = `${item.step.id}:retry`;
      if (outcome && !outcome.correct && !item.retry && isGradedStep(item.step) && !queue.some((q) => q.key === retryKey)) {
        setQueue((q) => [...q, { step: item.step, retry: true, key: retryKey }]);
      }
      setIndex((i) => i + 1);
    },
    [queue, index],
  );

  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  return {
    current,
    index,
    total: queue.length,
    done: index >= queue.length,
    firstOutcomes,
    complete,
    back,
    canGoBack: index > 0 && index < queue.length,
  };
}
