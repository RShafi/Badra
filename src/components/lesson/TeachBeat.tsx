"use client";

import type { ReactNode } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { duelAudioKey, glueAudioKey, wordAudioKey } from "@/data/audioManifest";
import { DOT_FAMILIES, LETTER_NOTES } from "@/data/mvpCurriculum";
import { ACOUSTIC_DUELS, DEFINITE_PREFIX, GLUE_WORDS, PATTERNS, ROOTS, WORDS } from "@/data/mvpLexicon";
import type { PatternId, WordId } from "@/data/types";
import { NON_CONNECTORS, segmentLetters, stripHarakat, vowelSign, type VowelSign } from "@/engine/arabicUtils";
import type { TeachCard } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { getLabel, labelText } from "@/lib/uiLabels";
import { useUiTier } from "@/store/useBadraStore";
import { SlotRow } from "./exercises/BuildParts";
import { describeDots } from "./exercises/DotPlacer";

/** Shared frame for every teaching beat: eyebrow, title, body, content, Continue (`Enter`). */
export function TeachFrame({ eyebrow, title, body, onContinue, children }: { eyebrow: string; title: ReactNode; body?: ReactNode; onContinue: () => void; children: ReactNode }) {
  useLessonKeys({ onEnter: onContinue });
  return (
    <div className="flex flex-col gap-5" data-qa="teach">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-sm font-semibold text-ink-muted">{eyebrow}</p>
        <h2 className="text-xl leading-snug font-extrabold text-ink lg:text-2xl">{title}</h2>
        {body ? <div className="mt-1 text-[15px] text-ink-muted">{body}</div> : null}
      </div>
      {children}
      <CeramicButton variant="learn" size="lg" fullWidth onClick={onContinue}>
        Continue
        <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
          Enter
        </span>
      </CeramicButton>
    </div>
  );
}

function HearWord({ wordId, label }: { wordId: WordId; label?: string }) {
  const word = WORDS[wordId];
  useLessonKeys({ onSpace: () => void playAudio(wordAudioKey(wordId)) });
  return (
    <CeramicButton variant="neutral" size="md" className="self-center" onClick={() => void playAudio(wordAudioKey(wordId))} aria-label={`Hear ${word.english}`}>
      <CustomGlyph name="speaker" size={20} />
      {label ?? "Hear it in"}
      <ArabicText variant="calligraphy" className="text-2xl">
        {word.voweled}
      </ArabicText>
      <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
        Space
      </span>
    </CeramicButton>
  );
}

/** The example word with chosen base letters colored (spans inside one ArabicText keep the joins). */
function MarkedWord({ wordId, mark, className }: { wordId: WordId; mark: (base: string, index: number) => boolean; className?: string }) {
  return (
    <ArabicText variant="calligraphy" className={cn("text-[52px] text-ink", className)}>
      {segmentLetters(WORDS[wordId].voweled).map((c, i) => (
        <span key={i} className={cn(mark(stripHarakat(c), i) && "text-learn")}>
          {c}
        </span>
      ))}
    </ArabicText>
  );
}

/* ---------- Topics ---------- */

function LettersCard({ letters, wordId, onContinue }: { letters: readonly string[]; wordId: WordId; onContinue: () => void }) {
  return (
    <TeachFrame
      eyebrow="New letters"
      title={letters.length === 1 ? "Meet a new letter" : `Meet ${letters.length} new letters`}
      body="Arabic is written right to left. Look at each shape, hear it, then you'll use it."
      onContinue={onContinue}
    >
      <div className="grid gap-3 sm:grid-cols-2" aria-label="Letters">
        {letters.map((l) => {
          const note = LETTER_NOTES[l];
          return (
            <SurfacePlate key={l} tone="elevated" padding="sm" className="flex items-center gap-4 px-4" data-letter={l}>
              <ArabicText variant="calligraphy" className="w-14 shrink-0 text-center text-[48px] text-learn">
                {l}
              </ArabicText>
              <div className="min-w-0 text-[15px]">
                <p className="font-extrabold text-ink">{note?.name}</p>
                <p className="text-ink">{note?.sound}</p>
                <p className="text-sm text-ink-muted">{note?.shape}</p>
              </div>
            </SurfacePlate>
          );
        })}
      </div>
      <div className="flex justify-center">
        <MarkedWord wordId={wordId} mark={(base) => letters.includes(base)} />
      </div>
      <HearWord wordId={wordId} />
    </TeachFrame>
  );
}

