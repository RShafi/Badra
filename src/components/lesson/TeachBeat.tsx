"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import type { ReactNode } from "react";
import { ArabicRoles, ArabicSegments, ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import type { CopyLine } from "@/data/copy";
import { ARTICLE_AUDIO_KEY, contrastAudioKey, definiteAudioKey, duelAudioKey, glueAudioKey, letterAudioKey, phraseAudioKey, wordAudioKey } from "@/data/audioManifest";
import { letterByGlyph, letterCardLabel } from "@/data/entities/letters";
import { definiteForm } from "@/data/entities/lexicon";
import { definiteTransliteration, wordRefInfo, wordTransliteration } from "@/data/entities/wordRef";
import { wordLetterRoles } from "@/data/entities/patterns";
import { VOWEL_SIGN_NOTES } from "@/data/entities/vowels";
import { DOT_FAMILIES, type DotFamilyId } from "@/data/mvpCurriculum";
import { ACOUSTIC_DUELS, DEFINITE_PREFIX, EAR_CONTRASTS, GLUE_WORDS, PATTERNS, ROOTS, WORDS } from "@/data/mvpLexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { EarContrastLetter, GlueId, PatternId, RootId, WordId } from "@/data/types";
import { NON_CONNECTORS, letterClusters, letterForms, segmentLetters, splitArabicTokens, splitDefiniteArticle, vowelSign, type VowelSign } from "@/engine/arabicUtils";
import type { EarContrastLabels, LetterFormId, SoundPoint } from "@/data/lessons";
import type { TeachCard, TeachText } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { CopyText } from "./CopyText";
import { SlotRow } from "./exercises/BuildParts";
import { FooterAction } from "./LessonFooter";
import { describeDots } from "./exercises/DotPlacer";
import { VowelPairCard } from "./VowelPairCard";

/** Shared frame for every teaching beat: eyebrow, title, body, content, Continue (`Enter`). */
export function TeachFrame({
  eyebrow,
  title,
  body,
  onContinue,
  continueLabel = UI_COPY.common.continue,
  compact = false,
  tight = false,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  body?: ReactNode;
  onContinue: () => void;
  continueLabel?: string;
  /** A tighter heading on a phone (17px), for steps whose own card needs the room (a phrase card). */
  compact?: boolean;
  /** Tighter gaps, for a tall teach card that must fit above the dock (a hard letter with its ear contrast). */
  tight?: boolean;
  children: ReactNode;
}) {
  useLessonKeys({ onEnter: onContinue });
  return (
    <div className={cn("flex flex-col", tight ? "gap-3" : "gap-5")} data-qa="teach">
      <div className="flex flex-col gap-1 text-center">
        {eyebrow ? <p className="text-sm font-semibold text-ink-muted">{eyebrow}</p> : null}
        <h2 className={cn("leading-snug font-extrabold text-ink lg:text-2xl", compact ? "text-[17px] sm:text-xl" : "text-xl")}>{title}</h2>
        {body ? <div className={cn("text-ink-muted", compact ? "text-[13px] lg:text-[15px]" : "mt-1 text-[15px]")}>{body}</div> : null}
      </div>
      {children}
      <FooterAction>
        <CeramicButton variant="learn" size="lg" fullWidth onClick={onContinue} data-qa="teach-continue">
          {continueLabel}
          <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
            {UI_COPY.keys.enter}
          </span>
        </CeramicButton>
      </FooterAction>
    </div>
  );
}

/** A teach card's frame, with its resolved copy (templates or the manifest note). */
function CardFrame({ text, onContinue, children, qa, tight = false }: { text: TeachText; onContinue: () => void; children: ReactNode; qa?: string; tight?: boolean }) {
  return (
    <TeachFrame eyebrow={text.eyebrow} title={<CopyText line={text.title} />} body={text.body ? <CopyText line={text.body} className="block leading-relaxed text-ink" /> : undefined} onContinue={onContinue} tight={tight}>
      <div className={cn("flex flex-col", tight ? "gap-2.5" : "gap-4")} data-qa={qa}>
        {children}
      </div>
    </TeachFrame>
  );
}

/** `ariaLabel` replaces the default `Hear {meaning}` where the meaning is still to be worked out (spoiler rule). */
function HearWord({ wordId, label, ariaLabel }: { wordId: WordId; label?: string; ariaLabel?: string }) {
  const word = WORDS[wordId];
  useLessonKeys({ onSpace: () => void playAudio(wordAudioKey(wordId)) });
  return (
    <CeramicButton variant="neutral" size="md" className="self-center" onClick={() => void playAudio(wordAudioKey(wordId))} aria-label={ariaLabel ?? uiText(UI_COPY.common.hear, { what: word.english })} data-qa="hear-word">
      <CustomGlyph name="speaker" size={20} />
      {label ?? UI_COPY.common.hearItIn}
      <ArabicText variant="calligraphy" className="text-2xl">
        {word.voweled}
      </ArabicText>
      <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
        {UI_COPY.keys.space}
      </span>
    </CeramicButton>
  );
}

/** The example word with chosen base letters colored (spans inside one ArabicText keep the joins). */
function MarkedWord({ wordId, mark, className }: { wordId: WordId; mark: (base: string, index: number) => boolean; className?: string }) {
  return (
    <ArabicSegments
      className={cn("text-[52px] text-ink", className)}
      segments={letterClusters(WORDS[wordId].voweled).map((c, i) => ({ text: c.text, marked: mark(c.base, i) }))}
    />
  );
}

/* ---------- Topics ---------- */

/** Start / Middle / End strip for a letter whose shape changes in a word (ZWJ-built, no added letters). */
function FormsStrip({ letter, only, compact = false }: { letter: string; only?: readonly LetterFormId[]; compact?: boolean }) {
  const forms = letterForms(letter);
  const all: Array<[LetterFormId, string, string]> = [
    ["start", LESSON_UI.formStart, forms.start],
    ["middle", LESSON_UI.formMiddle, forms.middle],
    ["end", LESSON_UI.formEnd, forms.end],
  ];
  const cells = all.filter(([id]) => !only || only.includes(id)).map(([, label, form]): [string, string] => [label, form]);
  return (
    <div dir="rtl" className={cn("flex", only ? "gap-2" : "gap-1.5")} aria-label={uiText(UI_COPY.teach.formsList, { forms: cells.map(([label]) => label).join(", ") })} data-qa="forms-strip">
      {cells.map(([label, form]) => (
        // A card's own picked shapes (`only`) are its teaching point, so they get larger cells.
        // `compact`: a little smaller on a phone, in a tall card that must fit above the dock.
        <span key={label} className={cn("flex flex-col items-center rounded-lg border border-divider bg-surface", only ? (compact ? "w-20 py-1 sm:py-1.5" : "w-20 py-1.5") : "w-12 py-1")}>
          <ArabicText variant="calligraphy" className={cn("text-ink", only ? (compact ? "text-[32px] sm:text-[40px]" : "text-[40px]") : "text-[26px]")}>
            {form}
          </ArabicText>
          <span className={cn("font-semibold text-ink-muted", only ? "text-xs" : "text-[10px]")} dir="ltr">
            {label}
          </span>
        </span>
      ))}
    </div>
  );
}

const FORM_LABEL: Readonly<Record<LetterFormId, string>> = {
  alone: LESSON_UI.formAlone,
  start: LESSON_UI.formStart,
  middle: LESSON_UI.formMiddle,
  end: LESSON_UI.formEnd,
};

/**
 * A letter's shapes side by side, right to left as Arabic reads, in neutral ink (a shape, not a root or
 * pattern role, so no role color). Each shape is ZWJ-built from the vetted letter (no added letters). Under
 * the strip: the letter's own clip and the example word's clip, both tap-to-play only.
 */
function FormsCard({ card, text, onContinue }: { card: Extract<TeachCard, { topic: "forms" }>; text: TeachText; onContinue: () => void }) {
  const forms = letterForms(card.letter);
  const shape = (form: LetterFormId) => (form === "alone" ? card.letter : forms[form]);
  const entity = letterByGlyph(card.letter);
  const key = letterAudioKey(card.letter);
  return (
    <CardFrame text={text} onContinue={onContinue} qa="forms-card">
      <div dir="rtl" className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${card.forms.length}, minmax(0, 1fr))` }} aria-label={UI_COPY.teach.letterShapes} data-qa="forms-row">
        {card.forms.map((form) => (
          <SurfacePlate key={form} tone="elevated" padding="sm" className="flex flex-col items-center gap-0.5 px-1" data-qa="form-cell" data-form={form}>
            <ArabicText variant="calligraphy" className="text-[52px] text-ink lg:text-[60px]">
              {shape(form)}
            </ArabicText>
            <span dir="ltr" className="text-center text-xs font-semibold text-ink-muted">
              {FORM_LABEL[form]}
            </span>
          </SurfacePlate>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {key ? (
          <CeramicButton variant="neutral" size="md" onClick={() => void playAudio(key)} aria-label={uiText(UI_COPY.common.hearTheLetterNamed, { name: entity?.name ?? "" })} data-qa="letter-play" data-letter={card.letter}>
            <CustomGlyph name="speaker" size={20} />
            {UI_COPY.common.hearTheLetter}
            <ArabicText variant="calligraphy" className="text-2xl">
              {card.letter}
            </ArabicText>
          </CeramicButton>
        ) : null}
        {/* The example word may be one a later step asks the learner to work out: no meaning in its label. */}
        <HearWord wordId={card.wordId} ariaLabel={UI_COPY.common.hearTheWord} />
      </div>
    </CardFrame>
  );
}

/**
 * Letters as tap-to-hear ceramic cards (each plays its letter clip). With `dots`, the family's bare base
 * shape sits above them and each card says where its dots go; with `wordId`, the letters are marked in
 * that word too. Side by side, the cards share one row height (the grid stretches them). With `contrast`,
 * a full-width "Hear the difference" strip sits under the cards, never inside one of them. Nothing plays
 * until something is tapped.
 */
function LettersCard({
  letters,
  wordId,
  dots,
  contrast,
  contrastNote,
  contrastLabels,
  cardNotes,
  cardForms,
  isolatedOnly,
  familyRow,
  text,
  onContinue,
}: {
  letters: readonly string[];
  wordId?: WordId;
  dots?: DotFamilyId;
  contrast?: EarContrastLetter;
  contrastNote?: CopyLine;
  contrastLabels?: EarContrastLabels;
  cardNotes?: Readonly<Record<string, CopyLine>>;
  cardForms?: Readonly<Record<string, readonly LetterFormId[]>>;
  isolatedOnly?: boolean;
  familyRow?: boolean;
  text: TeachText;
  onContinue: () => void;
}) {
  const family = dots ? DOT_FAMILIES.find((f) => f.id === dots) : undefined;
  return (
    // With an ear contrast the card is tall: it tightens on a phone so both contrast buttons sit above the dock.
    <CardFrame text={text} onContinue={onContinue} qa="letters-card" tight={Boolean(contrast)}>
      {family && familyRow ? (
        // The whole family on one shape, first member on the right as Arabic reads: each letter and where its dots go.
        // No header (the heading above names the family). Equal columns keep the middle letter dead center, and every
        // glyph sits in the same fixed-height box on one shared baseline, so خ never floats above ج and ح.
        <SurfacePlate tone="elevated" padding="sm" className="px-2 sm:px-4" aria-label={UI_COPY.teach.dotFamily} data-qa="dot-family-row">
          <div dir="rtl" className="mx-auto grid max-w-md items-start text-center" style={{ gridTemplateColumns: `repeat(${family.members.length}, minmax(0, 1fr))` }}>
            {family.members.map((m) => (
              <span key={m.letter} className="flex min-w-0 flex-col items-center" data-member={m.letter}>
                <span className="flex h-[72px] w-full items-end justify-center" data-qa="family-glyph">
                  <ArabicText variant="calligraphy" className="block text-[44px] leading-[72px]! text-ink">
                    {m.letter}
                  </ArabicText>
                </span>
                <span dir="ltr" className="mt-1.5 text-center text-xs leading-tight font-semibold text-ink-muted">
                  {letterByGlyph(m.letter)?.name}
                  <br />
                  {describeDots(m)}
                </span>
              </span>
            ))}
          </div>
        </SurfacePlate>
      ) : family ? (
        <div className="flex justify-center">
          <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-6" aria-label={UI_COPY.teach.sharedBaseShape} data-qa="base-shape">
            <ArabicText variant="calligraphy" className="text-[56px] text-ink-muted">
              {family.base}
            </ArabicText>
            <span className="text-xs font-semibold text-ink-muted">{UI_COPY.teach.sameBaseShape}</span>
          </SurfacePlate>
        </div>
      ) : null}
      <div className={cn("grid gap-3", letters.length > 1 && (family ? "grid-cols-2" : "sm:grid-cols-2"))} aria-label={UI_COPY.common.letters}>
        {letters.map((l) =>
          // A dot-family letter with its own card copy (a sound cue) takes the full card, with where its dots go.
          family && !cardNotes?.[l] ? (
            <DotLetterCard key={l} letter={l} />
          ) : (
            // The family row above already says where each letter's dots go, so the card doesn't repeat it.
            <LetterPlate key={l} letter={l} note={cardNotes?.[l]} isolatedOnly={isolatedOnly} forms={cardForms?.[l]} showDots={Boolean(family) && !familyRow} compact={Boolean(contrast)} />
          ),
        )}
      </div>
      {contrast ? <EarContrast contrast={contrast} note={contrastNote} labels={contrastLabels} /> : null}
      {wordId ? (
        <>
          <div className="flex justify-center">
            <MarkedWord wordId={wordId} mark={(base) => letters.includes(base)} />
          </div>
          {/* Named by its sound, never its meaning: the word may still be deduced later in the lesson. */}
          <HearWord wordId={wordId} ariaLabel={uiText(UI_COPY.common.hear, { what: wordTransliteration(wordId) })} />
        </>
      ) : null}
    </CardFrame>
  );
}

/** The letter itself as a ceramic tap-to-hear button (its isolated clip), or plain when it has no clip. */
function LetterButton({ letter, className, compact = false }: { letter: string; className?: string; compact?: boolean }) {
  const entity = letterByGlyph(letter);
  const key = letterAudioKey(letter);
  const glyph = (
    // Neutral ink: a letter on its own carries no root or pattern role (green means pattern).
    <ArabicText variant="calligraphy" className={cn("text-ink", compact ? "text-[42px] sm:text-[48px]" : "text-[48px]")}>
      {letter}
    </ArabicText>
  );
  if (!key) return <span className={cn("flex justify-center", className)}>{glyph}</span>;
  return (
    <CeramicButton
      variant="neutral"
      onClick={() => void playAudio(key)}
      aria-label={uiText(UI_COPY.common.hearTheLetterNamed, { name: entity?.name ?? "" })}
      data-qa="letter-play"
      data-letter={letter}
      className={cn("h-auto flex-col gap-0 px-3 py-1", className)}
    >
      {glyph}
      <CustomGlyph name="speaker" size={16} className="text-ink-muted" />
    </CeramicButton>
  );
}

/** A dot-family letter: the tappable letter, its name and sound, and where its dots go. */
function DotLetterCard({ letter }: { letter: string }) {
  const entity = letterByGlyph(letter);
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center gap-2 px-3 text-center" data-letter={letter}>
      <LetterButton letter={letter} className="w-full" />
      <p className="text-[15px] font-extrabold text-ink">{entity ? `${entity.name} · ${letterCardLabel(entity)}` : null}</p>
      {entity ? (
        <p className="text-sm font-semibold text-mut" data-qa="letter-dots">
          {describeDots({ zone: entity.dotPosition, count: entity.dotCount })}
        </p>
      ) : null}
    </SurfacePlate>
  );
}

/**
 * A letter with its name and sound label (quote-free: `ʿayn · deep throat`, `lām · l`), then either its own
 * card copy (`note`, from the manifest) or its default sound and shape notes, and its start / middle / end
 * forms if it changes shape (unless `isolatedOnly`). `forms`: the step's picked joined shapes, centered at
 * the foot of this letter's own card (side-by-side cards stretch to one height, so both strips line up).
 */
function LetterPlate({
  letter,
  note,
  isolatedOnly,
  forms,
  showDots,
  compact = false,
}: {
  letter: string;
  note?: CopyLine;
  isolatedOnly?: boolean;
  forms?: readonly LetterFormId[];
  /** Slightly smaller letter and shapes on a phone, in a tall card that must fit above the dock. */
  compact?: boolean;
  /** A dot-family card: a muted line under the header says where this letter's dots go. */
  showDots?: boolean;
}) {
  const entity = letterByGlyph(letter);
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex flex-col gap-2 px-4" data-letter={letter} data-qa="letter-card">
      <div className="flex items-center gap-4">
        <LetterButton letter={letter} className="w-20 shrink-0" compact={compact} />
        <div className="min-w-0 flex-1 text-[15px]">
          <p className="font-extrabold text-ink" data-qa="letter-card-label">
            {entity ? `${entity.name} · ${letterCardLabel(entity)}` : null}
          </p>
          {showDots && entity ? (
            <p className="text-sm font-semibold text-mut" data-qa="letter-dots">
              {describeDots({ zone: entity.dotPosition, count: entity.dotCount })}
            </p>
          ) : null}
          {note ? (
            <p className="leading-relaxed text-ink" data-qa="letter-card-note">
              <CopyText line={note} />
            </p>
          ) : (
            <>
              <p className="text-ink">{entity?.sound}</p>
              <p className="text-sm text-ink-muted">{entity?.shapeNote}</p>
            </>
          )}
        </div>
      </div>
      {forms ? (
        <div className="mt-auto flex flex-col items-center gap-1.5 border-t border-line pt-2.5" data-qa="letter-shapes" data-letter={letter}>
          {entity?.finalOnly ? <p className="text-xs font-bold text-ink-muted">{LESSON_UI.atWordEnd}</p> : null}
          <FormsStrip letter={letter} only={forms} compact={compact} />
        </div>
      ) : entity?.isShapeShifter && !isolatedOnly ? (
        <FormsStrip letter={letter} />
      ) : null}
    </SurfacePlate>
  );
}

/**
 * One-tap ear contrast for a hard letter (`EAR_CONTRASTS`): a full-width strip under the letter cards with a
 * real minimal pair as two side-by-side tap-to-play ceramic buttons (the plain word on the right, as Arabic
 * reads), each with its transliteration and its sound cue (`light th`) or, without one, its meaning. Each plays its own owner-supplied clip; nothing plays
 * until tapped. A lesson may add a muted `note` under the header (ear-only framing) and its own per-side
 * `labels`, shown as `translit · label` (e.g. `ẓalla · heavy th (new)`).
 */
function EarContrast({ contrast, note, labels }: { contrast: EarContrastLetter; note?: CopyLine; labels?: EarContrastLabels }) {
  const pair = EAR_CONTRASTS[contrast];
  return (
    <SurfacePlate padding="sm" className="flex flex-col gap-2 px-3" data-qa="ear-contrast" data-letter={pair.letter}>
      <div className="flex flex-col gap-0.5 text-center">
        <p className="text-sm font-bold text-ink">{LESSON_UI.hearDifference}</p>
        {note ? (
          <p className="text-xs leading-relaxed text-ink-muted" data-qa="ear-contrast-note">
            <CopyText line={note} />
          </p>
        ) : null}
      </div>
      <div dir="rtl" className="grid grid-cols-2 gap-2">
        {[pair.plain, pair.hard].map((side) => {
          const label = labels ? (side === pair.hard ? labels.hard : labels.plain) : undefined;
          return (
          <CeramicButton
            key={side.id}
            variant="neutral"
            onClick={() => void playAudio(contrastAudioKey(side.id))}
            aria-label={uiText(UI_COPY.common.hear, { what: `${side.translit}, ${label ?? side.cue ?? side.meaning}${label || side.cue ? `, ${side.meaning}` : ""}` })}
            data-qa="contrast-play"
            data-side={side === pair.hard ? "hard" : "plain"}
            className="h-auto min-w-0 flex-col gap-0 px-2 py-1.5"
          >
            <span className="flex items-center gap-1.5">
              <CustomGlyph name="speaker" size={16} className="text-ink-muted" />
              <ArabicText className="text-[30px] text-ink sm:text-[34px]">{side.text}</ArabicText>
            </span>
            {label ? (
              <span dir="ltr" className="flex items-baseline justify-center gap-x-1 text-center text-xs font-semibold whitespace-nowrap text-ink-muted" data-qa="contrast-label">
                <i className="pr-px">{side.translit}</i>
                <span aria-hidden>·</span>
                <CopyText line={label} />
              </span>
            ) : (
              <span dir="ltr" className="flex items-baseline gap-1 text-xs font-semibold text-ink-muted">
                <i className="pr-px">{side.translit}</i>
                <span>({side.cue ?? side.meaning})</span>
              </span>
            )}
          </CeramicButton>
          );
        })}
      </div>
    </SurfacePlate>
  );
}

function JoinsCard({ letters, wordId, text, onContinue }: { letters: readonly string[]; wordId: WordId; text: TeachText; onContinue: () => void }) {
  const clusters = segmentLetters(WORDS[wordId].voweled);
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-2 px-4 text-[15px] text-ink">
        {UI_COPY.teach.nonConnecting}
        <ArabicText variant="calligraphy" className="text-2xl">
          {[...NON_CONNECTORS].map((l, i) => (
            <span key={l} style={{ color: letters.includes(l) ? "var(--ink)" : "var(--mut)" }}>
              {i > 0 ? " " : ""}
              {l}
            </span>
          ))}
        </ArabicText>
      </SurfacePlate>
      <SlotRow slots={clusters} label={UI_COPY.teach.exampleWord} />
      <p className="text-center text-xs text-ink-muted">{UI_COPY.teach.edgeKey}</p>
      <div className="flex justify-center">
        <MarkedWord wordId={wordId} mark={(base) => letters.includes(base)} />
      </div>
      <HearWord wordId={wordId} />
    </CardFrame>
  );
}

/**
 * One non-connecting letter, shown with a real pair from a vetted word: the letter before it joins it
 * (`بَا`), but it leaves a gap before the next letter (`اب`). Both are pure cluster slices of the word.
 */
function ConnectRuleCard({ card, text, onContinue }: { card: Extract<TeachCard, { topic: "connect_rule" }>; text: TeachText; onContinue: () => void }) {
  const cells = [
    card.joined ? { key: "joined", label: UI_COPY.teach.joined as string, form: card.joined } : null,
    card.gapped ? { key: "gapped", label: UI_COPY.teach.gapAfter as string, form: card.gapped } : null,
  ].filter((c): c is { key: string; label: string; form: string } => c !== null);
  return (
    <CardFrame text={text} onContinue={onContinue} qa="connect-rule">
      <div className="grid grid-cols-2 gap-3">
        {cells.map((cell) => (
          <SurfacePlate key={cell.key} tone="elevated" padding="sm" className="flex flex-col items-center gap-1 px-2" data-qa={`connect-${cell.key}`}>
            <ArabicText className="text-[56px] text-ink">{cell.form}</ArabicText>
            <span className="text-center text-xs font-semibold text-ink-muted">{cell.label}</span>
          </SurfacePlate>
        ))}
      </div>
      <div className="flex justify-center">
        <MarkedWord wordId={card.wordId} mark={(base) => base === card.letter} />
      </div>
      <HearWord wordId={card.wordId} />
    </CardFrame>
  );
}

function DotsCard({ familyId, wordId, text, onContinue }: { familyId: DotFamilyId; wordId: WordId; text: TeachText; onContinue: () => void }) {
  const family = DOT_FAMILIES.find((f) => f.id === familyId)!;
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <div className="flex justify-center">
        <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-6" aria-label={UI_COPY.teach.baseShape}>
          <ArabicText variant="calligraphy" className="text-[72px] text-ink-muted">
            {family.base}
          </ArabicText>
          <span className="text-xs font-semibold text-ink-muted">{UI_COPY.teach.sameBaseShape}</span>
        </SurfacePlate>
      </div>
      <ul className="flex flex-col gap-2" aria-label={UI_COPY.teach.dotFamily}>
        {family.members.map((m) => (
          <li key={m.letter}>
            <SurfacePlate padding="sm" className="flex items-center gap-4 px-4 text-[15px]" data-member={m.letter}>
              <ArabicText variant="calligraphy" className="w-12 shrink-0 text-center text-[40px] text-learn">
                {m.letter}
              </ArabicText>
              <span className="font-bold text-ink">{describeDots(m)}</span>
              <span className="text-ink-muted">{letterByGlyph(m.letter)?.sound}</span>
            </SurfacePlate>
          </li>
        ))}
      </ul>
      <HearWord wordId={wordId} />
    </CardFrame>
  );
}

function VowelsCard({ vowels, wordId, text, onContinue }: { vowels: readonly VowelSign[]; wordId: WordId; text: TeachText; onContinue: () => void }) {
  const clusters = segmentLetters(WORDS[wordId].voweled);
  const signs = clusters.map((c, i) => vowelSign(c, clusters[i - 1]));
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <div dir="rtl" className="flex flex-wrap justify-center gap-2" aria-label={UI_COPY.teach.lettersAndVowels}>
        {clusters.map((c, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <SurfacePlate tone="elevated" padding="none" className={cn("flex h-20 w-16 items-center justify-center", vowels.includes(signs[i]) && "border-learn")}>
              <ArabicText variant="calligraphy" className="text-[38px] text-ink">
                {c}
              </ArabicText>
            </SurfacePlate>
            <span className={cn("text-xs font-semibold", vowels.includes(signs[i]) ? "text-learn" : "text-ink-muted")}>{VOWEL_SIGN_NOTES[signs[i]].name}</span>
          </div>
        ))}
      </div>
      <ul className="flex flex-col gap-1.5 text-[15px] text-ink" aria-label={UI_COPY.teach.newVowelMarks}>
        {vowels.map((v) => (
          <li key={v}>
            <SurfacePlate padding="sm" className="px-4">
              <span className="font-bold">{VOWEL_SIGN_NOTES[v].name}:</span> {VOWEL_SIGN_NOTES[v].how}
            </SurfacePlate>
          </li>
        ))}
      </ul>
      <HearWord wordId={wordId} />
    </CardFrame>
  );
}

function PatternCard({ pattern, wordId, text, onContinue }: { pattern: PatternId; wordId: WordId; text: TeachText; onContinue: () => void }) {
  const word = WORDS[wordId];
  const root = word.rootId ? ROOTS[word.rootId] : null;
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <div className="flex justify-center">
        <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-8" aria-label={UI_COPY.common.wordPattern}>
          <ArabicText variant="calligraphy" className="text-[64px] text-ink">
            {PATTERNS[pattern]}
          </ArabicText>
        </SurfacePlate>
      </div>
      {root ? (
        <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-2 px-4 text-[15px] text-ink">
          <ArabicText variant="calligraphy" className="text-2xl text-gold-lip">
            {root.letters.join("-")}
          </ArabicText>
          {uiText(UI_COPY.teach.patternGives, { core: root.core.toLowerCase(), english: word.english.toLowerCase() })}
        </SurfacePlate>
      ) : null}
    </CardFrame>
  );
}

function SoundsCard({ duelId, text, onContinue }: { duelId: keyof typeof ACOUSTIC_DUELS; text: TeachText; onContinue: () => void }) {
  const duel = ACOUSTIC_DUELS[duelId];
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <div className="grid gap-3 sm:grid-cols-2">
        {duel.contrast.map((l) => (
          <SurfacePlate key={l} tone="elevated" padding="sm" className="flex items-center gap-3 px-4">
            <ArabicText variant="calligraphy" className="w-12 shrink-0 text-center text-[44px] text-learn">
              {l}
            </ArabicText>
            <p className="text-[15px] text-ink">{letterByGlyph(l)?.sound}</p>
          </SurfacePlate>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {duel.pairs.map((pair, i) => (
          <div key={i} className="grid grid-cols-2 gap-3">
            {pair.map((syllable, side) => (
              <CeramicButton key={side} variant="neutral" size="lg" onClick={() => void playAudio(duelAudioKey(duelId, i, side as 0 | 1))} aria-label={uiText(UI_COPY.teach.hearSound, { n: i + 1, side: side === 0 ? "a" : "b" })}>
                <CustomGlyph name="speaker" size={18} />
                <ArabicText variant="calligraphy" className="text-[32px]">
                  {syllable}
                </ArabicText>
              </CeramicButton>
            ))}
          </div>
        ))}
      </div>
    </CardFrame>
  );
}

function CousinsCard({ rootId, wordIds, lookAlikeId, text, onContinue }: { rootId: RootId; wordIds: readonly WordId[]; lookAlikeId?: WordId; text: TeachText; onContinue: () => void }) {
  const root = ROOTS[rootId];
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-[15px] text-ink">
        <span className="font-bold">{UI_COPY.teach.cousins}</span>
        {wordIds.map((id) => (
          <ArabicRoles key={id} roles={wordLetterRoles(id)} className="text-[36px] text-ink" />
        ))}
        <span className="text-ink-muted">{UI_COPY.teach.share}</span>
        <ArabicText variant="calligraphy" className="text-2xl text-gold-lip">
          {root.letters.join("-")}
        </ArabicText>
      </SurfacePlate>
      {lookAlikeId ? (
        <SurfacePlate padding="sm" className="flex flex-wrap items-center justify-center gap-x-3 px-4 text-[15px] text-ink">
          <span className="font-bold">{UI_COPY.teach.lookAlike}</span>
          <ArabicText variant="calligraphy" className="text-[36px] text-ink">
            {WORDS[lookAlikeId].voweled}
          </ArabicText>
          <span className="text-ink-muted">{UI_COPY.teach.lookAlikeLine}</span>
        </SurfacePlate>
      ) : null}
    </CardFrame>
  );
}

function GlueCard({ glueIds, article, text, onContinue }: { glueIds: readonly GlueId[]; article: boolean; text: TeachText; onContinue: () => void }) {
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <div className="flex flex-wrap justify-center gap-3" aria-label={UI_COPY.teach.everydayWords}>
        {glueIds.map((id) => (
          <CeramicButton key={id} variant="neutral" size="lg" onClick={() => void playAudio(glueAudioKey(id))} aria-label={uiText(UI_COPY.common.hearQuoted, { what: GLUE_WORDS[id].english })} data-glue={id}>
            <ArabicText variant="calligraphy" className="text-[30px]">
              {GLUE_WORDS[id].text}
            </ArabicText>
            <span className="text-sm text-ink-muted">{GLUE_WORDS[id].english}</span>
          </CeramicButton>
        ))}
        {article ? (
          <CeramicButton variant="neutral" size="lg" onClick={() => void playAudio(ARTICLE_AUDIO_KEY)} aria-label={uiText(UI_COPY.common.hearQuoted, { what: DEFINITE_PREFIX.english })} data-article="1">
            <ArabicText variant="calligraphy" className="text-[30px]">
              {DEFINITE_PREFIX.text}
            </ArabicText>
            <span className="text-sm text-ink-muted">{uiText(UI_COPY.teach.articleCaption, { english: DEFINITE_PREFIX.english })}</span>
          </CeramicButton>
        ) : null}
      </div>
    </CardFrame>
  );
}

/** `الـ` on its own, then the `الـ` word from a vetted phrase with the article colored (one ArabicText keeps the join). */
function ArticleCard({ wordId, tokenIndex, text, onContinue }: { wordId: WordId; tokenIndex: number; text: TeachText; onContinue: () => void }) {
  const token = splitArabicTokens(WORDS[wordId].phraseVoweled)[tokenIndex] ?? "";
  const { article, stem } = splitDefiniteArticle(token);
  const isWord = stem === WORDS[wordId].voweled;
  const audioKey = phraseAudioKey(wordId);
  useLessonKeys({ onSpace: () => void playAudio(audioKey) });
  return (
    <CardFrame text={text} onContinue={onContinue} qa="article-card">
      <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-2 px-6">
        {/* The article is neutral ink (gold and green are kept for root and pattern letters); the rest of the word is quieter. */}
        <ArabicText className="text-[52px] text-ink">{DEFINITE_PREFIX.text}</ArabicText>
        <ArabicSegments
          className="text-[44px] text-ink"
          segments={[
            { text: article, marked: true, tone: "ink" },
            { text: stem, marked: true, tone: "muted" },
          ]}
        />
        {isWord ? <p className="text-sm text-ink-muted">{uiText(UI_COPY.teach.theWord, { english: WORDS[wordId].english.toLowerCase() })}</p> : null}
      </SurfacePlate>
      <CeramicButton variant="neutral" size="md" className="self-center" onClick={() => void playAudio(audioKey)} aria-label={UI_COPY.teach.hearInPhrase}>
        <CustomGlyph name="speaker" size={20} />
        {UI_COPY.teach.hearInPhrase}
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          {UI_COPY.keys.space}
        </span>
      </CeramicButton>
    </CardFrame>
  );
}

/**
 * Sun-letter note (L2-4): in `النَّاظِر` the `ل` of `الـ` is silent and blends into the doubled `ن`,
 * so it is said *an-nāẓir*. Shown before the first phrase whose audio has it, so the learner never
 * mistakes the missing “l” for an audio bug.
 */
/**
 * The sun-letter blend as a heard contrast: two definite forms side by side in neutral ink (the clear-l word on
 * the right, as Arabic reads), each tap-to-hear with its own clip and labeled `translit · label`
 * (`al-kātib · clear l`, `an-nāẓir · blended l`). Nothing plays until tapped.
 */
function ArticleBlendStrip({ clear, blended, labels }: { clear: WordId; blended: WordId; labels?: EarContrastLabels }) {
  const sides = [
    { wordId: clear, label: labels?.plain, side: "clear" },
    { wordId: blended, label: labels?.hard, side: "blended" },
  ];
  return (
    <SurfacePlate padding="sm" className="flex flex-col gap-2 px-3" data-qa="article-blend">
      <p className="text-center text-sm font-bold text-ink">{LESSON_UI.hearDifference}</p>
      <div dir="rtl" className="grid grid-cols-2 gap-2">
        {sides.map(({ wordId, label, side }) => {
          const form = definiteForm(wordId) ?? WORDS[wordId].voweled;
          const translit = definiteTransliteration(wordId) ?? "";
          const key = definiteAudioKey(wordId);
          return (
            <CeramicButton
              key={side}
              variant="neutral"
              onClick={() => (key ? void playAudio(key) : undefined)}
              aria-label={uiText(UI_COPY.common.hear, { what: `${translit}${label ? `, ${label}` : ""}` })}
              data-qa="blend-play"
              data-side={side}
              className="h-auto min-w-0 flex-col gap-0 px-2 py-1.5"
            >
              <span className="flex items-center gap-1.5">
                <CustomGlyph name="speaker" size={16} className="text-ink-muted" />
                <ArabicText className="text-[34px] text-ink">{form}</ArabicText>
              </span>
              <span dir="ltr" className="flex items-baseline justify-center gap-x-1 text-center text-xs font-semibold whitespace-nowrap text-ink-muted" data-qa="blend-label">
                <i className="pr-px">{translit}</i>
                {label ? (
                  <>
                    <span aria-hidden>·</span>
                    <CopyText line={label} />
                  </>
                ) : null}
              </span>
            </CeramicButton>
          );
        })}
      </div>
    </SurfacePlate>
  );
}

function SunLetterCard({ card, text, onContinue }: { card: Extract<TeachCard, { topic: "sun_letter" }>; text: TeachText; onContinue: () => void }) {
  if (card.fromBare) {
    return (
      <CardFrame text={text} onContinue={onContinue} qa="sun-letter">
        <BareToDefinite wordId={card.wordId} />
        {card.points ? <SoundPoints points={card.points} /> : null}
      </CardFrame>
    );
  }
  if (card.contrastWith) {
    return (
      <CardFrame text={text} onContinue={onContinue} qa="sun-letter">
        <ArticleBlendStrip clear={card.contrastWith} blended={card.wordId} labels={card.contrastLabels} />
      </CardFrame>
    );
  }
  return <SunLetterPhraseCard card={card} text={text} onContinue={onContinue} />;
}

/**
 * The word, then the same word with `الـ` (دَارِس → الدَّارِس), right to left as Arabic reads: two tap-to-hear
 * buttons in neutral ink, each with its transliteration (the definite side adds its meaning). Nothing plays
 * until tapped.
 */
function BareToDefinite({ wordId }: { wordId: WordId }) {
  const bare = wordRefInfo(wordId);
  const definite = wordRefInfo(wordId, undefined, "definite");
  const side = (info: typeof bare, which: "bare" | "definite", caption: string) => (
    <CeramicButton
      variant="neutral"
      onClick={() => void playAudio(info.audioKey)}
      aria-label={uiText(UI_COPY.common.hear, { what: caption })}
      data-qa="blend-play"
      data-side={which}
      className="h-auto min-w-0 flex-1 flex-col gap-0 px-2 py-1.5"
    >
      <span className="flex items-center gap-1.5">
        <CustomGlyph name="speaker" size={16} className="text-ink-muted" />
        <ArabicText className="text-[36px] text-ink">{info.voweled}</ArabicText>
      </span>
      <span dir="ltr" className="text-center text-xs font-semibold text-ink-muted" data-qa="blend-label">
        {caption}
      </span>
    </CeramicButton>
  );
  return (
    <SurfacePlate padding="sm" className="px-3" data-qa="bare-to-definite">
      <div dir="rtl" className="flex items-center gap-2">
        {side(bare, "bare", bare.transliteration)}
        <CustomGlyph name="arrowRight" size={20} className="shrink-0 rotate-180 text-ink-muted" />
        {side(definite, "definite", `${definite.transliteration}, ${definite.meaning.toLowerCase()}`)}
      </div>
    </SurfacePlate>
  );
}

/** A sound note's labeled lines, one per row on one flat plate: the label bold, then the line. */
function SoundPoints({ points }: { points: readonly SoundPoint[] }) {
  return (
    <SurfacePlate padding="sm" className="flex flex-col divide-y divide-line px-4" data-qa="sound-points">
      {points.map((p, i) => (
        <p key={i} className="py-2 text-[15px] leading-relaxed text-ink">
          <span className="font-extrabold">
            <CopyText line={p.label} />:
          </span>{" "}
          <CopyText line={p.text} />
        </p>
      ))}
    </SurfacePlate>
  );
}

/** The sun-letter card without an ear contrast: the phrase token with الـ marked, tap-to-hear in its phrase. */
function SunLetterPhraseCard({ card, text, onContinue }: { card: Extract<TeachCard, { topic: "sun_letter" }>; text: TeachText; onContinue: () => void }) {
  const { wordId, tokenIndex } = card;
  const token = splitArabicTokens(WORDS[wordId].phraseVoweled)[tokenIndex] ?? "";
  const { article, stem } = splitDefiniteArticle(token);
  const audioKey = phraseAudioKey(wordId);
  useLessonKeys({ onSpace: () => void playAudio(audioKey) });
  return (
    <CardFrame text={text} onContinue={onContinue}>
      <div className="flex justify-center">
        <ArabicSegments className="text-[52px] text-ink" segments={[{ text: article, marked: true }, { text: stem }]} />
      </div>
      <CeramicButton variant="neutral" size="md" className="self-center" onClick={() => void playAudio(audioKey)} aria-label={UI_COPY.teach.hearThePhrase}>
        <CustomGlyph name="speaker" size={20} />
        {UI_COPY.teach.hearInPhrase}
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          {UI_COPY.keys.space}
        </span>
      </CeramicButton>
    </CardFrame>
  );
}

/**
 * Renders one Micro-Teach Beat (SPEC §10A). Copy comes resolved on the step (`text`: shared templates,
 * or the manifest's note); every Arabic string comes from the card or the data files.
 */
export function TeachBeat({ card, text, onContinue }: { card: TeachCard; text: TeachText; onContinue: () => void }) {
  switch (card.topic) {
    case "letters":
      return (
        <LettersCard
          letters={card.letters}
          wordId={card.wordId}
          dots={card.dots}
          contrast={card.contrast}
          contrastNote={card.contrastNote}
          contrastLabels={card.contrastLabels}
          cardNotes={card.cardNotes}
          cardForms={card.cardForms}
          isolatedOnly={card.isolatedOnly}
          familyRow={card.familyRow}
          text={text}
          onContinue={onContinue}
        />
      );
    case "joins":
      return <JoinsCard letters={card.letters} wordId={card.wordId} text={text} onContinue={onContinue} />;
    case "forms":
      return <FormsCard card={card} text={text} onContinue={onContinue} />;
    case "connect_rule":
      return <ConnectRuleCard card={card} text={text} onContinue={onContinue} />;
    case "dots":
      return <DotsCard familyId={card.familyId} wordId={card.wordId} text={text} onContinue={onContinue} />;
    case "vowels":
      return <VowelsCard vowels={card.vowels} wordId={card.wordId} text={text} onContinue={onContinue} />;
    case "vowel_pair":
      return (
        <CardFrame text={text} onContinue={onContinue}>
          <VowelPairCard pairId={card.pairId} />
        </CardFrame>
      );
    case "pattern":
      return <PatternCard pattern={card.pattern} wordId={card.wordId} text={text} onContinue={onContinue} />;
    case "sounds":
      return <SoundsCard duelId={card.duelId} text={text} onContinue={onContinue} />;
    case "cousins":
      return <CousinsCard rootId={card.rootId} wordIds={card.wordIds} lookAlikeId={card.lookAlikeId} text={text} onContinue={onContinue} />;
    case "glue":
      return <GlueCard glueIds={card.glueIds} article={card.article} text={text} onContinue={onContinue} />;
    case "article":
      return <ArticleCard wordId={card.wordId} tokenIndex={card.tokenIndex} text={text} onContinue={onContinue} />;
    case "sun_letter":
      return <SunLetterCard card={card} text={text} onContinue={onContinue} />;
  }
}
