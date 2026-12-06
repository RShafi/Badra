/**
 * The lesson step queue, as pure state transitions (no React, no timers). `useStepQueue` wraps it.
 *
 * First run: steps play in order; a missed graded step is re-queued once at the end, and only the
 * FIRST attempt of each step is kept for grading, so neither a retry nor a step answered again after
 * Back can inflate FSRS.
 *
 * Replay (a lesson already completed): navigation is free. Back works from the second step on, Next
 * works on every step (on the last it reads “Finish” and ends the replay), and exercises stay fully playable, but nothing is graded: no
 * outcome is kept, nothing is re-queued, and the runner commits nothing when the replay ends (no
 * completion, no Ink, no FSRS review).
 */
import { isGradedStep, type LessonStep } from "./lessonPlan";

export interface QueueItem {
  step: LessonStep;
  /** A gentle second try at the end of the lesson (first run only). */
  retry: boolean;
  /** Unique render key (a re-queued step remounts fresh). */
  key: string;
}

/** What the queue needs from an exercise's result. */
export interface QueueOutcome {
  correct: boolean;
}

export interface StepQueueState<O extends QueueOutcome = QueueOutcome> {
  items: readonly QueueItem[];
  index: number;
  /** First attempt per step id (always empty in a replay). */
  firstOutcomes: ReadonlyMap<string, O>;
  replay: boolean;
}

export function createStepQueue<O extends QueueOutcome>(steps: readonly LessonStep[], options: { replay?: boolean } = {}): StepQueueState<O> {
  return { items: steps.map((step) => ({ step, retry: false, key: step.id })), index: 0, firstOutcomes: new Map(), replay: options.replay ?? false };
}

export const queueDone = (q: StepQueueState<QueueOutcome>) => q.index >= q.items.length;
export const queueCurrent = (q: StepQueueState<QueueOutcome>): QueueItem | null => q.items[q.index] ?? null;

/** Back: any step after the first, until the lesson ends. */
export const queueCanGoBack = (q: StepQueueState<QueueOutcome>) => q.index > 0 && !queueDone(q);

/** Next without answering: replay only, on every step. On the last step it reads “Finish” and ends the replay. */
export const queueCanGoNext = (q: StepQueueState<QueueOutcome>) => q.replay && q.index < q.items.length;

/** The current step is the last one, so Next finishes the run. */
export const queueOnLastStep = (q: StepQueueState<QueueOutcome>) => q.items.length > 0 && q.index === q.items.length - 1;

/** The current step is finished (`outcome` null for a teach step or the ungraded guess). */
export function queueComplete<O extends QueueOutcome>(q: StepQueueState<O>, outcome: O | null): StepQueueState<O> {
  const item = q.items[q.index];
  if (!item) return q;
  if (q.replay || !outcome) return { ...q, index: q.index + 1 };
  const firstOutcomes = item.retry || q.firstOutcomes.has(item.step.id) ? q.firstOutcomes : new Map(q.firstOutcomes).set(item.step.id, outcome);
  const retryKey = `${item.step.id}:retry`;
  const requeue = !outcome.correct && !item.retry && isGradedStep(item.step) && !q.items.some((i) => i.key === retryKey);
  const items = requeue ? [...q.items, { step: item.step, retry: true, key: retryKey }] : q.items;
  return { ...q, items, firstOutcomes, index: q.index + 1 };
}

export function queueBack<O extends QueueOutcome>(q: StepQueueState<O>): StepQueueState<O> {
  return queueCanGoBack(q) ? { ...q, index: q.index - 1 } : q;
}

export function queueNext<O extends QueueOutcome>(q: StepQueueState<O>): StepQueueState<O> {
  return queueCanGoNext(q) ? { ...q, index: q.index + 1 } : q;
}

/**
 * Dev Mode step jumper: go straight to step `index` (0-based). Free-navigation runs only (a replay or a Dev
 * Mode preview, both ungraded), and only while the run is still going; out-of-range targets are ignored.
 */
export function queueJump<O extends QueueOutcome>(q: StepQueueState<O>, index: number): StepQueueState<O> {
  if (!q.replay || queueDone(q) || !Number.isInteger(index) || index < 0 || index >= q.items.length) return q;
  return { ...q, index };
}

/** Whether finishing this run saves anything (completion, Ink, FSRS). A replay never does. */
export const queueCommitsProgress = (q: StepQueueState<QueueOutcome>) => !q.replay;