function JoinsCard({ letters, wordId, onContinue }: { letters: readonly string[]; wordId: WordId; onContinue: () => void }) {
  const clusters = segmentLetters(WORDS[wordId].voweled);
  return (
    <TeachFrame
      eyebrow="Joining rule"
      title={letters.length > 0 ? "Some letters never join forward" : "Letters hold hands"}
      body="Most letters join the letter after them with a golden bridge. Six never do — they end with a flat wall, and the next letter starts fresh."
      onContinue={onContinue}
    >
      <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-2 px-4 text-[15px] text-ink">
        Never-join letters:
        <ArabicText variant="calligraphy" className="text-2xl">
          {[...NON_CONNECTORS].map((l, i) => (
            <span key={l} className={cn(letters.includes(l) && "text-learn")}>
              {i > 0 ? " " : ""}
              {l}
            </span>
          ))}
        </ArabicText>
      </SurfacePlate>
      <SlotRow slots={clusters} label="Example word, letter by letter" />
      <div className="flex justify-center">
        <MarkedWord wordId={wordId} mark={(base) => letters.includes(base)} />
      </div>
      <HearWord wordId={wordId} />
    </TeachFrame>
  );
}

function DotsCard({ familyId, wordId, onContinue }: { familyId: (typeof DOT_FAMILIES)[number]["id"]; wordId: WordId; onContinue: () => void }) {
  const family = DOT_FAMILIES.find((f) => f.id === familyId)!;
  return (
    <TeachFrame
      eyebrow="Dot rule"
      title="One shape, different dots"
      body="These letters share one base shape. Only the dots — how many, and above or below — tell them apart."
      onContinue={onContinue}
    >
      <div className="flex justify-center">
        <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-6" aria-label="Base shape">
          <ArabicText variant="calligraphy" className="text-[72px] text-ink-muted">
            {family.base}
          </ArabicText>
          <span className="text-xs font-semibold text-ink-muted">base shape</span>
        </SurfacePlate>
      </div>
      <ul className="flex flex-col gap-2" aria-label="Dot family">
        {family.members.map((m) => (
          <li key={m.letter}>
            <SurfacePlate padding="sm" className="flex items-center gap-4 px-4 text-[15px]" data-member={m.letter}>
              <ArabicText variant="calligraphy" className="w-12 shrink-0 text-center text-[40px] text-learn">
                {m.letter}
              </ArabicText>
              <span className="font-bold text-ink">{describeDots(m)}</span>
              <span className="text-ink-muted">→ {LETTER_NOTES[m.letter]?.sound}</span>
            </SurfacePlate>
          </li>
        ))}
      </ul>
      <HearWord wordId={wordId} />
    </TeachFrame>
  );
}

const VOWEL_TEXT: Record<VowelSign, { name: string; how: string }> = {
  fatha: { name: "fatha", how: "a small slash above → a short “a”" },
  kasra: { name: "kasra", how: "a small slash below → a short “i”" },
  damma: { name: "damma", how: "a small curl above → a short “u”" },
  sukun: { name: "sukun", how: "a small circle above → no vowel, the letter stops" },
  long_a: { name: "long ā", how: "an alif after a letter stretches it: “ā”" },
  long_u: { name: "long ū", how: "a wāw after a damma stretches it: “ū”" },
  long_i: { name: "long ī", how: "a yāʼ after a kasra stretches it: “ī”" },
  plain: { name: "—", how: "" },
};

