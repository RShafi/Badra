"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { Fragment, useEffect, useRef, useState } from "react";
import { ArabicRoles, ArabicSegments, ArabicText, CeramicButton, ceramicButtonClass, CustomGlyph, ROLE_TONE, SurfacePlate, WordTile } from "@/components/ceramic";
import { ARTICLE_AUDIO_KEY, definiteAudioKey, glueAudioKey, phraseAudioKey, sentenceAudioKey, wordAudioKey } from "@/data/audioManifest";
import { definiteForm, joinedWaForm } from "@/data/entities/lexicon";
import { wordRefInfo } from "@/data/entities/wordRef";
import { PATTERN_ENTITIES, familyPatternRows, type FamilyRowKey } from "@/data/entities/patterns";
import { letterByGlyph } from "@/data/entities/letters";
import { LESSONS, LESSONS_BY_ID, lessonLabel } from "@/data/mvpCurriculum";
import { DEFINITE_PREFIX, GLUE_IDS, GLUE_WORDS, ROOTS, WORDS, WORD_IDS, glueGloss } from "@/data/mvpLexicon";
import { isGlossaryId, letterGlossaryIds } from "@/data/entities/glossary";
import { GlossaryTerm } from "@/components/ui/GlossaryTerm";
import { CopyScopeProvider, useCopyScope } from "@/components/ui/CopyScope";
import { WordRef, type PopoverTile } from "@/components/ui/WordRef";
import { RootRef } from "@/components/ui/RootRef";
import { LESSON_UI } from "@/data/promptTemplates";
import type { GlueId, PatternId, RootId, WordId } from "@/data/types";
import { copyText, resolveCopy, type CopyLine } from "@/data/copy";
import { wordLetterRoles } from "@/data/entities/patterns";
import { contextualCluster, letterClusters, letterForms, splitDefiniteArticle, stripPunctuation } from "@/engine/arabicUtils";
import type { FamilyStack } from "@/data/lessons";
import { BLANK_FILL_SEP, blankFills, blankTemplateParts, passageSentences, type LessonStep, type LookAlikePair, type PhraseCheck as PhraseCheckData, type StoryDisplay } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { chunkLineGroups, chunkPlayback, phraseChunks, phraseWords } from "@/lib/phrasePlayback";
import { cn } from "@/lib/cn";
import { CopyText, guidedFeedback, guidedHeadline, promptTitle } from "./CopyText";
import { ExerciseFooter, ExercisePrompt, FeedbackLines, ListenButton, OptionButton, OptionGrid, TextTileOption, WordOption } from "./exercises/ExerciseParts";
import { SoundDotMatch } from "./exercises/SoundDotMatch";
import { useChoiceExercise, type ExerciseOutcome, type ExerciseProps } from "./exercises/useChoiceExercise";
import { PatternLegend, PatternWord, firstGloss } from "./PatternWord";
import { RoleKey } from "@/components/ui/RoleKey";
import { FooterAction, FooterFeedback } from "./LessonFooter";
import { TeachFrame } from "./TeachBeat";
import { EnglishToggle, PLAYING, RootLetterRow, StoryPassage, pause, useAlive, usePhraseRuns } from "./ReadAlong";

export { EnglishToggle };

type Step<K extends LessonStep["kind"]> = Extract<LessonStep, { kind: K }>;

const GAP_MS = 350;
/** Event-time clock (only ever called from click / key handlers and effects). */
const clock = () => performance.now();

/**
 * Plays clips one after another through the audio mutex, only ever from a tap. Stops as soon as one
 * doesn't finish (another clip took over, sound is off, or the step unmounted).
 */
async function playInOrder(keys: readonly string[], alive: () => boolean) {
  for (const [i, key] of keys.entries()) {
    if (!alive()) return;
    if (i > 0) await pause(GAP_MS);
    if (!alive()) return;
    if ((await playAudio(key)) !== "ended") return;
  }
}

const STORY_TITLE = "block text-[17px] leading-relaxed font-bold text-ink lg:text-lg";

/* ---------- Story (guided card) ---------- */

/**
 * A guided card: its copy (as the title, or as the body under a short title), then what it shows. All
 * Arabic is read from the data files; nothing plays until the learner taps.
 */
export function StoryCard({ step, onContinue }: { step: Step<"story">; onContinue: () => void }) {
  // Opt-in: a phrase with English choices is an active comprehension check (no English before Check).
  if (step.display.type === "phrase" && step.display.check) return <PhraseCheck step={step} display={step.display} check={step.display.check} onContinue={onContinue} />;
  // A phrase card under a heading: the heading stays one line on a phone and the note under it is a compact muted line.
  const compact = Boolean(step.title) && step.display.type === "phrase";
  const noteClass = compact ? "block leading-snug text-mut" : "block text-[15px] leading-relaxed text-ink";
  const copy = <CopyText line={step.copy} className={step.title ? noteClass : STORY_TITLE} />;
  return (
    <TeachFrame eyebrow={step.eyebrow} title={step.title ? <CopyText line={step.title} /> : copy} body={step.title ? copy : undefined} onContinue={onContinue} compact={compact}>
      <div data-qa={`story-${step.display.type}`} className="flex flex-col items-center gap-4">
        <StoryBody display={step.display} />
      </div>
    </TeachFrame>
  );
}

function StoryBody({ display }: { display: StoryDisplay }) {
  switch (display.type) {
    case "words":
      return <WordRow wordIds={display.wordIds} hideGloss={display.hideGloss} mystery={display.mystery} />;
    case "pattern":
      return display.compare ? <PatternCompare wordIds={display.wordIds} glosses={display.compareGloss} /> : <PatternPlate pattern={display.pattern} wordIds={display.wordIds} rootId={display.rootId} />;
    case "root":
      return <RootPlate rootId={display.rootId} />;
    case "phrase":
      return <PhrasePlate wordId={display.wordId} wholeClip={display.wholeClip} />;
    case "families":
      return display.stack ? <FamilyStackView families={display.families} stack={display.stack} extras={display.extras} /> : <FamilyGrid families={display.families} extras={display.extras} />;
    case "story":
      return <StoryPassage lessonId={display.lessonId} fullPassage={display.fullPassage} rootLens={display.rootLens} />;
    case "roots":
      return <RootsPlate rootIds={display.rootIds} />;
  }
}

/**
 * Root families named for a calm opener: each root's letters in neutral ink (a root popover on tap: its
 * meaning and words taught so far), first root on the right, with the lessons that taught it. No words,
 * no story: nothing to give away.
 */
function RootsPlate({ rootIds }: { rootIds: readonly RootId[] }) {
  return (
    <div dir="rtl" className="flex w-full justify-center gap-2 lg:gap-3" data-qa="roots-preview">
      {rootIds.map((id) => {
        const lessons = LESSONS.filter((l) => l.rootFocus === id).map((l) => lessonLabel(l.id));
        return (
          <SurfacePlate key={id} padding="sm" className="flex max-w-44 min-w-0 flex-1 basis-0 flex-col items-center gap-0.5 px-2 lg:px-4" data-qa="preview-root" data-root={id}>
            <RootRef rootId={id} text={ROOTS[id].letters.join("-")} arClassName="mx-0 text-[32px]! text-ink! lg:text-[36px]!" heading />
            <span dir="ltr" className="text-center text-xs leading-tight font-semibold text-ink-muted">
              {lessons.length > 1 ? uiText(UI_COPY.read.lessonsList, { lessons: lessons.join(` ${UI_COPY.read.and} `) }) : uiText(UI_COPY.read.lessonOne, { lesson: lessons[0] })}
            </span>
          </SurfacePlate>
        );
      })}
    </div>
  );
}

