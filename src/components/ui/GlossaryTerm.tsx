"use client";

import { ArabicRoles, ArabicText, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { resolveCopy } from "@/data/copy";
import { GLOSSARY, type GlossaryId } from "@/data/entities/glossary";
import { wordLetterRoles } from "@/data/entities/patterns";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useCopyScope } from "./CopyScope";
import { InlinePopover } from "./InlinePopover";
import { RoleKey } from "./RoleKey";

const ARABIC = /[؀-ۿ]/;

/**
 * An inline glossary term (`{fatha}` in a copy line): its label with a dotted underline. It opens a small
 * flat card — the Arabic symbol, a plain one-line definition and an example — with the shared
 * `InlinePopover` interaction (hover / focus on desktop, tap on touch, Escape / outside tap closes, one
 * open at a time). Opening never plays audio; an entry with a clip shows a tap-to-play speaker.
 */
export function GlossaryTerm({ termId, label }: { termId: GlossaryId; label: string }) {
  const entry = GLOSSARY[termId];
  const { plainTerms } = useCopyScope();
  // A term named by its own Arabic (الـ, فِي) renders through ArabicText; screen readers get its English name.
  const arabic = ARABIC.test(label);
  // A drill's target letter is named plainly until Check (its card would show the answer's shape).
  if (plainTerms?.has(termId)) return arabic ? <ArabicText className="mx-0.5 align-middle text-[1.35em] text-ink">{label}</ArabicText> : <span data-qa="glossary-plain">{label}</span>;
  const name = arabic ? (entry.englishName ?? label) : label;
  return (
    <InlinePopover
      trigger={arabic ? <ArabicText className="mx-0.5 align-middle text-[1.35em] text-ink">{label}</ArabicText> : label}
      triggerLabel={`${name}: what it means`}
      popoverLabel={entry.englishName ?? entry.displayName}
      triggerQa="glossary-term"
      popoverQa="glossary-popover"
      data={{ "data-term": termId }}
      triggerClassName="cursor-help"
    >
      <GlossaryCard termId={termId} />
    </InlinePopover>
  );
}

/** The card: name + Arabic symbol, the plain definition, the example (and its tap-to-play speaker). */
function GlossaryCard({ termId }: { termId: GlossaryId }) {
  const entry = GLOSSARY[termId];
  const { example, audioKey } = entry;
  const arabicName = ARABIC.test(entry.displayName);
  // Gold = root and green = pattern everywhere; every other symbol is ink.
  const symbolTone = termId === "root" ? "text-gold-lip" : termId === "pattern" ? "text-learn" : "text-ink";
  // Example words of the root / pattern cards show their letters in the same colors.
  const roleShow: readonly ("root" | "pattern")[] | null = termId === "root" ? ["root"] : termId === "pattern" ? ["root", "pattern"] : null;
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex flex-col gap-1.5 text-sm leading-snug font-normal text-ink normal-case">
      <span className="flex items-center justify-between gap-3">
        {arabicName ? (
          <span className="text-[15px] font-extrabold">{entry.englishName}</span>
        ) : (
          <span className="text-[15px] font-extrabold first-letter:uppercase">{entry.displayName}</span>
        )}
        {entry.arabicSymbol ? (
          <span data-qa="glossary-symbol" data-tone={symbolTone}>
            <ArabicText className={cn("text-[30px]", symbolTone)}>{entry.arabicSymbol}</ArabicText>
          </span>
        ) : null}
      </span>
      <span data-qa="glossary-def">
        {resolveCopy(entry.shortDef).map((part, i) =>
          part.lang === "ar" ? (
            <ArabicText key={i} className="mx-0.5 align-middle text-[1.35em] text-ink">
              {part.text}
            </ArabicText>
          ) : (
            <span key={i}>{part.text}</span>
          ),
        )}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 border-t border-divider pt-1.5 text-ink-muted" data-qa="glossary-example">
        <span className="text-xs font-bold">Example</span>
        {example.arabic.map((text, i) => {
          const wordId = example.wordIds?.[i];
          return roleShow && wordId ? (
            <span key={i} data-qa="glossary-example-word" data-word={wordId}>
              <ArabicRoles className="text-[24px] text-ink" roles={wordLetterRoles(wordId)} show={roleShow} />
            </span>
          ) : (
            <ArabicText key={i} className="text-[24px] text-ink">
              {text}
            </ArabicText>
          );
        })}
        {example.inWord ? (
          <span className="flex items-center gap-1">
            in
            <ArabicText className="text-[24px] text-ink">{example.inWord}</ArabicText>
          </span>
        ) : null}
        {/* The English caption sits on its own line, never in brackets after the Arabic (no `Arabic (English)` gloss). */}
        {example.caption ? (
          <span className="order-last basis-full text-xs italic" data-qa="glossary-caption">
            {example.caption}
          </span>
        ) : null}
        {audioKey ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void playAudio(audioKey);
            }}
            aria-label={entry.audioOf === "letter" ? `Hear ${entry.englishName ?? entry.displayName}` : "Hear the example"}
            data-qa="glossary-play"
            className="ml-auto flex size-9 items-center justify-center rounded-full border border-divider text-ink hover:bg-surface"
          >
            <CustomGlyph name="speaker" size={18} />
          </button>
        ) : null}
      </span>
      {termId === "pattern" ? <RoleKey className="justify-start" /> : null}
    </SurfacePlate>
  );
}
