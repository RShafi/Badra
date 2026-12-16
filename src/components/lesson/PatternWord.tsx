"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { ArabicRoles, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { RoleKey } from "@/components/ui/RoleKey";
import { WordRef } from "@/components/ui/WordRef";
import { wordAudioKey } from "@/data/audioManifest";
import { playAudio } from "@/lib/audio";
import { wordLetterRoles } from "@/data/entities/patterns";
import { WORDS } from "@/data/mvpLexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { WordId } from "@/data/types";

/**
 * A vetted word with its pattern letters colored green and, with `showRoot`, its root letters gold
 * (semantic roles from the shared rule, by base-letter cluster). Color-only spans inside one `ArabicText`,
 * so the cursive joins hold. Leave `showRoot` off where finding the root is the exercise; `plain` shows the
 * word in ink only (a word still to be worked out, before Check).
 * `lookup` (a known supporting word, never the word being worked out): tapping the word plays its clip, and its
 * caption opens the word popover (dotted underline), like a phrase tile's lookup. A small speaker beside the word
 * shows it can be tapped, as on the ear-contrast buttons. Nothing plays on its own.
 */
export function PatternWord({ wordId, caption, size = "text-[48px]", showRoot = false, plain = false, lookup = false }: { wordId: WordId; caption?: string; size?: string; showRoot?: boolean; plain?: boolean; lookup?: boolean }) {
  const roles = wordLetterRoles(wordId);
  const word = (
    <span data-qa="pattern-word" data-word={wordId} data-plain={plain ? "1" : undefined} data-pattern-clusters={roles.filter((r) => r.role === "pattern").map((r) => r.index).join(",")}>
      <ArabicRoles className={`${size} text-ink`} roles={roles} show={plain ? [] : showRoot ? ["root", "pattern"] : ["pattern"]} />
    </span>
  );
  const label = caption ?? WORDS[wordId].english;
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex min-w-36 flex-col items-center px-5" aria-label={lookup ? undefined : label}>
      {lookup ? (
        <button type="button" onClick={() => void playAudio(wordAudioKey(wordId))} aria-label={uiText(UI_COPY.common.hear, { what: label })} data-qa="pattern-word-play" className="satin-press flex items-center gap-1.5 rounded-xl px-1" dir="ltr">
          <CustomGlyph name="speaker" size={16} className="shrink-0 text-ink-muted" />
          {word}
        </button>
      ) : (
        word
      )}
      {caption ? (
        <span className="text-sm font-semibold text-ink-muted">{lookup ? <WordRef wordId={wordId} text={WORDS[wordId].voweled} label={caption} /> : caption}</span>
      ) : null}
    </SurfacePlate>
  );
}

/**
 * The key under pattern-colored words: the shared “● Root ● Pattern” micro-key when root letters are gold
 * too (`showRoot`), else the pattern color alone (where finding the root is the exercise).
 */
export function PatternLegend({ showRoot = false }: { showRoot?: boolean }) {
  if (showRoot) return <RoleKey />;
  return (
    <span className="flex items-center justify-center gap-4 text-xs font-semibold text-ink-muted" data-qa="pattern-legend">
      <span className="flex items-center gap-2">
        <span aria-hidden className="size-2.5 rounded-full bg-learn" />
        {LESSON_UI.patternLetters}
      </span>
    </span>
  );
}

/** The first meaning of a vetted word, e.g. `Written / Letter` → `Written`. */
export const firstGloss = (wordId: WordId) => WORDS[wordId].english.split(" / ")[0];