/** A family-comparison row's label: the pattern's tag and its cue, or the verb / no-pattern row label. */
function FamilyRowLabel({ rowKey }: { rowKey: FamilyRowKey }) {
  const pattern = rowKey === "verb" || rowKey === "other" ? null : PATTERN_ENTITIES[rowKey];
  const title = pattern ? pattern.tagLabel : rowKey === "verb" ? LESSON_UI.familyRowVerb : LESSON_UI.familyRowOther;
  return (
    <div dir="ltr" className="flex min-w-0 flex-col items-center justify-center gap-0.5 text-center" data-qa="family-row-label" data-row={rowKey}>
      <span className="text-xs leading-tight font-bold text-ink lg:text-sm">{title}</span>
      {pattern ? <CopyText line={pattern.rowCue} className="text-[11px] leading-tight text-ink-muted lg:text-xs" arClassName="text-[2em]! text-learn!" /> : null}
    </div>
  );
}

/**
 * Word families side by side: one column per root (the first family on the right, as Arabic reads), its
 * words aligned strictly by pattern (`familyPatternRows`): each row is one pattern, labeled in the middle,
 * and a family with no word for it shows an empty slot, so two different patterns never share a row.
 * Every word is a tap-to-hear tile colored by the shared role rule: root letters gold, pattern letters
 * green. Nothing plays on its own.
 */
function FamilyGrid({ families, extras }: Pick<Extract<StoryDisplay, { type: "families" }>, "families" | "extras">) {
  const rows = familyPatternRows(families);
  // Two families: the label sits between them. Otherwise it heads its row.
  const between = families.length === 2;
  const columns = between ? "minmax(0, 1fr) minmax(4.75rem, 7.5rem) minmax(0, 1fr)" : `repeat(${families.length}, minmax(0, 1fr))`;
  const cell = (id: WordId | null, rowKey: FamilyRowKey, slot: string) =>
    id ? (
      <CeramicButton
        key={id}
        variant="neutral"
        onClick={() => void playAudio(wordAudioKey(id))}
        aria-label={uiText(UI_COPY.common.hear, { what: WORDS[id].english })}
        data-qa="family-word"
        data-word={id}
        data-row={rowKey}
        className="h-auto min-w-0 flex-col gap-0 px-1.5! py-2 lg:px-2!"
      >
        <ArabicRoles className="text-[30px] text-ink lg:text-[40px]" roles={wordLetterRoles(id)} show={["root", "pattern"]} />
        <span className="text-xs font-semibold text-ink-muted">{firstGloss(id)}</span>
      </CeramicButton>
    ) : (
      <span key={slot} className="well flex min-h-16 items-center justify-center rounded-xl px-1 text-center text-xs font-semibold text-mut" data-qa="family-empty" data-row={rowKey}>
        {LESSON_UI.familyEmpty}
      </span>
    );
  return (
    <div className="flex w-full flex-col items-center gap-2" data-qa="family-grid">
      <div dir="rtl" className="grid w-full max-w-xl items-stretch gap-x-2 gap-y-2.5 lg:gap-x-3" style={{ gridTemplateColumns: columns }}>
        {families.map((f, i) => [
          // Each root heading opens its own root popover (letters, core meaning, its words taught so far).
          <span key={`root-${f.rootId}`} className="flex justify-center" data-qa="family-root" data-root={f.rootId}>
            <RootRef rootId={f.rootId} text={ROOTS[f.rootId].letters.join("-")} arClassName="mx-0 text-[30px]! text-gold-lip! lg:text-[34px]!" heading />
          </span>,
          between && i === 0 ? <span key="root-gap" aria-hidden /> : null,
        ])}
        {rows.map((row, r) =>
          between
            ? [cell(row.cells[0], row.key, `${r}-0`), <FamilyRowLabel key={`label-${r}`} rowKey={row.key} />, cell(row.cells[1], row.key, `${r}-1`)]
            : [
                <div key={`label-${r}`} className="col-span-full">
                  <FamilyRowLabel rowKey={row.key} />
                </div>,
                ...row.cells.map((id, c) => cell(id, row.key, `${r}-${c}`)),
              ],
        )}
      </div>
      <PatternLegend showRoot />
      {extras ? <EverydayWords extras={extras} /> : null}
    </div>
  );
}

/**
 * Root families as one scannable stack (same layout at every width, one column, never a grid): for each
 * family, the gold root on top with a muted subtitle, then one full-width tap-to-hear row per word (role label
 * and gloss on the left, the word on the right, root letters gold and pattern letters green, with a speaker).
 * The Root / Pattern key sits right under the first row that draws both colors, where the learner first needs
 * it. Each root plate opens the same root popover as a story preview's root card (letters, core meaning, its
 * words). The labels are the manifest's human copy. Nothing plays until a row is tapped.
 */
function FamilyStackView({
  families,
  stack,
  extras,
}: {
  families: ReadonlyArray<{ rootId: RootId; wordIds: readonly WordId[] }>;
  stack: FamilyStack;
  extras?: Extract<StoryDisplay, { type: "families" }>["extras"];
}) {
  const rowText = (id: WordId) => (stack.rows[id]?.definite ? definiteForm(id) : null) ?? WORDS[id].voweled;
  const twoColors = (id: WordId) => {
    const roles = new Set(wordLetterRoles(id, rowText(id)).map((c) => c.role));
    return roles.has("root") && roles.has("pattern");
  };
  // One Root / Pattern key, once, at the top of the stack: only when some row shows both colors.
  const showKey = families.some((f) => stackRowIds(f.wordIds).some(twoColors));
  return (
    <div className={cn("flex w-full max-w-xl min-w-0 flex-col items-stretch", families.length > 1 ? "gap-6" : "gap-3")} data-qa="family-stack">
      {showKey ? (
        <div className="-mb-2 flex justify-center" data-qa="family-key">
          <RoleKey />
        </div>
      ) : null}
      {families.map((f) => (
        <FamilyStackFamily
          key={f.rootId}
          rootId={f.rootId}
          wordIds={f.wordIds}
          subtitle={typeof stack.subtitle === "string" ? stack.subtitle : (stack.subtitle[f.rootId] ?? "")}
          rows={stack.rows}
        />
      ))}
      {extras ? <EverydayWords extras={extras} /> : null}
    </div>
  );
}

/** A stack family's rows in the shared pattern order (verb, then each pattern), like every family wrap-up. */
const stackRowIds = (wordIds: readonly WordId[]): WordId[] => familyPatternRows([{ wordIds }]).flatMap((r) => r.cells.filter((id): id is WordId => id !== null));

/** One family of a stack: its root plate (a root popover), then its rows. */
function FamilyStackFamily({ rootId, wordIds, subtitle, rows }: { rootId: RootId; wordIds: readonly WordId[]; subtitle: CopyLine; rows: FamilyStack["rows"] }) {
  const stack = { subtitle, rows };
  return (
    <section className="flex min-w-0 flex-col items-stretch gap-3" data-qa="family-stack-family" data-root={rootId}>
      <SurfacePlate padding="sm" className="flex flex-col items-center gap-0.5 px-4 text-center" data-qa="family-root" data-root={rootId}>
        {/* The root letters, right to left, with an English-font separator so the dots never read as nuqta; tap for the root popover. */}
        <RootRef rootId={rootId} heading trigger={<RootLetterRow rootId={rootId} />} />
        <CopyText line={stack.subtitle} className="text-sm font-semibold text-ink-muted" />
      </SurfacePlate>
      {/* Rows follow the shared pattern order (verb, then each pattern), like every family wrap-up. */}
      {stackRowIds(wordIds).map((id) => {
        const row = stack.rows[id];
        // A definite row shows the vetted definite form (النَّاظِر: الـ plain ink, root gold, pattern green) and plays its clip.
        const definite = row?.definite ? definiteForm(id) : null;
        const text = definite ?? WORDS[id].voweled;
        const key = (definite ? definiteAudioKey(id) : null) ?? wordAudioKey(id);
        return (
          <CeramicButton
            key={id}
            variant="neutral"
            onClick={() => void playAudio(key)}
            // The label reads the row's own gloss (e.g. "The observer" for النَّاظِر), as the screen shows it.
            aria-label={uiText(UI_COPY.common.hear, { what: row ? copyText(row.gloss) : WORDS[id].english })}
            data-qa="family-word"
            data-word={id}
            data-definite={definite ? "1" : undefined}
            className="h-auto min-h-22 w-full min-w-0 justify-between! gap-3 px-4! py-2"
          >
            <span dir="ltr" className="flex min-w-0 flex-col items-start text-left">
              <span className="text-xs font-bold text-ink-muted" data-qa="family-role">
                {row ? <CopyText line={row.role} /> : null}
              </span>
              <span className="text-[15px] font-bold text-ink lg:text-base" data-qa="family-gloss">
                {row ? <CopyText line={row.gloss} /> : null}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <CustomGlyph name="speaker" size={18} className="text-ink-muted" />
              <ArabicRoles className="text-[36px] text-ink lg:text-[44px]" roles={wordLetterRoles(id, text)} show={["root", "pattern"]} />
            </span>
          </CeramicButton>
        );
      })}
    </section>
  );
}

