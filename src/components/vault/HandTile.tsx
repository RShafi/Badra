"use client";

import { ArabicText, WordTile } from "@/components/ceramic";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import type { StarTier } from "@/engine/fsrsEngine";
import { cn } from "@/lib/cn";

/**
 * A Vault hand tile (SPEC §10C.1): Arabic only — 1★ voweled, 2★ partial, 3★ unvoweled inside its
 * phrase — with star and root markers and no English gloss. `reveal` shows the meaning after a Forge.
 */
export function HandTile({
  wordId,
  star,
  selected,
  onClick,
  reveal = false,
  state = "idle",
  keyHint,
  className,
}: {
  wordId: WordId;
  star: StarTier;
  selected?: boolean;
  onClick?: () => void;
  reveal?: boolean;
  state?: "idle" | "correct" | "wrong";
  keyHint?: number;
  className?: string;
}) {
  const w = WORDS[wordId];
  const root = w.rootId ? ROOTS[w.rootId].letters : undefined;
  const common = {
    selected,
    onClick,
    state,
    "aria-label": `Tile ${keyHint ?? ""}, ${star} star${w.rootId ? "" : ", no root"}`.trim(),
    "aria-pressed": selected,
    "data-tile": wordId,
    "data-star": star,
    className: "w-full",
  } as const;
  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      {star === 1 ? (
        <WordTile {...common} stars={1} voweled={w.voweled} english={w.english} showGloss={reveal} rootLetters={root} />
      ) : star === 2 ? (
        <WordTile {...common} stars={2} partial={w.partial} />
      ) : (
        <WordTile {...common} stars={3} unvoweled={w.unvoweled} contextPhrase={w.phraseUnvoweled} />
      )}
      <span className="flex items-center gap-1.5 text-xs text-ink-muted" data-qa="root-marker">
        {root ? (
          <ArabicText variant="body" className="text-sm text-learn">
            {root.join("-")}
          </ArabicText>
        ) : (
          <span>no root</span>
        )}
        {keyHint !== undefined ? (
          <span aria-hidden className="hidden font-bold lg:inline">
            · {keyHint}
          </span>
        ) : null}
      </span>
      {reveal && star > 1 ? <span className="text-xs font-semibold text-ink">{w.english}</span> : null}
    </div>
  );
}
