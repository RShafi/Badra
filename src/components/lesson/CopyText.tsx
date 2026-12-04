import { Fragment, type ReactNode } from "react";
import { ArabicText } from "@/components/ceramic";
import { resolveCopy, type CopyLine } from "@/data/copy";
import type { StepCopy } from "@/engine/lessonPlan";
import { cn } from "@/lib/cn";

/**
 * Renders a copy line (`src/data/copy.ts`): the English as plain text, each Arabic token (a vetted word, letter,
 * vowel mark or glue word) inline through ArabicText so it keeps its direction isolation and harakat room.
 */
export function CopyText({ line, className, arClassName }: { line: CopyLine; className?: string; arClassName?: string }) {
  return (
    <span className={className} data-qa="copy">
      {resolveCopy(line).map((part, i) =>
        part.lang === "ar" ? (
          <ArabicText key={i} className={cn("mx-0.5 align-middle text-[1.35em] text-ink", arClassName)}>
            {part.text}
          </ArabicText>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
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