/**
 * Words outside the root families (e.g. بَاب), then `الـ`, then glue words: plain tiles with their meaning,
 * tap to hear (`الـ` plays its own clip, `al`).
 */
function EverydayWords({ extras }: { extras: NonNullable<Extract<StoryDisplay, { type: "families" }>["extras"]> }) {
  const tile = "h-auto min-w-20 flex-col gap-0 px-3 py-2";
  const word = (id: WordId) => (
    <CeramicButton key={id} variant="neutral" onClick={() => void playAudio(wordAudioKey(id))} aria-label={uiText(UI_COPY.common.hear, { what: WORDS[id].english })} data-qa="extra-word" data-word={id} className={tile}>
      <ArabicText className="text-[34px] text-ink lg:text-[40px]">{WORDS[id].voweled}</ArabicText>
      <span className="text-xs font-semibold text-ink-muted">{firstGloss(id)}</span>
    </CeramicButton>
  );
  const glue = (id: GlueId) => (
    <CeramicButton key={id} variant="neutral" onClick={() => void playAudio(glueAudioKey(id))} aria-label={uiText(UI_COPY.common.hear, { what: GLUE_WORDS[id].english })} data-qa="extra-word" data-glue={id} className={tile}>
      <ArabicText className="text-[34px] text-ink lg:text-[40px]">{GLUE_WORDS[id].text}</ArabicText>
      <span className="text-xs font-semibold text-ink-muted">{GLUE_WORDS[id].english}</span>
    </CeramicButton>
  );
  return (
    <div className="flex w-full flex-col items-center gap-2 pt-2" data-qa="everyday-words">
      <p className="text-sm font-semibold text-ink-muted">{LESSON_UI.everydayWords}</p>
      <div dir="rtl" className="flex flex-wrap justify-center gap-2.5">
        {(extras.words ?? []).map(word)}
        {extras.article ? (
          <CeramicButton variant="neutral" onClick={() => void playAudio(ARTICLE_AUDIO_KEY)} aria-label={uiText(UI_COPY.common.hear, { what: DEFINITE_PREFIX.english })} data-qa="extra-word" data-article="1" className={tile}>
            <ArabicText className="text-[34px] text-ink lg:text-[40px]">{DEFINITE_PREFIX.text}</ArabicText>
            <span className="text-xs font-semibold text-ink-muted">{DEFINITE_PREFIX.english}</span>
          </CeramicButton>
        ) : null}
        {(extras.glue ?? []).map(glue)}
      </div>
    </div>
  );
}

/**
 * Word tiles with their meaning; tap one to hear it, or play them in order. Laid out right to left, so the
 * first word played is the rightmost tile. A `hideGloss` word shows "New word" instead of its meaning (a later
 * step asks for it). Nothing plays on its own.
 */
/** Preview tiles: three words fit one row on a 390px phone (narrower tiles there), in reading order; four go two by two. */
const PREVIEW_TILE = "min-w-[9.5rem] lg:min-w-40";
const PREVIEW_TILE_3 = "w-[6.75rem] min-w-0! px-1! sm:w-auto sm:min-w-[9.5rem]! sm:px-3! lg:min-w-40!";

export function WordRow({ wordIds, rootLetters, hideGloss, mystery }: { wordIds: readonly WordId[]; rootLetters?: readonly string[]; hideGloss?: readonly WordId[]; mystery?: boolean }) {
  const alive = useAlive();
  const keys = wordIds.map(wordAudioKey);
  const playAll = () => void playInOrder(keys, alive);
  useLessonKeys({ onSpace: playAll });
  const tileClass = wordIds.length === 3 ? PREVIEW_TILE_3 : PREVIEW_TILE;
  return (
    <>
      <div dir="rtl" className={cn("flex flex-wrap justify-center", wordIds.length === 3 ? "gap-2 sm:gap-3" : "gap-3")} data-qa="story-words">
        {wordIds.map((id) => {
          const w = WORDS[id];
          const english = hideGloss?.includes(id) ? LESSON_UI.newWord : w.english;
          const badge = mystery && hideGloss?.includes(id);
          return (
            <WordTile
              key={id}
              stars={1}
              voweled={w.voweled}
              english={badge ? <MysteryBadge /> : english}
              rootLetters={rootLetters}
              showStars={false}
              size="lg"
              className={tileClass}
              onClick={() => void playAudio(wordAudioKey(id))}
              // `mystery`: a hidden word shows a quiet `?` badge where its meaning would be, and its own accessible name.
              aria-label={badge ? UI_COPY.common.hearMysteryWord : uiText(UI_COPY.common.hear, { what: english })}
              data-qa="story-word"
              data-hidden={badge ? "mystery" : english === LESSON_UI.newWord ? "new" : undefined}
            />
          );
        })}
      </div>
      <CeramicButton variant="neutral" size="md" onClick={playAll} data-qa="story-play">
        <CustomGlyph name="speaker" size={20} />
        {wordIds.length > 1 ? UI_COPY.common.hearThemInOrder : UI_COPY.common.hearIt}
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          {UI_COPY.keys.space}
        </span>
      </CeramicButton>
    </>
  );
}

/** A preview tile's `?` in place of a hidden word's meaning: a small centered pill, muted ring and ink, the same height as a gloss line. */
function MysteryBadge() {
  return (
    <span aria-hidden className="inline-flex h-5 min-w-7 items-center justify-center rounded-full border border-line2 px-2 text-xs leading-none font-bold text-mut" data-qa="mystery-badge">
      {LESSON_UI.mysteryMark}
    </span>
  );
}

/**
 * A pattern note: words that share one pattern, side by side (first on the right), each in its own card with its
 * root letters gold and pattern letters green, tap the word to hear it, its caption opens the word popover. The
 * “● Root ● Pattern” key sits under them, since both colors show.
 */
function PatternCompare({ wordIds, glosses }: { wordIds: readonly WordId[]; glosses?: Partial<Record<WordId, string>> }) {
  return (
    <div className="flex flex-col items-center gap-2" data-qa="pattern-compare">
      <div dir="rtl" className="flex flex-wrap justify-center gap-3">
        {wordIds.map((id) => (
          <PatternWord key={id} wordId={id} caption={glosses?.[id] ?? firstGloss(id)} showRoot lookup />
        ))}
      </div>
      <PatternLegend showRoot />
    </div>
  );
}

/** A word pattern's vetted template, then example words with the root letters colored. */
function PatternPlate({ pattern, wordIds, rootId }: { pattern: PatternId; wordIds: readonly WordId[]; rootId: RootId | null }) {
  const p = PATTERN_ENTITIES[pattern];
  return (
    <>
      <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-8" aria-label={UI_COPY.common.wordPattern} data-pattern={pattern}>
        <ArabicText className="text-[56px] text-ink">{p.arabicTemplate}</ArabicText>
        <span className="text-xs font-semibold text-ink-muted">{uiText(UI_COPY.common.patternCaption, { category: p.categoryLabel.toLowerCase() })}</span>
      </SurfacePlate>
      <WordRow wordIds={wordIds} rootLetters={rootId ? ROOTS[rootId].letters : undefined} />
    </>
  );
}

