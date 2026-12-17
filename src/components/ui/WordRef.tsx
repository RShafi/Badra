"use client";

import { Fragment, type ReactNode } from "react";
import { ArabicText, CustomGlyph, ROLE_TONE, SurfacePlate } from "@/components/ceramic";
import { wordRefInfo, type WordRefForm } from "@/data/entities/wordRef";
import { WORDS } from "@/data/mvpLexicon";
import { UI_COPY } from "@/data/uiCopy";
import type { WordId } from "@/data/types";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useCopyScope } from "./CopyScope";
import { InlinePopover } from "./InlinePopover";
import { RoleKey } from "./RoleKey";

/** Strip colors from the shared role rule: root letters gold, pattern letters green, the rest ink. */
const TONE_CLASS: Readonly<Record<NonNullable<(typeof ROLE_TONE)[keyof typeof ROLE_TONE]> | "ink", string>> = { gold: "text-gold-lip", learn: "text-learn", ink: "text-ink", error: "text-error", muted: "text-mut" };

/**
 * An inline word popover (`{wordref:id}` in a copy line): the whole vetted word, never split, with a
 * dotted underline. It opens (shared `InlinePopover` interaction, never auto-plays) a small card with
 * 1. the transliteration and English meaning, 2. a tap-to-play speaker for the word's clip, and 3. a
 * right-to-left strip of its letters on their own with short sound labels, root letters gold and pattern
 * letters green (the shared role rule), and for a patterned word a compact tag (`Pattern: Place`) with the
 * “● Root ● Pattern” micro-key. For supporting / reference words only, never a drill's target before it
 * is answered (spoiler rule). `form`: a definite (الدَّارِس) or وَ-joined token keeps its own sound and meaning.
 * `tile`: the trigger is a whole word tile (a phrase check's peek tile, `PopoverTile`): each tap plays the word and
 * opens the card; never hover or focus.
 */
export function WordRef({ wordId, text, arClassName, label, form = "bare", tile }: { wordId: WordId; text: string; arClassName?: string; label?: string; form?: WordRefForm; tile?: PopoverTile }) {
  const gloss = useCopyScope().glosses?.[wordId];
  const info = wordRefInfo(wordId, gloss, form);
  return (
    <InlinePopover
      trigger={
        // `label`: an English trigger (a phrase tile's lookup under the Arabic word), like a glue word's term.
        tile?.content ?? label ?? <ArabicText className={cn("mx-0.5 align-middle text-[1.35em] text-ink", arClassName)}>{text}</ArabicText>
      }
      triggerLabel={tile?.label ?? `${info.transliteration}, ${info.meaning}: about this word`}
      popoverLabel={`${info.transliteration}: ${info.meaning}`}
      triggerQa={tile?.qa ?? "wordref"}
      popoverQa="wordref-popover"
      data={{ "data-word": wordId, "data-form": form }}
      triggerClassName={tile?.className ?? "cursor-pointer"}
      tile={tile ? { onTap: tile.onTap, triggerData: tile.triggerData } : undefined}
    >
      <WordRefCard wordId={wordId} gloss={gloss} form={form} />
    </InlinePopover>
  );
}

/** A popover whose trigger is a whole tile: what it shows, its classes, accessible name and QA hooks, and its tap. */
export interface PopoverTile {
  content: ReactNode;
  className: string;
  label: string;
  qa: string;
  onTap: () => void;
  triggerData?: Readonly<Record<`data-${string}`, string | undefined>>;
}

function WordRefCard({ wordId, gloss, form }: { wordId: WordId; gloss?: string; form: WordRefForm }) {
  const info = wordRefInfo(wordId, gloss, form);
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
              <ArabicText className={cn("text-[26px]", TONE_CLASS[ROLE_TONE[l.role] ?? "ink"])}>{l.glyph}</ArabicText>
              <span dir="ltr" className="-mt-1 text-xs font-semibold text-ink-muted">
                ({l.label})
              </span>
            </span>
          </Fragment>
        ))}
      </span>
      {info.patternNote ? (
        <span className="flex flex-col gap-1">
          <span className="text-xs leading-snug font-semibold text-ink-muted" data-qa="wordref-pattern-note">
            {info.patternNote.before}{" "}
            {info.patternNote.words.map(({ wordId, gloss }, i) => (
              <Fragment key={wordId}>
                {i > 0 ? ` ${UI_COPY.read.and} ` : null}
                <ArabicText className="mx-0.5 align-middle text-[1.35em] text-ink">{WORDS[wordId].voweled}</ArabicText>
                {gloss ? ` (${gloss})` : null}
              </Fragment>
            ))}{" "}
            {info.patternNote.after}
          </span>
          <RoleKey />
        </span>
      ) : info.patternTag ? (
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-xs font-bold text-learn" data-qa="wordref-pattern-tag">
            {info.patternTag}
          </span>
          <RoleKey />
        </span>
      ) : null}
    </SurfacePlate>
  );
}
