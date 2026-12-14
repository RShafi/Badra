import { Fragment } from "react";
import { ArabicText } from "@/components/ceramic";
import { resolveCopy, type CopyLine } from "@/data/copy";
import { cn } from "@/lib/cn";
import { GlossaryTerm } from "./GlossaryTerm";
import { RootRef } from "./RootRef";
import { WordRef } from "./WordRef";

/**
 * Renders a copy line inline: the English as plain text, each Arabic token (a vetted word, letter, vowel
 * mark or glue word) through ArabicText so it keeps its direction isolation and harakat room, and each
 * glossary token (`{fatha}`, `{root|roots}`) as a dotted-underline `GlossaryTerm` that opens its entry,
 * each `{wordref:id}` as a whole-word `WordRef` popover (meaning, clip, letter strip), and each
 * `{root:id}` as a `RootRef` popover (root letters, core meaning, the root's words taught so far).
 */
export function GlossaryText({ line, arClassName }: { line: CopyLine; arClassName?: string }) {
  return (
    <>
      {resolveCopy(line).map((part, i) => {
        if (part.lang === "ar" && part.wordRef) return <WordRef key={i} wordId={part.wordRef} form={part.wordForm} text={part.text} arClassName={arClassName} />;
        if (part.lang === "ar" && part.rootRef) return <RootRef key={i} rootId={part.rootRef} text={part.text} arClassName={arClassName} />;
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
