"use client";

import { ArabicRoles, SurfacePlate } from "@/components/ceramic";
import { RoleKey } from "@/components/ui/RoleKey";
import { wordLetterRoles } from "@/data/entities/patterns";
import { WORDS } from "@/data/mvpLexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { WordId } from "@/data/types";

/**
 * A vetted word with its pattern letters colored green and, with `showRoot`, its root letters gold
 * (semantic roles from the shared rule, by base-letter cluster). Color-only spans inside one `ArabicText`,
 * so the cursive joins hold. Leave `showRoot` off where finding the root is the exercise; `plain` shows the
 * word in ink only (a word still to be worked out, before Check).
 */
export function PatternWord({ wordId, caption, size = "text-[48px]", showRoot = false, plain = false }: { wordId: WordId; caption?: string; size?: string; showRoot?: boolean; plain?: boolean }) {
  const roles = wordLetterRoles(wordId);
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex min-w-36 flex-col items-center px-5" aria-label={caption ?? WORDS[wordId].english}>
      <span data-qa="pattern-word" data-word={wordId} data-plain={plain ? "1" : undefined} data-pattern-clusters={roles.filter((r) => r.role === "pattern").map((r) => r.index).join(",")}>
        <ArabicRoles className={`${size} text-ink`} roles={roles} show={plain ? [] : showRoot ? ["root", "pattern"] : ["pattern"]} />
      </span>
      {caption ? <span className="text-sm font-semibold text-ink-muted">{caption}</span> : null}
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
