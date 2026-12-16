import { ArabicText } from "@/components/ceramic";
import { WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import type { StarTier } from "@/engine/fsrsEngine";

/**
 * Read-only word chip (flat, no press-lip). Shows the star-appropriate form; 3★ unvoweled words are
 * never shown in isolation, so a lone chip falls back to the 2★ partial form.
 */
export function WordChip({ wordId, starTier }: { wordId: WordId; starTier: StarTier }) {
  const word = WORDS[wordId];
  const form = starTier === 1 ? word.voweled : word.partial;
  return (
    <span className="inline-flex items-center gap-2 rounded-xl border border-divider bg-surface-elevated px-3 py-0.5">
      <ArabicText variant="calligraphy" className="text-xl text-ink">
        {form}
      </ArabicText>
      {starTier === 1 ? <span className="text-xs font-semibold text-ink-muted">{word.english}</span> : null}
    </span>
  );
}
