"use client";

import { UI_COPY } from "@/data/uiCopy";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { LETTERS } from "@/data/entities/letters";
import { VOWEL_PAIRS, exampleAudioKey, exampleText, type VowelExample, type VowelPart, type VowelPairId } from "@/data/entities/vowels";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { CopyText } from "./CopyText";

/**
 * The 3-part vowel card (SPEC §12): a short-vowel mark · its long-vowel letter on its own · the two
 * together as a long vowel. Every example is a vetted letter, a cluster slice of a vetted word, a word
 * or a glue word (`entities/vowels.ts`), and each plays only when tapped. A pair whose parts all carry a
 * short `label` shows them side by side as three cards from `sm` up and stacked as three full-width rows on a
 * phone (glyph, label, speaker), so nothing is squeezed at 390px; otherwise each part is a full-width row. Labels and
 * explanations are copy lines (`CopyText`), so any Arabic in them is a token with its popover.
 */
export function VowelPairCard({ pairId }: { pairId: VowelPairId }) {
  const pair = VOWEL_PAIRS[pairId];
  const letter = LETTERS[pair.letterAlone.letterId];
  const parts: ReadonlyArray<{ key: string; caption: string; part: VowelPart; examples: readonly VowelExample[]; badge: string | null }> = [
    { key: "short", caption: UI_COPY.teach.shortVowel, part: pair.shortMark, examples: [pair.shortMark.example], badge: null },
    { key: "letter", caption: UI_COPY.teach.letterAlone, part: pair.letterAlone, examples: [pair.letterAlone.example], badge: letter.connectsLeft ? null : UI_COPY.teach.nonConnectingBadge },
    { key: "long", caption: UI_COPY.teach.longVowel, part: pair.combinedLong, examples: pair.combinedLong.examples, badge: null },
  ];
  const columns = parts.every((p) => p.part.label);

  return (
    <ol className={cn(columns ? "grid grid-cols-1 gap-2 sm:grid-cols-3 lg:gap-3" : "flex flex-col gap-2.5")} aria-label={UI_COPY.teach.vowelPair} data-qa="vowel-pair" data-pair={pairId} data-layout={columns ? "columns" : "rows"}>
      {parts.map(({ key, caption, part, examples, badge }, i) =>
        columns ? (
          <li key={key} className="flex">
            <SurfacePlate padding="sm" className="flex w-full items-center gap-3 px-3 py-2 sm:flex-col sm:gap-1.5 sm:px-1.5 sm:py-3 sm:text-center lg:px-3" data-part={key}>
              <ArabicText className="w-12 shrink-0 text-center text-[40px] text-learn sm:w-auto lg:text-[48px]">{part.glyph}</ArabicText>
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1 sm:flex-none sm:items-center">
                {part.label ? <CopyText line={part.label} className="block text-[14px] leading-tight font-extrabold text-ink sm:text-[13px] lg:text-[15px]" /> : null}
                {badge ? <Badge text={badge} compact /> : null}
                {part.explanation ? <CopyText line={part.explanation} className="block text-xs leading-snug text-ink-muted lg:text-sm" /> : null}
              </span>
              <div dir="rtl" className="flex shrink-0 flex-wrap justify-center gap-1.5 sm:mt-auto sm:pt-1">
                {examples.map((example, j) => (
                  <ExampleButton key={j} example={example} />
                ))}
              </div>
            </SurfacePlate>
          </li>
        ) : (
          <li key={key}>
            <SurfacePlate padding="sm" className="flex items-center gap-3 px-3" data-part={key}>
              <div className="flex w-16 shrink-0 flex-col items-center">
                <ArabicText className="text-[44px] text-learn">{part.glyph}</ArabicText>
                <span className="text-xs font-bold text-ink-muted">{i + 1}</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-ink">
                  {caption} · {part.name}
                  {badge ? <Badge text={badge} /> : null}
                </p>
                {part.explanation ? <CopyText line={part.explanation} className="block text-[15px] leading-snug text-ink" /> : null}
                <div dir="rtl" className="flex flex-wrap justify-end gap-1.5">
                  {examples.map((example, j) => (
                    <ExampleButton key={j} example={example} />
                  ))}
                </div>
              </div>
            </SurfacePlate>
          </li>
        ),
      )}
    </ol>
  );
}

function Badge({ text, compact = false }: { text: string; compact?: boolean }) {
  return (
    <span className={cn("rounded-full border border-divider font-semibold whitespace-nowrap text-ink-muted", compact ? "px-1.5 text-[10px] lg:px-2 lg:text-xs" : "px-2 text-xs")} data-qa="non-connecting">
      {text}
    </span>
  );
}

function ExampleButton({ example }: { example: VowelExample }) {
  const key = exampleAudioKey(example);
  return (
    <CeramicButton variant="neutral" size="sm" onClick={() => key && void playAudio(key)} disabled={!key} aria-label={UI_COPY.common.hearThisExample} data-qa="vowel-example" className="px-2.5">
      <CustomGlyph name="speaker" size={16} />
      <ArabicText className="text-[24px]">{exampleText(example)}</ArabicText>
    </CeramicButton>
  );
}