function RootPlate({ rootId }: { rootId: RootId }) {
  const root = ROOTS[rootId];
  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-1 px-6">
      <ArabicText className="text-[56px] text-gold-lip">{root.letters.join("-")}</ArabicText>
      <p className="text-[15px] font-semibold text-ink-muted">“{root.core.toLowerCase()}”</p>
    </SurfacePlate>
  );
}

/**
 * A vetted phrase: tap any word to hear it, hear the whole phrase word by word, toggle its English.
 * "Hear phrase" (in the card's control row, beside Show English) plays each word's clip in logical reading order (index 0 first, shown
 * rightmost) and marks the word that is playing; tapping a word, stepping back or leaving cancels it.
 */
/** A phrase tile's lookup label: the word's English as the lexicon writes it, with “the” for a definite token (the book). */
function phraseLookupLabel(wordId: WordId, form: "bare" | "definite" | "wa"): string {
  // A word joined to its وَ: the popover's own meaning (and he studied), from the same vetted data.
  if (form === "wa") return wordRefInfo(wordId, undefined, "wa").meaning;
  const english = WORDS[wordId].english.toLowerCase();
  return form === "definite" ? `the ${english.replace(/^(?:a|an|the)\s+/, "")}` : english;
}

/**
 * A phrase card's active comprehension check (`phrase_read` with `choices`): the heading and its note, the phrase
 * card with no English before Check (tiles and "Hear phrase" still play), full-width English choices, and the
 * shared Check / feedback / Continue dock. After Check the word glosses and their lookups come back. Ungraded.
 * `lockedWords`: before Check only those tiles stay play-only; the others are peek tiles (play + popover).
 * `blankTemplate`: the English sentence sits between the card and the choices, its blanks filled by the picked
 * choice (and by the right answer after Check); every blank keeps one width, so a pick never reflows the page.
 */
function PhraseCheck({ step, display, check, onContinue }: { step: Step<"story">; display: Extract<StoryDisplay, { type: "phrase" }>; check: PhraseCheckData; onContinue: () => void }) {
  const ex = useChoiceExercise({ optionCount: check.choices.length, correctIndex: check.correctIndex, onComplete: () => onContinue() });
  const shown = ex.checked ? check.correctIndex : ex.selected;
  return (
    // A phone keeps a tighter rhythm (and 14px choices, one line each), so after Check the feedback sheet clears the last choice.
    <div className="flex flex-col gap-3 lg:gap-5" data-qa="phrase-check" data-checked={ex.checked ? "1" : undefined}>
      <ExercisePrompt eyebrow={step.eyebrow} title={<CopyText line={step.title ?? step.copy} />}>
        {step.title ? <CopyText line={step.copy} className="block leading-snug text-balance" /> : null}
      </ExercisePrompt>
      <PhrasePlate wordId={display.wordId} wholeClip={display.wholeClip} glosses={ex.checked} englishToggle={false} lockedWords={ex.checked ? undefined : check.lockedWords} />
      {check.blankTemplate ? <BlankTemplate template={check.blankTemplate} fills={shown === null ? null : blankFills(check.choices[shown])} /> : null}
      {/* Blank fills are short pairs: one row of three (each pair stacked on a phone, `left · exit` from sm up), so
          after Check the feedback sheet clears them. Sentence choices stay full-width rows. */}
      <div className={check.blankTemplate ? "grid grid-cols-3 gap-2 lg:gap-3" : "flex flex-col gap-2.5 lg:gap-3"} role="group" aria-label={UI_COPY.common.choices}>
        {check.choices.map((line, i) => (
          <OptionButton key={line} index={i} state={ex.optionState(i)} onPick={ex.pick} label={copyText(line)} className="min-h-11! px-2! lg:min-h-14! lg:px-6!">
            {check.blankTemplate ? (
              <span className="flex flex-col items-center text-[14px] leading-tight font-bold sm:flex-row sm:gap-1.5 sm:text-[15px]" data-qa="blank-choice">
                {blankFills(line).map((fill, f) => (
                  <Fragment key={f}>
                    {f > 0 ? (
                      <span aria-hidden className="hidden text-ink-muted sm:inline">
                        {BLANK_FILL_SEP.trim()}
                      </span>
                    ) : null}
                    <CopyText line={fill} />
                  </Fragment>
                ))}
              </span>
            ) : (
              <span className="text-[14px] font-bold text-balance sm:text-[15px]">
                <CopyText line={line} />
              </span>
            )}
          </OptionButton>
        ))}
      </div>
      <ExerciseFooter ex={ex} headline={guidedHeadline(check.copy, ex.correct)} feedback={guidedFeedback(check.copy, ex.correct)} />
    </div>
  );
}

/**
 * A fill-in-the-blank English line: the template's text with one fixed-width slot per blank (a hairline under it).
 * `fills`: the words shown in the slots (the picked choice, or the right answer after Check); empty slots read
 * "Blank" to a screen reader. A slot is as wide as the longest fill, so filling it never moves the layout.
 */
function BlankTemplate({ template, fills }: { template: CopyLine; fills: readonly CopyLine[] | null }) {
  const parts = blankTemplateParts(template);
  return (
    <p className="text-center text-[15px] leading-loose font-semibold text-balance text-ink lg:text-base" data-qa="blank-template" data-filled={fills ? "1" : undefined}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part ? <CopyText line={part} /> : null}
          {i < parts.length - 1 ? (
            <span className="mx-0.5 inline-block min-w-[5.5em] border-b border-line2 text-center leading-snug font-bold whitespace-nowrap" data-qa="blank-slot">
              {fills?.[i] ? <CopyText line={fills[i]} /> : <span className="sr-only">{UI_COPY.read.blank}</span>}
              {fills?.[i] ? null : <span aria-hidden>{" "}</span>}
            </span>
          ) : null}
        </Fragment>
      ))}
    </p>
  );
}

/** A peek tile's cue (a phrase check, before Check): the dotted underline every popover trigger carries, under its Arabic. */
const PEEK_CUE = "underline decoration-ink-muted decoration-dotted decoration-[1.5px] underline-offset-[7px]";

/**
 * `glosses` (default on): each word's lookup (meaning popover) under its tile. A phrase check turns them off until
 * Check, and `englishToggle` off, so nothing on the card gives the meaning away; the tiles still play their clips.
 * `lockedWords` (a phrase check before Check, with `glosses` off): the tiles holding one of these word indices only
 * play; every other tile with a lookup is a peek tile: a tap plays it and opens its word / glue popover in place.
 */