function VowelsCard({ vowels, wordId, onContinue }: { vowels: readonly VowelSign[]; wordId: WordId; onContinue: () => void }) {
  const clusters = segmentLetters(WORDS[wordId].voweled);
  const signs = clusters.map((c, i) => vowelSign(c, clusters[i - 1]));
  return (
    <TeachFrame
      eyebrow="Vowel marks"
      title="Small marks, short vowels"
      body="Arabic writes short vowels as small marks above or below a letter. Here they are, letter by letter."
      onContinue={onContinue}
    >
      <div dir="rtl" className="flex flex-wrap justify-center gap-2" aria-label="Letters and their vowels">
        {clusters.map((c, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <SurfacePlate tone="elevated" padding="none" className={cn("flex h-20 w-16 items-center justify-center", vowels.includes(signs[i]) && "border-learn")}>
              <ArabicText variant="calligraphy" className="text-[38px] text-ink">
                {c}
              </ArabicText>
            </SurfacePlate>
            <span className={cn("text-xs font-semibold", vowels.includes(signs[i]) ? "text-learn" : "text-ink-muted")}>{VOWEL_TEXT[signs[i]].name}</span>
          </div>
        ))}
      </div>
      <ul className="flex flex-col gap-1.5 text-[15px] text-ink" aria-label="New vowel marks">
        {vowels.map((v) => (
          <li key={v}>
            <SurfacePlate padding="sm" className="px-4">
              <span className="font-bold">{VOWEL_TEXT[v].name}:</span> {VOWEL_TEXT[v].how}
            </SurfacePlate>
          </li>
        ))}
      </ul>
      <HearWord wordId={wordId} />
    </TeachFrame>
  );
}

const PATTERN_TEACH: Record<PatternId, string> = {
  faail: "the one who does it — a doer",
  mifaal: "a tool you do it with",
  mafal: "the place where it happens",
  mafool: "what it was done to — a state",
};

function PatternCard({ pattern, wordId, onContinue }: { pattern: PatternId; wordId: WordId; onContinue: () => void }) {
  const tier = useUiTier();
  const word = WORDS[wordId];
  const root = word.rootId ? ROOTS[word.rootId] : null;
  return (
    <TeachFrame
      eyebrow={`New ${labelText(getLabel("pattern", 1)).toLowerCase()}`}
      title={<UiLabelText label={getLabel(pattern, tier)} />}
      body={`This shape means “${PATTERN_TEACH[pattern]}”. A root's 3 letters drop into its 3 slots, right to left; the shape's own letters and vowels stay put.`}
      onContinue={onContinue}
    >
      <div className="flex justify-center">
        <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-8" aria-label="Word shape mold">
          <ArabicText variant="calligraphy" className="text-[64px] text-ink">
            {PATTERNS[pattern]}
          </ArabicText>
          <span className="text-xs font-semibold text-ink-muted">{labelText(getLabel(pattern, 1))}</span>
        </SurfacePlate>
      </div>
      {root ? (
        <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-2 px-4 text-[15px] text-ink">
          <ArabicText variant="calligraphy" className="text-2xl text-learn">
            {root.letters.join("-")}
          </ArabicText>
          (“{root.core}”) in this shape → “{word.english}”. You&apos;ll forge it next.
        </SurfacePlate>
      ) : null}
    </TeachFrame>
  );
}

