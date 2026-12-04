"use client";

import { ArabicSegments, SurfacePlate } from "@/components/ceramic";
import { wordLetterRoles } from "@/data/entities/patterns";
import { WORDS } from "@/data/mvpLexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { WordId } from "@/data/types";

/**
 * A vetted word with its pattern letters colored (semantic roles from the word's root + pattern
 * template, by base-letter cluster). Color-only spans inside one `ArabicText`, so the cursive joins hold.
 */
export function PatternWord({ wordId, caption, size = "text-[48px]" }: { wordId: WordId; caption?: string; size?: string }) {
  const roles = wordLetterRoles(wordId);
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex min-w-36 flex-col items-center px-5" aria-label={WORDS[wordId].english}>
      <span data-qa="pattern-word" data-word={wordId} data-pattern-clusters={roles.filter((r) => r.role === "pattern").map((r) => r.index).join(",")}>
        <ArabicSegments tone="learn" className={`${size} text-ink`} segments={roles.map((r) => ({ text: r.text, marked: r.role === "pattern" }))} />
      </span>
      {caption ? <span className="text-sm font-semibold text-ink-muted">{caption}</span> : null}
    </SurfacePlate>
  );
}

/** The key under pattern-colored words. */
export function PatternLegend() {
  return (
    <span className="flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
      <span aria-hidden className="size-2.5 rounded-full bg-learn" />
      {LESSON_UI.patternLetters}
    </span>
  );
}

/** The first meaning of a vetted word, e.g. `Written / Letter` → `Written`. */
export const firstGloss = (wordId: WordId) => WORDS[wordId].english.split(" / ")[0];
