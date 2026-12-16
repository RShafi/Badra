import { isValidElement, type ReactNode } from "react";
import { GlossaryText } from "@/components/ui/GlossaryText";
import type { CopyLine } from "@/data/copy";
import type { StepCopy } from "@/engine/lessonPlan";

/**
 * Renders a copy line (`src/data/copy.ts`) through `GlossaryText`: plain English, each Arabic token inline
 * through ArabicText (direction isolation, harakat room), each glossary term as a dotted-underline popover.
 */
export function CopyText({ line, className, arClassName }: { line: CopyLine; className?: string; arClassName?: string }) {
  return (
    <span className={className} data-qa="copy">
      <GlossaryText line={line} arClassName={arClassName} />
    </span>
  );
}

/** A guided step's prompt as an exercise title (sentence-sized type), or the component's default. */
export function promptTitle(copy: StepCopy | undefined, fallback: ReactNode): ReactNode {
  return copy?.prompt ? <CopyText line={copy.prompt} className="block text-[17px] leading-relaxed font-bold lg:text-lg" /> : fallback;
}

/**
 * Asymmetric feedback: a short `onCorrect` (“Nice!”, “Spot on!”, at most 3 words) is a punchy headline that
 * replaces the generic one on a mechanical drill; a longer one is a one-line “why” under the headline.
 */
export const isPunchyLine = (line: CopyLine) => line.trim().split(/\s+/).length <= 3;

/** The punchy `onCorrect` headline after a right answer, if the step has one. */
export function guidedHeadline(copy: StepCopy | undefined, correct: boolean): ReactNode | undefined {
  return correct && copy?.onCorrect && isPunchyLine(copy.onCorrect) ? <CopyText line={copy.onCorrect} /> : undefined;
}

/**
 * Guided feedback after Check: the “why” `onCorrect` when right (a punchy one is the headline instead,
 * `guidedHeadline`), `wrongHint` when wrong, then `reveal` either way. Returns `undefined` when the step
 * has none, so the component's own explanation shows.
 */
export function guidedFeedback(copy: StepCopy | undefined, correct: boolean): ReactNode | undefined {
  const why = copy?.onCorrect && !isPunchyLine(copy.onCorrect) ? copy.onCorrect : undefined;
  const lines = [correct ? why : copy?.wrongHint, copy?.reveal].filter((l): l is CopyLine => Boolean(l));
  if (lines.length === 0) return undefined;
  return <GuidedLines lines={lines} />;
}

/** The step's own feedback lines (`guidedFeedback`). */
function GuidedLines({ lines }: { lines: readonly CopyLine[] }) {
  return (
    <span className="flex flex-col gap-1" data-qa="guided-feedback">
      {lines.map((line) => (
        <CopyText key={line} line={line} />
      ))}
    </span>
  );
}

/** True when `node` is a step's own feedback (`guidedFeedback`), which then replaces the generic right / wrong line. */
export const isGuidedFeedback = (node: ReactNode): boolean => isValidElement(node) && node.type === GuidedLines;