function SoundsCard({ duelId, onContinue }: { duelId: keyof typeof ACOUSTIC_DUELS; onContinue: () => void }) {
  const duel = ACOUSTIC_DUELS[duelId];
  return (
    <TeachFrame
      eyebrow="Listen closely"
      title="Two sounds that are easy to mix up"
      body="Hear each pair a few times. Next, you'll tell them apart by ear."
      onContinue={onContinue}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {duel.contrast.map((l) => (
          <SurfacePlate key={l} tone="elevated" padding="sm" className="flex items-center gap-3 px-4">
            <ArabicText variant="calligraphy" className="w-12 shrink-0 text-center text-[44px] text-learn">
              {l}
            </ArabicText>
            <p className="text-[15px] text-ink">{LETTER_NOTES[l]?.sound}</p>
          </SurfacePlate>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {duel.pairs.map((pair, i) => (
          <div key={i} className="grid grid-cols-2 gap-3">
            {pair.map((syllable, side) => (
              <CeramicButton key={side} variant="neutral" size="lg" onClick={() => void playAudio(duelAudioKey(duelId, i, side as 0 | 1))} aria-label={`Hear sound ${i + 1}${side === 0 ? "a" : "b"}`}>
                <CustomGlyph name="speaker" size={18} />
                <ArabicText variant="calligraphy" className="text-[32px]">
                  {syllable}
                </ArabicText>
              </CeramicButton>
            ))}
          </div>
        ))}
      </div>
    </TeachFrame>
  );
}

function CousinsCard({ rootId, wordIds, lookAlikeId, onContinue }: { rootId: keyof typeof ROOTS; wordIds: readonly WordId[]; lookAlikeId?: WordId; onContinue: () => void }) {
  const root = ROOTS[rootId];
  return (
    <TeachFrame
      eyebrow="True cousins"
      title="Same root = same family"
      body="A true cousin carries all 3 root letters, in order. A look-alike may share a letter or the same word shape — but not the whole root."
      onContinue={onContinue}
    >
      <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-[15px] text-ink">
        <span className="font-bold">Cousins</span>
        {wordIds.map((id) => (
          <MarkedWord key={id} wordId={id} mark={(base) => root.letters.includes(base)} className="text-[36px]" />
        ))}
        <span className="text-ink-muted">share</span>
        <ArabicText variant="calligraphy" className="text-2xl text-learn">
          {root.letters.join("-")}
        </ArabicText>
      </SurfacePlate>
      {lookAlikeId ? (
        <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-3 px-4 text-[15px] text-ink">
          <span className="font-bold">Look-alike</span>
          <ArabicText variant="calligraphy" className="text-[36px] text-ink">
            {WORDS[lookAlikeId].voweled}
          </ArabicText>
          <span className="text-ink-muted">shares a letter, not the root.</span>
        </SurfacePlate>
      ) : null}
    </TeachFrame>
  );
}

function GlueCard({ glueIds, article, onContinue }: { glueIds: readonly (keyof typeof GLUE_WORDS)[]; article: boolean; onContinue: () => void }) {
  return (
    <TeachFrame
      eyebrow="Glue words"
      title="Little words that hold phrases together"
      body="Tap each one to hear it. You'll see them inside the phrases next."
      onContinue={onContinue}
    >
      <div className="flex flex-wrap justify-center gap-3" aria-label="Glue words">
        {glueIds.map((id) => (
          <CeramicButton key={id} variant="neutral" size="lg" onClick={() => void playAudio(glueAudioKey(id))} aria-label={`Hear “${GLUE_WORDS[id].english}”`}>
            <ArabicText variant="calligraphy" className="text-[30px]">
              {GLUE_WORDS[id].text}
            </ArabicText>
            <span className="text-sm text-ink-muted">{GLUE_WORDS[id].english}</span>
          </CeramicButton>
        ))}
        {article ? (
          <SurfacePlate tone="elevated" padding="sm" className="flex items-center gap-2 px-4">
            <ArabicText variant="calligraphy" className="text-[30px] text-ink">
              {DEFINITE_PREFIX.text}
            </ArabicText>
            <span className="text-sm text-ink-muted">“{DEFINITE_PREFIX.english}”, joined to the front of a word</span>
          </SurfacePlate>
        ) : null}
      </div>
    </TeachFrame>
  );
}

/** Renders one Micro-Teach Beat (SPEC §10A). Every Arabic string comes from the card or the data files. */
export function TeachBeat({ card, onContinue }: { card: TeachCard; onContinue: () => void }) {
  switch (card.topic) {
    case "letters":
      return <LettersCard letters={card.letters} wordId={card.wordId} onContinue={onContinue} />;
    case "joins":
      return <JoinsCard letters={card.letters} wordId={card.wordId} onContinue={onContinue} />;
    case "dots":
      return <DotsCard familyId={card.familyId} wordId={card.wordId} onContinue={onContinue} />;
    case "vowels":
      return <VowelsCard vowels={card.vowels} wordId={card.wordId} onContinue={onContinue} />;
    case "pattern":
      return <PatternCard pattern={card.pattern} wordId={card.wordId} onContinue={onContinue} />;
    case "sounds":
      return <SoundsCard duelId={card.duelId} onContinue={onContinue} />;
    case "cousins":
      return <CousinsCard rootId={card.rootId} wordIds={card.wordIds} lookAlikeId={card.lookAlikeId} onContinue={onContinue} />;
    case "glue":
      return <GlueCard glueIds={card.glueIds} article={card.article} onContinue={onContinue} />;
  }
}
