"use client";

import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { LETTERS } from "@/data/entities/letters";
import { VOWEL_PAIRS, exampleAudioKey, exampleText, type VowelExample, type VowelPairId } from "@/data/entities/vowels";
import { playAudio } from "@/lib/audio";

/**
 * The 3-part vowel card (SPEC §12): a short-vowel mark · its long-vowel letter on its own · the two
 * together as a long vowel. Every example is a vetted letter, a cluster slice of a vetted word, a word
 * or a glue word (`entities/vowels.ts`), and each plays only when tapped.
 */
export function VowelPairCard({ pairId }: { pairId: VowelPairId }) {
  const pair = VOWEL_PAIRS[pairId];
  const letter = LETTERS[pair.letterAlone.letterId];
  const parts = [
    { key: "short", caption: "Short vowel", part: pair.shortMark, examples: [pair.shortMark.example], badge: null },
    { key: "letter", caption: "Letter on its own", part: pair.letterAlone, examples: [pair.letterAlone.example], badge: letter.connectsLeft ? null : "Non-connecting" },
    { key: "long", caption: "Together: long vowel", part: pair.combinedLong, examples: pair.combinedLong.examples, badge: null },
  ] as const;

  return (
    <ol className="flex flex-col gap-2.5" aria-label="Vowel pair" data-qa="vowel-pair" data-pair={pairId}>
      {parts.map(({ key, caption, part, examples, badge }, i) => (
        <li key={key}>
          <SurfacePlate padding="sm" className="flex items-center gap-3 px-3" data-part={key}>
            <div className="flex w-16 shrink-0 flex-col items-center">
              <ArabicText className="text-[44px] text-learn">{part.glyph}</ArabicText>
              <span className="text-xs font-bold text-ink-muted">{i + 1}</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-ink">
                {caption} · {part.name}
                {badge ? (
                  <span className="rounded-full border border-divider px-2 text-xs font-semibold text-ink-muted" data-qa="non-connecting">
                    {badge}
                  </span>
                ) : null}
              </p>
              <p className="text-[15px] leading-snug text-ink">{part.explanation}</p>
              <div dir="rtl" className="flex flex-wrap justify-end gap-1.5">
                {examples.map((example, j) => (
                  <ExampleButton key={j} example={example} />
                ))}
              </div>
            </div>
          </SurfacePlate>
        </li>
      ))}
    </ol>
  );
}

function ExampleButton({ example }: { example: VowelExample }) {
  const key = exampleAudioKey(example);
  return (
    <CeramicButton variant="neutral" size="sm" onClick={() => key && void playAudio(key)} disabled={!key} aria-label="Hear this example" data-qa="vowel-example" className="px-2.5">
      <CustomGlyph name="speaker" size={16} />
      <ArabicText className="text-[24px]">{exampleText(example)}</ArabicText>
    </CeramicButton>
  );
}
