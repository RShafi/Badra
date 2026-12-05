"use client";

import { Fragment } from "react";
import { ArabicText, CustomGlyph, ROLE_TONE, SurfacePlate } from "@/components/ceramic";
import { wordRefInfo } from "@/data/entities/wordRef";
import type { WordId } from "@/data/types";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { InlinePopover } from "./InlinePopover";

/**
 * An inline word popover (`{wordref:id}` in a copy line): the whole vetted word, never split, with a
 * dotted underline. It opens (shared `InlinePopover` interaction, never auto-plays) a small card with
 * 1. the transliteration and English meaning, 2. a tap-to-play speaker for the word's clip, and 3. a
 * right-to-left strip of its letters on their own with short sound labels, root letters in gold (the
 * shared role rule). For supporting / reference words only, never a drill's target (spoiler rule).
 */
export function WordRef({ wordId, text, arClassName }: { wordId: WordId; text: string; arClassName?: string }) {
  const info = wordRefInfo(wordId);
  return (
    <InlinePopover
      trigger={
        <ArabicText className={cn("mx-0.5 align-middle text-[1.35em] text-ink", arClassName)}>{text}</ArabicText>
      }
      triggerLabel={`${info.transliteration}, ${info.meaning}: about this word`}
      popoverLabel={`${info.transliteration}: ${info.meaning}`}
      triggerQa="wordref"
      popoverQa="wordref-popover"
      data={{ "data-word": wordId }}
      triggerClassName="cursor-pointer"
    >
      <WordRefCard wordId={wordId} />
    </InlinePopover>
  );
}

function WordRefCard({ wordId }: { wordId: WordId }) {
  const info = wordRefInfo(wordId);
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex flex-col gap-2 text-sm leading-snug font-normal text-ink normal-case">
      <span className="flex items-center gap-3">
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5" data-qa="wordref-gloss">
          <span className="text-[15px] font-extrabold italic">{info.transliteration}</span>
          <span className="text-ink-muted">—</span>
          <span className="text-[15px]">{info.meaning}</span>
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void playAudio(info.audioKey);
          }}
          aria-label={`Hear ${info.transliteration}`}
          data-qa="wordref-play"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-divider text-ink hover:bg-surface"
        >
          <CustomGlyph name="speaker" size={18} />
        </button>
      </span>
      <span dir="rtl" className="flex flex-wrap items-end justify-center gap-x-1.5 border-t border-divider pt-1.5" data-qa="wordref-letters">
        {info.letters.map((l, i) => (
          <Fragment key={i}>
            {i > 0 ? (
              <span aria-hidden className="self-center text-ink-muted">
                ·
              </span>
            ) : null}
            <span className="flex flex-col items-center" data-role={l.role}>
              <ArabicText className={cn("text-[26px]", ROLE_TONE[l.role] === "gold" ? "text-gold-lip" : "text-ink")}>{l.glyph}</ArabicText>
              <span dir="ltr" className="-mt-1 text-xs font-semibold text-ink-muted">
                ({l.label})
              </span>
            </span>
          </Fragment>
        ))}
      </span>
    </SurfacePlate>
  );
}
