"use client";

import { ArabicText, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { resolveCopy } from "@/data/copy";
import { GLOSSARY, type GlossaryId } from "@/data/entities/glossary";
import { playAudio } from "@/lib/audio";
import { InlinePopover } from "./InlinePopover";

/**
 * An inline glossary term (`{fatha}` in a copy line): its label with a dotted underline. It opens a small
 * flat card — the Arabic symbol, a plain one-line definition and an example — with the shared
 * `InlinePopover` interaction (hover / focus on desktop, tap on touch, Escape / outside tap closes, one
 * open at a time). Opening never plays audio; an entry with a clip shows a tap-to-play speaker.
 */
export function GlossaryTerm({ termId, label }: { termId: GlossaryId; label: string }) {
  return (
    <InlinePopover
      trigger={label}
      triggerLabel={`${label}: what it means`}
      popoverLabel={GLOSSARY[termId].displayName}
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
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex flex-col gap-1.5 text-sm leading-snug font-normal text-ink normal-case">
      <span className="flex items-center justify-between gap-3">
        <span className="text-[15px] font-extrabold first-letter:uppercase">{entry.displayName}</span>
        {entry.arabicSymbol ? (
          <span data-qa="glossary-symbol">
            <ArabicText className="text-[30px] text-learn">{entry.arabicSymbol}</ArabicText>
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
        {example.arabic.map((text, i) => (
          <ArabicText key={i} className="text-[24px] text-ink">
            {text}
          </ArabicText>
        ))}
        {example.inWord ? (
          <span className="flex items-center gap-1">
            in
            <ArabicText className="text-[24px] text-ink">{example.inWord}</ArabicText>
          </span>
        ) : null}
        {example.caption ? <span className="italic">({example.caption})</span> : null}
        {audioKey ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void playAudio(audioKey);
            }}
            aria-label={entry.audioOf === "letter" ? `Hear ${entry.displayName}` : "Hear the example"}
            data-qa="glossary-play"
            className="ml-auto flex size-9 items-center justify-center rounded-full border border-divider text-ink hover:bg-surface"
          >
            <CustomGlyph name="speaker" size={18} />
          </button>
        ) : null}
      </span>
    </SurfacePlate>
  );
}
