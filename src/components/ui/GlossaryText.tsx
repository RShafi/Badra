import { Fragment, type ReactNode } from "react";
import { ArabicText } from "@/components/ceramic";
import { resolveCopy, type CopyLine, type CopyPart } from "@/data/copy";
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
 * Arabic tokens separated only by spaces (`{wordref:dakhala} {definiteref:daris}`) form one right-to-left run, so a
 * quoted Arabic phrase reads in Arabic order (its first word rightmost) inside an English line. A glossary term named
 * by its own Arabic (`{mina} {definiteref:maktaba}`) joins the run like any Arabic token. Every Arabic run, and every
 * lone Arabic token (a word or root popover, a letter, a mark), sits in its own `<bdi dir="rtl">`, so the English
 * around it (a full stop, a comma, the next word) never reorders, whatever the line's own direction.
 */
export function GlossaryText({ line, arClassName }: { line: CopyLine; arClassName?: string }) {
  const parts = resolveCopy(line);
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    // The longest run ar (space ar)* starting here.
    let end = i;
    while (isArabic(parts[i]) && parts[end + 1]?.lang === "en" && parts[end + 1].text.trim() === "" && isArabic(parts[end + 2])) end += 2;
    if (end > i) {
      out.push(
        // A quoted phrase never breaks across lines (its words would read out of order on the next line).
        <bdi key={i} dir="rtl" className="whitespace-nowrap [unicode-bidi:isolate]" data-qa="arabic-run">
          {parts.slice(i, end + 1).map((part, j) => renderPart(part, i + j, arClassName))}
        </bdi>,
      );
      i = end;
    } else if (isArabic(parts[i])) {
      out.push(
        <bdi key={i} dir="rtl" className="[unicode-bidi:isolate]" data-qa="arabic-isolate">
          {renderPart(parts[i], i, arClassName)}
        </bdi>,
      );
    } else out.push(renderPart(parts[i], i, arClassName));
  }
  return <>{out}</>;
}

const ARABIC = /[\u0600-\u06FF]/u;
/** Vetted Arabic, or a glossary term whose label is its own Arabic (الـ, مِنَ). */
const isArabic = (part: CopyPart | undefined) => part !== undefined && (part.lang === "ar" || (part.lang === "term" && ARABIC.test(part.text)));

function renderPart(part: CopyPart, i: number, arClassName?: string) {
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
}
