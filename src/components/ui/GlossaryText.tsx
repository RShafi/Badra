import { Fragment } from "react";
import { ArabicText } from "@/components/ceramic";
import { resolveCopy, type CopyLine } from "@/data/copy";
import { cn } from "@/lib/cn";
import { GlossaryTerm } from "./GlossaryTerm";

/**
 * Renders a copy line inline: the English as plain text, each Arabic token (a vetted word, letter, vowel
 * mark or glue word) through ArabicText so it keeps its direction isolation and harakat room, and each
 * glossary token (`{fatha}`, `{root|roots}`) as a dotted-underline `GlossaryTerm` that opens its entry.
 */
export function GlossaryText({ line, arClassName }: { line: CopyLine; arClassName?: string }) {
  return (
    <>
      {resolveCopy(line).map((part, i) => {
        if (part.lang === "ar") {
          return (
            <ArabicText key={i} className={cn("mx-0.5 align-middle text-[1.35em] text-ink", arClassName)}>
              {part.text}
            </ArabicText>
          );
        }
        if (part.lang === "term") return <GlossaryTerm key={i} termId={part.termId} label={part.text} />;
        return <Fragment key={i}>{part.text}</Fragment>;
      })}
    </>
  );
}