function PhrasePlate({ wordId, wholeClip, glosses = true, englishToggle = true, lockedWords }: { wordId: WordId; wholeClip?: boolean; glosses?: boolean; englishToggle?: boolean; lockedWords?: readonly number[] }) {
  const word = WORDS[wordId];
  const [english, setEnglish] = useState(false);
  const words = phraseWords(word.phraseVoweled);
  const chunks = phraseChunks(words);
  const runs = usePhraseRuns();
  // A joined word (وَالكَاتِب) plays its own natural clip, not its parts one by one. `wholeClip`: the phrase's own
  // connected recording instead (no word is outlined while it plays; each tile still plays its own word).
  const playAll = () => (wholeClip ? runs.playWord(phraseAudioKey(wordId)) : runs.playAll(0, chunkPlayback(chunks)));
  const active = runs.activeIn(0);
  useLessonKeys({ onSpace: playAll });
  return (
    <>
      <SurfacePlate tone="elevated" padding="md" className="flex w-full flex-col items-center gap-3" data-qa="story-phrase">
        {/* A proclitic وَ is joined to the next word; tapping it plays the joined word's own clip. The row is as wide
            as its words (centered); a phrase too long for one row wraps like Arabic text, continuation rows right-aligned. */}
        <div dir="rtl" className="flex w-fit max-w-full flex-wrap items-start justify-start gap-1.5 lg:gap-2" role="group" aria-label={UI_COPY.read.wordsInPhrase}>
          {/* Line groups: a glue word, or a word joined to its وَ, never ends a line (وَدَرَسَ stays with الكِتَاب), and a bare
              noun stays with the الـ word it belongs to (مَدْخَل المَكْتَبَة). A group never splits (flex-nowrap). */}
          {chunkLineGroups(chunks, { joinedLeads: true, nounPairs: true }).map((group) => (
          <span key={group[0]} className="flex max-w-full flex-nowrap items-start gap-1.5 lg:gap-2" data-qa="phrase-line-group">
          {group.map((c) => {
            const chunk = chunks[c];
            const on = active !== null && chunk.words.some((w) => w.index === active);
            const playable = chunk.key ? [{ key: chunk.key }] : chunk.words.filter((w) => w.key);
            // A glue word with a glossary entry (هٰذَا) gets a lookup under its tile; the tile itself still plays it. A vetted
            // variant with its own entry (مِنَ, `mina`) opens that entry: its own text, name and clip.
            const glue = GLUE_IDS.find((g) => GLUE_WORDS[g].text === chunk.text || GLUE_WORDS[g].variants?.includes(chunk.text));
            const variantClip = glue ? GLUE_WORDS[glue].variantClips?.[GLUE_WORDS[glue].variants?.indexOf(chunk.text) ?? -1] : undefined;
            const term = variantClip && isGlossaryId(variantClip) ? variantClip : glue && isGlossaryId(glue) ? glue : null;
            // A vetted word (bare or with الـ) gets a word lookup under its tile (meaning, letters, clip). A sun letter's
            // added shadda (الدَّارِس) is not part of the word, and a definite token's lookup keeps its الـ: its own
            // clip, transliteration and meaning (the learner, the book).
            const { article, stem } = splitDefiniteArticle(stripPunctuation(chunk.text));
            const bareStem = stem.replace(/\u0651/gu, "");
            const single = !term && chunk.words.length === 1 ? WORD_IDS.find((id) => WORDS[id].voweled.replace(/\u0651/gu, "") === bareStem) : undefined;
            // A word joined to its وَ (وَدَرَسَ) gets the joined form's lookup: its own clip, wa-darasa, "and he studied".
            const joinedText = stripPunctuation(chunk.text);
            const waLookup = !term && !single && chunk.words.length === 2 && chunk.words[0].token === GLUE_WORDS.wa.text ? WORD_IDS.find((id) => joinedWaForm(id) === joinedText) : undefined;
            const lookup = single ?? waLookup;
            const form = waLookup ? "wa" : lookup && article && definiteForm(lookup) === stripPunctuation(chunk.text) && definiteAudioKey(lookup) ? "definite" : "bare";
            const play = () => (playable.length === 1 ? runs.playWord(playable[0].key!) : runs.playAll(0, chunk.words));
            const tileClass = cn("px-2 min-[420px]:px-2.5 lg:px-3", on && PLAYING);
            const tile = (
              <CeramicButton
                key={`${c}-${chunk.text}`}
                variant="neutral"
                size="md"
                onClick={play}
                disabled={playable.length === 0}
                aria-label={uiText(UI_COPY.common.hearWordN, { n: c + 1 })}
                aria-current={on ? "true" : undefined}
                data-qa="phrase-word"
                data-index={chunk.words[0].index}
                data-active={on ? "1" : undefined}
                className={tileClass}
              >
                <ArabicText className="text-[26px] text-ink lg:text-[32px]">{chunk.text}</ArabicText>
              </CeramicButton>
            );
            // A phrase check before Check: no meaning under any tile. A tested (locked) word, or every word when the
            // check names none, is the tile alone (it still plays); an older word is a peek tile (plays + popover).
            if (!glosses) {
              const peek = lockedWords !== undefined && playable.length > 0 && (lookup || term) && !chunk.words.some((w) => lockedWords.includes(w.index));
              if (!peek) return tile;
              const peekTile: PopoverTile = {
                content: <ArabicText className={cn("text-[26px] text-ink lg:text-[32px]", PEEK_CUE)}>{chunk.text}</ArabicText>,
                className: ceramicButtonClass({ variant: "neutral", size: "md", className: cn("cursor-pointer", tileClass) }),
                label: uiText(UI_COPY.read.peekWordN, { n: c + 1 }),
                qa: "phrase-word",
                onTap: play,
                triggerData: { "data-index": String(chunk.words[0].index), "data-active": on ? "1" : undefined, "data-peek": "1" },
              };
              return lookup ? (
                <WordRef key={`${c}-${chunk.text}`} wordId={lookup} form={form} text={chunk.text} tile={peekTile} />
              ) : (
                <GlossaryTerm key={`${c}-${chunk.text}`} termId={term!} label={glueGloss(glue!, word.phraseEnglish)} tile={peekTile} />
              );
            }
            if (lookup) {
              return (
                <span key={`${c}-${chunk.text}`} className="flex flex-col items-center gap-1" data-qa="phrase-lookup" data-word={lookup}>
                  {tile}
                  <span className="text-xs font-semibold text-ink-muted">
                    <WordRef wordId={lookup} form={form} text={chunk.text} label={phraseLookupLabel(lookup, form)} />
                  </span>
                </span>
              );
            }
            if (!term) return tile;
            return (
              <span key={`${c}-${chunk.text}`} className="flex flex-col items-center gap-1" data-qa="phrase-glue" data-glue={term}>
                {tile}
                <span className="text-xs font-semibold text-ink-muted">
                  <GlossaryTerm termId={term} label={glueGloss(glue!, word.phraseEnglish)} />
                </span>
              </span>
            );
          })}
          </span>
          ))}
        </div>
        {english && englishToggle ? (
          <p className="text-center text-[15px] text-ink" data-qa="english-meaning">
            {word.phraseEnglish}
          </p>
        ) : null}
        {/* One control row inside the card: nothing floats under it to crowd the dock. */}
        <div className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-line pt-3" data-qa="phrase-controls">
          <CeramicButton variant="neutral" size="sm" onClick={playAll} data-qa="phrase-play">
            <CustomGlyph name="speaker" size={18} />
            {UI_COPY.read.hearPhrase}
            <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
              {UI_COPY.keys.space}
            </span>
          </CeramicButton>
          {englishToggle ? (
            <button
              type="button"
              onClick={() => setEnglish((v) => !v)}
              aria-pressed={english}
              className="min-h-10 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
              data-qa="english-toggle"
            >
              {english ? LESSON_UI.hideEnglish : LESSON_UI.showEnglish}
            </button>
          ) : null}
        </div>
      </SurfacePlate>
    </>
  );
}

/* ---------- Letter spot (with optional shape-shifter spotlight) ---------- */

