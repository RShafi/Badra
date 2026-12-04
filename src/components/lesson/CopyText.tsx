import type { ReactNode } from "react";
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
 * Guided feedback after Check: `onCorrect` when right, `wrongHint` when wrong, then `reveal` either way.
 * Returns `undefined` when the step has none, so the component's own explanation shows.
 */
export function guidedFeedback(copy: StepCopy | undefined, correct: boolean): ReactNode | undefined {
  const lines = [correct ? copy?.onCorrect : copy?.wrongHint, copy?.reveal].filter((l): l is CopyLine => Boolean(l));
  if (lines.length === 0) return undefined;
  return (
    <span className="flex flex-col gap-1" data-qa="guided-feedback">
      {lines.map((line) => (
        <CopyText key={line} line={line} />
      ))}
    </span>
  );
}
