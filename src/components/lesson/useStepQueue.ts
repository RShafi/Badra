"use client";

import { useCallback, useState } from "react";
import type { LessonStep } from "@/engine/lessonPlan";
import {
  createStepQueue,
  queueBack,
  queueCanGoBack,
  queueCanGoNext,
  queueComplete,
  queueCurrent,
  queueDone,
  queueJump,
  queueNext,
  queueOnLastStep,
  type QueueItem,
  type StepQueueState,
} from "@/engine/stepQueue";
import type { ExerciseOutcome } from "./exercises/useChoiceExercise";

export type { QueueItem };

/**
 * React wrapper around the pure step queue (`src/engine/stepQueue.ts`). First run: a missed graded step
 * is re-queued once and only the first attempt of each step is kept, so FSRS is never inflated. Replay:
 * free Back / Next (and, in Dev Mode, the step jumper), nothing graded or re-queued. A step reached again by
 * Back, Next or a jump remounts fresh.
 */
export function useStepQueue(steps: readonly LessonStep[], options: { replay?: boolean } = {}) {
  const [state, setState] = useState<StepQueueState<ExerciseOutcome>>(() => createStepQueue<ExerciseOutcome>(steps, options));

  const complete = useCallback((outcome: ExerciseOutcome | null) => setState((q) => queueComplete(q, outcome)), []);
  /** Completes the step only if it is still the current one (a step gliding out can never complete its successor). */
  const completeStep = useCallback(
    (key: string, outcome: ExerciseOutcome | null) => setState((q) => (queueCurrent(q)?.key === key ? queueComplete(q, outcome) : q)),
    [],
  );
  const back = useCallback(() => setState((q) => queueBack(q)), []);
  const next = useCallback(() => setState((q) => queueNext(q)), []);
  const jump = useCallback((index: number) => setState((q) => queueJump(q, index)), []);

  return {
    current: queueCurrent(state),
    index: state.index,
    total: state.items.length,
    done: queueDone(state),
    replay: state.replay,
    firstOutcomes: state.firstOutcomes,
    complete,
    completeStep,
    back,
    next,
    jump,
    canGoBack: queueCanGoBack(state),
    canGoNext: queueCanGoNext(state),
    onLastStep: queueOnLastStep(state),
  };
}