/** Tap the target letters inside a joined word. Keys: `1`–`9` toggle (right to left), `Enter` check / continue. */
export function LetterSpot({ step, onComplete }: ExerciseProps<Step<"letter_spot">>) {
  const word = WORDS[step.wordId];
  const clusters = letterClusters(word.voweled);
  const need = step.targets.length;
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const startedAt = useRef(0);
  const pickedAt = useRef(0);
  const outcome = useRef<ExerciseOutcome | null>(null);

  useEffect(() => {
    startedAt.current = clock();
  }, [step.wordId]);

  const toggle = (i: number) => {
    if (checked || i < 0 || i >= clusters.length) return;
    pickedAt.current = clock();
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : need === 1 ? [i] : p.length < need ? [...p, i] : p));
  };
  const ready = picked.length === need;
  const correct = ready && step.targets.every((t) => picked.includes(t));
  const check = () => {
    if (!ready || checked) return;
    outcome.current = { correct, latencyMs: Math.round(pickedAt.current - startedAt.current), hintTaps: 0, audioReplays: 0 };
    setChecked(true);
  };
  const proceed = () => outcome.current && onComplete(outcome.current);
  useLessonKeys({ onNumber: (n) => toggle(n - 1), onEnter: () => (checked ? proceed() : check()), onSpace: () => void playAudio(wordAudioKey(step.wordId)) });

  const spot = step.spotlight;
  // The word above mirrors the picks live. Gold is for root letters only, so it marks a pick only when the step
  // hunts root letters; any other hunt (a pattern letter like ة, a shape spotlight) keeps the pick ink and quiets
  // the rest of the word. Color only (ArabicSegments), so the cursive joins hold.
  const roles = wordLetterRoles(step.wordId);
  const rootHunt = !spot && step.targets.every((t) => roles[t]?.role === "root");
  const liveTone = (i: number): "gold" | "ink" | "muted" | undefined =>
    picked.includes(i) ? (rootHunt ? "gold" : "ink") : picked.length > 0 && !rootHunt ? "muted" : undefined;
  // Spoiler rule: before Check, the prompt names the target letter plainly (its glossary card would show its
  // shape); a shape spotlight teaches the letter, so it keeps its card. After Check the card is back.
  const scope = useCopyScope();
  const targetTerms = clusters.flatMap((c, i) => {
    const id = step.targets.includes(i) ? letterByGlyph(c.base)?.id : undefined;
    return id ? letterGlossaryIds(id) : [];
  });
  const plainScope = !spot && !checked && targetTerms.length > 0 ? { ...scope, plainTerms: new Set(targetTerms) } : null;
  // A look-alike trap shows the two letters joining vs. leaving a gap; otherwise the letter's two shapes.
  const shapes = spot ? step.lookAlike ? <LookAlikePairView pair={step.lookAlike} /> : <ShapePair letter={spot} /> : null;
  return (
    <div className="flex flex-col gap-5" data-qa="letter-spot">
      {spot && step.copy?.intro ? (
        <SurfacePlate padding="md" className="flex flex-col gap-3" data-qa="spotlight">
          <p className="text-[15px] leading-relaxed text-ink">
            <CopyText line={step.copy.intro} />
          </p>
          {shapes}
        </SurfacePlate>
      ) : null}
      {plainScope ? (
        <CopyScopeProvider value={plainScope}>
          <ExercisePrompt eyebrow={UI_COPY.spot.findEyebrow} title={promptTitle(step.copy, need === 1 ? UI_COPY.spot.tapLetter : uiText(UI_COPY.spot.tapLetters, { n: need }))} />
        </CopyScopeProvider>
      ) : (
        <ExercisePrompt eyebrow={spot ? UI_COPY.spot.spotlightEyebrow : UI_COPY.spot.findEyebrow} title={promptTitle(step.copy, need === 1 ? UI_COPY.spot.tapLetter : uiText(UI_COPY.spot.tapLetters, { n: need }))} />
      )}
      {spot && !step.copy?.intro ? shapes : null}
      <ListenButton onClick={() => void playAudio(wordAudioKey(step.wordId))} label={UI_COPY.common.hearTheWord} />

      <div className="flex justify-center">
        {step.joined ? (
          // Live picks before Check (liveTone); after Check the spotted letter takes its own role color in the word
          // (gold for a root letter, green for a pattern letter such as ة).
          <ArabicSegments
            className="text-[64px] text-ink"
            segments={roles.map((c, i) => {
              const tone = checked ? (step.targets.includes(i) ? ROLE_TONE[c.role] : undefined) : liveTone(i);
              return { text: c.text, marked: Boolean(tone), tone };
            })}
          />
        ) : (
          <ArabicSegments
            className="text-[64px] text-ink"
            segments={clusters.map((c, i) => {
              const tone = checked ? undefined : liveTone(i);
              return checked ? { text: c.text, marked: step.targets.includes(i) } : { text: c.text, marked: Boolean(tone), tone };
            })}
          />
        )}
      </div>

      <div dir="rtl" className="flex flex-wrap justify-center gap-2" role="group" aria-label={UI_COPY.spot.lettersInWord}>
        {clusters.map((c, i) => {
          const on = picked.includes(i);
          const target = step.targets.includes(i);
          const state = checked ? (target ? "correct" : on ? "wrong" : "dim") : on ? "selected" : "idle";
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <CeramicButton
                variant="neutral"
                aria-pressed={on}
                aria-label={uiText(UI_COPY.common.letterN, { n: i + 1 })}
                data-state={state}
                data-qa="spot-letter"
                onClick={() => toggle(i)}
                className={cn(
                  "h-[72px] w-16 px-0",
                  state === "selected" && "border-ink! bg-surface-hover!",
                  state === "correct" && "border-ink! bg-surface-hover",
                  state === "wrong" && "bg-[color-mix(in_srgb,var(--error)_14%,var(--surface-elevated))]",
                  state === "dim" && "opacity-55",
                )}
              >
                {/* `joined`: the letter in the shape it has inside the word (ZWJ only), e.g. the middle ـعـ. */}
                <ArabicText className="text-[32px]">{step.joined ? (contextualCluster(word.voweled, i) ?? c.text) : c.text}</ArabicText>
              </CeramicButton>
              <span aria-hidden className="hidden text-xs font-bold text-ink-muted lg:block">
                {i + 1}
              </span>
            </div>
          );
        })}
      </div>

      {checked ? (
        <FooterFeedback correct={correct}>
          <FeedbackLines correct={correct} feedback={guidedFeedback(step.copy, correct)} headline={guidedHeadline(step.copy, correct)} />
        </FooterFeedback>
      ) : null}

      <FooterAction>
        <CeramicButton variant="learn" size="lg" fullWidth disabled={!checked && !ready} onClick={checked ? proceed : check} data-qa={checked ? "exercise-continue" : "exercise-check"}>
          {checked ? UI_COPY.common.continue : UI_COPY.common.check}
          <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
            {UI_COPY.keys.enter}
          </span>
        </CeramicButton>
      </FooterAction>
    </div>
  );
}

/** The letter on its own next to its joined start shape (ZWJ only, no added letters). */
function ShapePair({ letter }: { letter: string }) {
  const cells: Array<[string, string]> = [
    [UI_COPY.spot.onItsOwn, letter],
    [UI_COPY.spot.joinedToNext, letterForms(letter).start],
  ];
  return (
    <div className="grid grid-cols-2 gap-3" data-qa="shape-pair">
      {cells.map(([label, form]) => (
        <SurfacePlate key={label} tone="elevated" padding="sm" className="flex flex-col items-center gap-1 px-2">
          <ArabicText className="text-[56px] text-ink">{form}</ArabicText>
          <span className="text-center text-xs font-semibold text-ink-muted">{label}</span>
        </SurfacePlate>
      ))}
    </div>
  );
}

/**
 * A look-alike trap: the look-alike letter with the letter after it (a gap: it never joins forward) next to
 * the spotted letter joining the letter after it. Both are pure cluster slices of vetted words; the two
 * letters are colored (color only, so the joins hold) and the right cell sits first, as Arabic reads.
 */
function LookAlikePairView({ pair }: { pair: LookAlikePair }) {
  const cells = [
    { key: "joined", label: LESSON_UI.joinsNext, text: pair.joined, letter: pair.joinedLetter, name: letterByGlyph(pair.joinedLetter)?.name },
    { key: "gapped", label: LESSON_UI.gapAfter, text: pair.gapped, letter: pair.gappedLetter, name: letterByGlyph(pair.gappedLetter)?.name },
  ];
  return (
    <div dir="rtl" className="grid grid-cols-2 gap-3" data-qa="look-alike">
      {cells.map((cell) => {
        const clusters = letterClusters(cell.text);
        return (
          <SurfacePlate key={cell.key} tone="elevated" padding="sm" className="flex flex-col items-center gap-1 px-2" data-qa={`look-alike-${cell.key}`} data-letter={cell.letter}>
            <ArabicSegments className="text-[56px] text-ink" segments={clusters.map((c, i) => ({ text: c.text, marked: i === 0 }))} />
            <span dir="ltr" className="text-center text-xs font-semibold text-ink-muted">
              <span className="font-extrabold text-ink">{cell.name}</span> · {cell.label}
            </span>
          </SurfacePlate>
        );
      })}
    </div>
  );
}

/* ---------- Listen contrast ---------- */

/** Two look-alike words: hear one, pick it. Same flow as the blind check, with the guided prompt. */
export function ListenContrast({ step, onComplete }: ExerciseProps<Step<"listen_contrast">>) {
  return <SoundDotMatch step={{ ...step, kind: "blind_audio" }} onComplete={onComplete} eyebrow={UI_COPY.decode.soundContrast} />;
}

