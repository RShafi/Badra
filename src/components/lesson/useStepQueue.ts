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
      if (outcome && !item.retry) setFirstOutcomes((m) => new Map(m).set(item.step.id, outcome));
      if (outcome && !outcome.correct && !item.retry && isGradedStep(item.step)) {
        setQueue((q) => [...q, { step: item.step, retry: true, key: `${item.step.id}:retry` }]);
      }
      setIndex((i) => i + 1);
    },
    [queue, index],
  );

  return {
    current,
    index,
    total: queue.length,
    done: index >= queue.length,
    firstOutcomes,
    complete,
  };
}