/**
 * One word, bare or with a sun-letter `الـ` blended on (نَاظِر vs. النَّاظِر): hear the step's form, pick its tile.
 * Arabic only until Check (no meaning, no colors); the definite form is the vetted phrase token and plays its
 * own clip. Tap-to-play: nothing plays as it opens unless the learner's auto-play setting says so.
 */
export function ArticleContrast({ step, onComplete }: ExerciseProps<Step<"article_contrast">>) {
  const word = WORDS[step.wordId];
  const definite = definiteForm(step.wordId) ?? word.voweled;
  const form = (f: "bare" | "definite") => (f === "definite" ? { text: definite, key: definiteAudioKey(step.wordId) ?? wordAudioKey(step.wordId), english: uiText(UI_COPY.decode.definiteEnglish, { english: firstGloss(step.wordId).toLowerCase() }) } : { text: word.voweled, key: wordAudioKey(step.wordId), english: firstGloss(step.wordId) });
  const ex = useChoiceExercise({
    optionCount: step.options.length,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: form(step.options[step.correctIndex]).key,
    drill: !step.tapOnly,
  });
  return (
    <div className="flex flex-col gap-5" data-qa="article-contrast">
      <ExercisePrompt eyebrow={UI_COPY.decode.soundContrast} title={promptTitle(step.copy, LESSON_UI.whichWord)} />
      <ListenButton onClick={ex.replay} played={ex.played} prominent />
      <OptionGrid count={step.options.length}>
        {step.options.map((f, i) => (
          <TextTileOption key={f} index={i} voweled={form(f).text} english={form(f).english} rootLetters={word.rootId ? ROOTS[word.rootId].letters : undefined} state={ex.optionState(i)} onPick={ex.pick} reveal={ex.checked} />
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={ex.checked ? guidedFeedback(step.copy, ex.correct) : undefined} />
    </div>
  );
}

/* ---------- Analogy Mirror ---------- */

/**
 * The finished word's letters, one tile each with the long vowel taken out; pick the gap it goes in.
 * Tiles are a pure letter split of the vetted word, shown apart (never joined into a non-word).
 */
export function AnalogyMirror({ step, onComplete }: ExerciseProps<Step<"analogy">>) {
  const from = WORDS[step.fromId];
  const target = WORDS[step.wordId];
  const ex = useChoiceExercise({
    optionCount: step.options.length,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: wordAudioKey(step.fromId),
    // Keys 1–3 follow the gaps' own numbers (right to left), not the order the options were drawn in.
    onNumberKey: (n) => {
      const gap = gapsRtl[n - 1];
      if (gap !== undefined) ex.pick(gapOption(gap));
    },
    // The letter snaps in on Check: a right answer plays the finished word (on that tap).
    onChecked: (correct) => {
      // A tap-to-play-only step leaves the finished word to its own tap-to-hear tile.
      if (correct && !step.tapOnly) void playAudio(wordAudioKey(step.wordId));
    },
  });
  function gapOption(gap: number) {
    return step.options.indexOf(gap);
  }
  // The offered gaps in reading order: gap 1 is the rightmost (right after the first letter), then leftward.
  const gapsRtl = [...step.options].sort((a, b) => a - b);
  // The prompt already shows the letter to place (`{letter:alif}`): the plate's caption would only repeat it.
  const promptShowsLetter = step.copy?.prompt ? resolveCopy(step.copy.prompt).some((p) => p.lang === "ar" && p.text === step.insert) : false;

  const gapButton = (gap: number) => {
    const i = gapOption(gap);
    if (i < 0) return null;
    const n = gapsRtl.indexOf(gap) + 1;
    const state = ex.optionState(i);
    // After Check only the right gap holds the letter: a wrong pick stays empty, marked by its tint.
    const filled = state === "selected" || state === "correct";
    return (
      <button
        key={`gap-${gap}`}
        type="button"
        onClick={() => ex.pick(i)}
        disabled={ex.checked}
        aria-label={uiText(UI_COPY.decode.putInGap, { n })}
        aria-pressed={state === "selected"}
        data-state={state}
        data-gap={n}
        data-qa="analogy-gap"
        className={cn(
          // At least 44px wide on a phone (a comfortable tap), recessed so it never reads as a letter tile.
          "flex h-[72px] min-w-11 shrink-0 items-center justify-center rounded-xl border px-0.5 lg:min-w-12 lg:px-1",
          filled ? "border-transparent" : "well border-faint",
          state === "correct" && "border-ink! bg-surface-hover",
          state === "wrong" && "border-[color-mix(in_srgb,var(--error)_55%,var(--line))]! bg-[color-mix(in_srgb,var(--error)_14%,var(--surface-elevated))]",
          state === "dim" && "opacity-55",
        )}
      >
        {filled ? (
          <ArabicText className="text-[32px] text-learn">{step.insert}</ArabicText>
        ) : (
          // The gap's number, for the 1–3 keys (a desktop keyboard aid, like the other key labels).
          <span aria-hidden className="hidden text-xs font-bold text-faint lg:inline">
            {n}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-5" data-qa="analogy">
      <ExercisePrompt eyebrow={UI_COPY.common.wordPattern} title={promptTitle(step.copy, uiText(UI_COPY.decode.turnInto, { from: from.english, to: target.english }))} />
      <div className="flex items-center justify-center gap-3">
        <WordTile stars={1} voweled={from.voweled} english={from.english} showStars={false} size="md" onClick={() => void playAudio(wordAudioKey(step.fromId))} aria-label={uiText(UI_COPY.common.hear, { what: from.english })} />
        <CustomGlyph name="arrowRight" size={22} className="rotate-180 text-ink-muted" />
        <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-4">
          {promptShowsLetter ? null : <span className="text-xs font-semibold text-ink-muted">{UI_COPY.decode.placeThis}</span>}
          <ArabicText className="text-[40px] text-learn">{step.insert}</ArabicText>
        </SurfacePlate>
      </div>
      {/* One RTL row, never wrapped (a word must not break across lines): tiles and gaps shrink on a phone. */}
      <div dir="rtl" className="flex flex-nowrap items-center justify-center gap-1.5" role="group" aria-label={UI_COPY.decode.lettersAndGaps} data-qa="analogy-row">
        {gapButton(0)}
        {step.base.map((cluster, c) => (
          <span key={`c-${c}`} className="contents">
            <SurfacePlate tone="elevated" padding="sm" className="flex h-[72px] w-11 shrink-0 items-center justify-center px-0 lg:w-14">
              <ArabicText className="text-[32px] text-ink">{cluster}</ArabicText>
            </SurfacePlate>
            {gapButton(c + 1)}
          </span>
        ))}
      </div>
      {ex.checked ? (
        // The finished word with its root letters gold and its pattern letters green, then the micro-key.
        <div className="flex flex-col items-center gap-2" data-qa="analogy-result">
          <CeramicButton
            variant="neutral"
            onClick={() => void playAudio(wordAudioKey(step.wordId))}
            aria-label={uiText(UI_COPY.common.hear, { what: target.english })}
            className="h-auto min-w-36 flex-col gap-0 px-5 py-2"
          >
            <ArabicRoles className="text-[48px] text-ink" roles={wordLetterRoles(step.wordId)} show={["root", "pattern"]} />
            <span className="text-sm font-semibold text-ink-muted">{firstGloss(step.wordId)}</span>
          </CeramicButton>
          <RoleKey />
        </div>
      ) : null}
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Decode before being told ---------- */

/**
 * Hear a new word built from a known root + word pattern; pick its English meaning. Also renders the
 * ungraded 1-tap `guess` (the runner never re-queues, grades or schedules it): it shows the known root
 * letters in gold. With `compareWith` (either kind) one or more known words sit above the new one, all with root
 * letters gold and pattern letters green; `choices` are English answers instead of word meanings.
 */
export function Decode({ step, onComplete }: ExerciseProps<Step<"decode"> | Step<"guess">>) {
  const guess = step.kind === "guess" ? step : null;
  const { choices, compareWith } = step;
  const ex = useChoiceExercise({ optionCount: choices?.length ?? step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: wordAudioKey(step.wordId) });
  const word = WORDS[step.wordId];
  const rootLetters = guess && !compareWith && word.rootId ? ROOTS[word.rootId].letters : null;
  // `plainUntilCheck`: the new word stays ink until Check, then shows its root and pattern colors.
  const plain = step.kind === "decode" && step.plainUntilCheck === true && !ex.checked;
  // The new word reads "New word" until Check, then its real meaning: the right choice, or its own first gloss.
  const answered = choices ? copyText(choices[step.correctIndex]) : firstGloss(step.wordId);
  return (
    // With words to compare, a phone gets a tighter rhythm and smaller Arabic, so after Check the question and the
    // answers both stay clear of the header and the feedback sheet.
    <div className={cn("flex flex-col", compareWith ? "gap-4 lg:gap-5" : "gap-5")} data-qa={step.kind}>
      <ExercisePrompt eyebrow={guess ? LESSON_UI.justAGuess : UI_COPY.decode.figureItOut} title={promptTitle(step.copy, UI_COPY.decode.whatMeans)} />
      {compareWith ? (
        <div className="flex flex-col items-center gap-2" data-qa="pattern-compare">
          <div dir="rtl" className="flex flex-wrap justify-center gap-2.5">
            {compareWith.map((id) => (
              <PatternWord key={id} wordId={id} caption={(step.kind === "decode" ? step.compareGloss?.[id] : undefined) ?? firstGloss(id)} showRoot lookup size={compareWith.length > 1 ? "text-[34px] lg:text-[40px]" : "text-[40px] lg:text-[48px]"} />
            ))}
          </div>
          {/* The key labels the colored words above it, right under them. */}
          <PatternLegend showRoot />
          {/* The arrow is a desktop flourish: on a phone the key already separates the known words from the new one. */}
          <CustomGlyph name="arrowRight" size={20} className="hidden rotate-90 text-ink-muted lg:block" />
          <PatternWord wordId={step.wordId} caption={ex.checked ? answered : LESSON_UI.newWord} showRoot plain={plain} size="text-[40px] lg:text-[48px]" />
        </div>
      ) : (
        <div className="flex justify-center">
          {rootLetters ? (
            <ArabicRoles className="text-[56px] text-ink" roles={wordLetterRoles(step.wordId)} />
          ) : (
            <ArabicText className="text-[56px] text-ink">{word.voweled}</ArabicText>
          )}
        </div>
      )}
      <ListenButton onClick={ex.replay} played={ex.played} prominent />
      <OptionGrid count={choices?.length ?? step.options.length}>
        {choices
          ? choices.map((line, i) => (
              <OptionButton key={line} index={i} state={ex.optionState(i)} onPick={ex.pick} label={copyText(line)} className="px-2! lg:px-6!">
                <span className="text-[15px] font-bold text-balance">
                  <CopyText line={line} />
                </span>
              </OptionButton>
            ))
          : step.options.map((id, i) => (
              <OptionButton key={id} index={i} state={ex.optionState(i)} onPick={ex.pick} label={WORDS[id].english}>
                <span className="text-[15px] font-bold">{WORDS[id].english}</span>
              </OptionButton>
            ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Meaning → word ---------- */

/** An English meaning → pick the word. Picking a tile (tap or its number key) also plays it. */
export function MeaningPick({ step, onComplete }: ExerciseProps<Step<"meaning_pick">>) {
  const options = step.options;
  const ex = useChoiceExercise({ optionCount: options.length, correctIndex: step.correctIndex, onComplete, onNumberKey: (n) => pick(n - 1) });
  function pick(i: number) {
    if (ex.checked || i < 0 || i >= options.length) return;
    ex.pick(i);
    void playAudio(wordAudioKey(options[i]));
  }
  return (
    <div className="flex flex-col gap-5" data-qa="meaning-pick">
      <ExercisePrompt eyebrow={UI_COPY.decode.matchMeaning} title={promptTitle(step.copy, uiText(UI_COPY.decode.whichMeans, { english: WORDS[step.wordId].english }))} />
      <OptionGrid count={step.options.length}>
        {step.options.map((id, i) => (
          <WordOption key={id} index={i} wordId={id} state={ex.optionState(i)} onPick={pick} reveal={ex.checked} speaker />
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Payoff run ---------- */

/** Every lesson word once, no hints: hear it, pick it. Reports one outcome per word for FSRS. */
export function PayoffRun({ step, onComplete }: ExerciseProps<Step<"payoff_run">>) {
  const [round, setRound] = useState(0);
  const results = useRef<Partial<Record<WordId, ExerciseOutcome>>>({});
  const current = step.rounds[round];
  // Each round shows the step's feedback lines (the prompt stays above the rounds). A prompt that only repeats
  // the round's own title ("Which word did you hear?") becomes that title, so it never shows twice.
  const asTitle = step.copy?.prompt !== undefined && copyText(step.copy.prompt) === LESSON_UI.whichWord;
  // A round's own hint (`roundHints`) names the cue of the word it played, instead of the step's shared hint.
  const wrongHint = step.roundHints?.[current.wordId] ?? step.copy?.wrongHint;
  const roundCopy = step.copy ? { onCorrect: step.copy.onCorrect, wrongHint, ...(asTitle ? { prompt: step.copy.prompt } : {}) } : undefined;
  const done = (outcome: ExerciseOutcome) => {
    results.current[current.wordId] = outcome;
    if (round + 1 < step.rounds.length) return setRound((r) => r + 1);
    const all = Object.values(results.current) as ExerciseOutcome[];
    onComplete({
      correct: all.every((o) => o.correct),
      latencyMs: Math.round(all.reduce((sum, o) => sum + o.latencyMs, 0) / all.length),
      hintTaps: 0,
      audioReplays: all.reduce((sum, o) => sum + o.audioReplays, 0),
      perWord: { ...results.current },
    });
  };
  return (
    <div className="flex flex-col gap-4" data-qa="payoff-run" data-round={round}>
      {step.copy?.prompt && !asTitle ? (
        <p className="text-center text-[15px] font-semibold text-ink">
          <CopyText line={step.copy.prompt} />
        </p>
      ) : null}
      <SoundDotMatch
        key={round}
        step={{ kind: "blind_audio", id: `${step.id}:${round}`, wordId: current.wordId, options: current.options, correctIndex: current.correctIndex, copy: roundCopy, ...(step.definite ? { definite: step.definite } : {}), ...(step.tapOnly ? { tapOnly: true as const } : {}) }}
        onComplete={done}
        eyebrow={uiText(UI_COPY.decode.wordRound, { n: round + 1, count: step.rounds.length })}
        // A blind listening round: Check waits until this round's word has played once.
        requirePlay
      />
    </div>
  );
}

/* ---------- Passage comprehension ---------- */

export function Comprehension({ step, onComplete }: ExerciseProps<Step<"comprehension">>) {
  const english = LESSONS_BY_ID[step.lessonId].passage?.sentenceEnglish ?? [];
  const sentence = passageSentences(step.lessonId)[step.sentence] ?? "";
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: sentenceAudioKey(step.lessonId, step.sentence) });
  return (
    <div className="flex flex-col gap-5" data-qa="comprehension">
      <ExercisePrompt eyebrow={UI_COPY.read.readingCheck} title={promptTitle(step.copy, UI_COPY.decode.whatLineMeans)} />
      <SurfacePlate tone="elevated" padding="md" className="flex justify-center">
        <ArabicText className="text-center text-[32px] text-ink lg:text-[36px]">{sentence}</ArabicText>
      </SurfacePlate>
      <ListenButton onClick={ex.replay} played={ex.played} />
      <div className="flex flex-col gap-3" role="group" aria-label={UI_COPY.common.choices}>
        {step.options.map((s, i) => (
          <OptionButton key={s} index={i} state={ex.optionState(i)} onPick={ex.pick} label={english[s]}>
            <span className="text-[15px] font-bold">{english[s]}</span>
          </OptionButton>
        ))}
      </div>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}
