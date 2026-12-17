/**
 * Pure lesson / review / placement planners (SPEC §5, §10A, §12). Zero React, zero timers.
 * Every Arabic string a step carries is read from the vetted data files (or derived via
 * `stripHarakat` / whitespace or letter splitting); planners only choose and order vetted content.
 * Option and tile order is shuffled with a string seed, so a given plan is always identical.
 *
 * Lessons (v0.1.8) are declarative manifests (`src/data/lessons/`). `compileLesson()` turns each step
 * spec into a renderable step in authored order, fills its routine copy from `promptTemplates.ts`, and
 * runs it through the `Teacher`: before any step that asks the learner to act on a concept (letter,
 * vowel, dot rule, joining rule, root, word pattern, sound, glue word), the Teacher inserts a Micro-Teach
 * card for whatever is still new. A manifest is expected to teach everything itself, so any card the
 * Teacher had to add is reported in `autoTaught` (`scripts/validate-content.ts` fails on it).
 */
import { fillTemplate, glossInline, tok, type CopyLine } from "@/data/copy";
import { LETTERS, letterByGlyph, type LetterId } from "@/data/entities/letters";
import { isGlossaryId } from "@/data/entities/glossary";
import { PATTERN_ENTITIES, phraseTokenWord } from "@/data/entities/patterns";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { MARK_DISPLAY, SUKUN_DISPLAY, VOWEL_PAIRS, vowelPairConcepts, type ShortMarkId, type VowelPairId } from "@/data/entities/vowels";
import { definiteForm, lexId, type LexRef } from "@/data/entities/lexicon";
import { definiteAudioKey } from "@/data/audioManifest";
import { LESSON_MANIFESTS, type CompareWith, type EarContrastLabels, type FamilyExtras, type FamilyStack, type LessonManifest, type LetterFormId, type SoundPoint, type StepSpec, type StepText, type VowelCalloutSpec } from "@/data/lessons";
import { LESSONS, LESSONS_BY_ID, PLACEMENT_GATE, dotFamilyOf, type DotConfig, type DotFamilyId, type LessonNode } from "@/data/mvpCurriculum";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, DEFINITE_PREFIX, EAR_CONTRASTS, GLUE_IDS, GLUE_WORDS, PATTERNS, ROOTS, WORD_IDS, WORDS, isPatternRole } from "@/data/mvpLexicon";
import { MASTERY_UI, PROMPT_TEMPLATES as P, TEACH_TEMPLATES as T } from "@/data/promptTemplates";
import type { AcousticDuelId, CousinOption, EarContrastLetter, GlueId, LessonId, PatternId, RootId, WordEntity, WordId } from "@/data/types";
import {
  hasDefiniteArticle,
  isNonConnector,
  isSunLetterArticle,
  letterClusters,
  matchesUnvoweled,
  NON_CONNECTORS,
  segmentLetters,
  splitArabicTokens,
  splitDefiniteArticle,
  splitSentences,
  vowelSign,
  vowelSigns,
  type VowelSign,
} from "./arabicUtils";
import type { StarTier } from "./fsrsEngine";
import type { WarmUpFormat } from "./warmUp";
import { seededShuffle } from "./random";

/* ---------- Step shapes ---------- */

export type ChoiceStep = { id: string; correctIndex: number };

/** A Micro-Teach Beat: the isolated shape / rule + audio + plain English, before anything is asked. */
export type TeachCard =
  /** Tap-to-hear letter cards; with `dots`, the letters' shared base shape too; with `wordId`, the letters marked in that word. */
  /**
   * `contrast`: a full-width "Hear the difference" strip under the cards (`EAR_CONTRASTS`). `cardNotes`: a card's
   * own body copy, by glyph (replaces its sound and shape notes). `isolatedOnly`: no Start / Middle / End strip.
   */
  | {
      topic: "letters";
      letters: readonly string[];
      wordId?: WordId;
      dots?: DotFamilyId;
      contrast?: EarContrastLetter;
      /** A muted subline under the strip's header, and per-side labels (`translit · label`). */
      contrastNote?: CopyLine;
      contrastLabels?: EarContrastLabels;
      cardNotes?: Readonly<Record<string, CopyLine>>;
      /** A card's own shape strip, by glyph (e.g. Start · Middle), shown even when `isolatedOnly`. */
      cardForms?: Readonly<Record<string, readonly LetterFormId[]>>;
      /** Non-connectors (by glyph) whose card copy states their joining rule. */
      joins?: readonly string[];
      isolatedOnly?: boolean;
      /** With `dots`: the family's members side by side instead of its bare base shape. */
      familyRow?: boolean;
    }
  | { topic: "joins"; letters: readonly string[]; wordId: WordId }
  /** A letter's shapes side by side in neutral ink (right to left, ZWJ-built), the letter tap-to-hear, then "Hear it in" `wordId`. */
  | { topic: "forms"; letter: string; forms: readonly LetterFormId[]; wordId: WordId }
  /** One non-connecting letter: `joined` (the letter before it + it) next to `gapped` (it + the next letter), both pure slices of the word. */
  | { topic: "connect_rule"; letter: string; wordId: WordId; joined?: string; gapped?: string }
  | { topic: "dots"; familyId: DotFamilyId; wordId: WordId }
  | { topic: "vowels"; vowels: readonly VowelSign[]; wordId: WordId }
  /** The 3-part vowel card (`VowelPairCard`): short mark · long-vowel letter · combined long vowel. */
  | { topic: "vowel_pair"; pairId: VowelPairId }
  | { topic: "pattern"; pattern: PatternId; wordId: WordId }
  | { topic: "sounds"; duelId: AcousticDuelId }
  | { topic: "cousins"; rootId: RootId; wordIds: readonly WordId[]; lookAlikeId?: WordId }
  | { topic: "glue"; glueIds: readonly GlueId[]; article: boolean }
  /** `الـ` on its own, then marked inside token `tokenIndex` of `wordId`'s 1★ phrase. */
  | { topic: "article"; wordId: WordId; tokenIndex: number }
  /** Sun-letter note: the `ل` of `الـ` blends into the next letter (`النَّاظِر` = *an-nāẓir*). */
  /**
   * The sun-letter `الـ` blend in `wordId`'s phrase token. `contrastWith`: instead of the phrase, a strip of two
   * tap-to-hear definite forms (the clear-l word, then this one), labeled `translit · label` (`contrastLabels`).
   */
  | {
      topic: "sun_letter";
      wordId: WordId;
      tokenIndex: number;
      contrastWith?: WordId;
      contrastLabels?: EarContrastLabels;
      eyebrow?: string;
      title?: CopyLine;
      fromBare?: true;
      points?: readonly SoundPoint[];
    };

/** A teach card's resolved copy (templates, or the manifest's `note` as the body). */
export interface TeachText {
  eyebrow: string;
  title: CopyLine;
  body?: CopyLine;
  /** A short secondary note on a flat plate under the card (the manifest's `footnote`). */
  footnote?: CopyLine;
}

/** Copy a step shows (copy lines, Arabic as tokens): from the prompt templates or the manifest. */
export interface StepCopy {
  /** Shown above the prompt (e.g. a shape-shifter spotlight's explanation). */
  intro?: CopyLine;
  prompt?: CopyLine;
  /** Shown after a wrong answer. */
  wrongHint?: CopyLine;
  /** Shown after a right answer. */
  onCorrect?: CopyLine;
  /** Shown after checking, right or wrong. */
  reveal?: CopyLine;
  /** A short secondary note under the exercise, shown before Check. */
  footnote?: CopyLine;
}

type WithCopy = { copy?: StepCopy };

/**
 * A look-alike trap on a letter spot: `gapped` is a look-alike letter (e.g. `ا`) with the letter after it,
 * leaving a gap; `joined` is the spotted letter (e.g. `ل`) joining the letter after it. Both are pure
 * cluster slices of vetted words; `gappedLetter` / `joinedLetter` are the two letters on their own.
 */
export interface LookAlikePair {
  gappedLetter: string;
  gapped: string;
  joinedLetter: string;
  joined: string;
}

/**
 * An inline vowel note on a listening step: `cluster` (a pure letter split of a vetted word) shown next
 * to `mark` (the vowel mark on its own) with a one-line explanation. The step teaches `vowel`.
 */
export interface VowelCallout {
  vowel: ShortMarkId | "sukun";
  cluster: string;
  mark: string;
  text: CopyLine;
}
type WithCallout = { callout?: VowelCallout };

/** The step's own copy explains this word pattern, so the step teaches it. */
type WithPattern = { teachesPattern?: PatternId };
/** The step's own copy names this root's letters, so the step teaches the root. */
type WithRoot = { teachesRoot?: RootId };
/** Sound only on the learner's own tap: never as the step opens (even with auto-play drills on), never on Check. */
type WithTapOnly = { tapOnly?: true };

/**
 * What a guided card (`story`) shows under its copy. Every Arabic string is read from the data:
 * `words` tappable word tiles · `root` the root letters · `phrase` a vetted phrase, tap any word ·
 * `pattern` a word pattern's template + example words with the root letters marked.
 */
export type StoryDisplay =
  /**
   * `hideGloss`: words a later step asks the learner to deduce (`decode` / `guess`): shown as "New word", no meaning.
   * `mystery`: those words show a small centered `?` badge instead of the "New word" caption.
   */
  | { type: "words"; wordIds: readonly WordId[]; hideGloss?: readonly WordId[]; mystery?: true }
  | { type: "root"; rootId: RootId }
  /** `check`: an active comprehension check under the phrase (no English before Check; see `phrase_read`). */
  | { type: "phrase"; wordId: WordId; wholeClip?: true; check?: PhraseCheck }
  | { type: "pattern"; pattern: PatternId; wordIds: readonly WordId[]; rootId: RootId | null; compare?: true; compareGloss?: Partial<Record<WordId, string>> }
  /** Word families side by side: one column per root, words in matching rows (tap to hear); `extras` below. */
  /** `stack`: one root as a top anchor and one full-width row per word (`FamilyStack`), instead of the grid. */
  | { type: "families"; families: ReadonlyArray<{ rootId: RootId; wordIds: readonly WordId[] }>; extras?: FamilyExtras; stack?: FamilyStack }
  /**
   * A lesson's whole read-along story (`LessonNode.story`), sentence by sentence. `fullPassage`: one "Hear the
   * whole story" button instead of one per sentence. `rootLens`: the Root Lens pill (off at first).
   */
  | { type: "story"; lessonId: LessonId; fullPassage?: true; rootLens?: true }
  /** Several root families named in neutral ink (each a root popover), for a calm opener. */
  | { type: "roots"; rootIds: readonly RootId[] };

/** A compiled light story check under a sentence beat: English choices (`correctIndex`) and its copy. */
export interface StoryCheck {
  choices: readonly CopyLine[];
  correctIndex: number;
  copy: StepCopy;
}

/** A blank in a fill-in-the-blank template (`_____`), and the separator between a choice's fills (`left · exit`). */
export const BLANK_RE = /_{3,}/g;
export const BLANK_FILL_SEP = " · ";

/** A choice's fills for a blank template, in order (`left · exit` → `left`, `exit`). */
export function blankFills(choice: string): string[] {
  return choice.split(BLANK_FILL_SEP);
}

/** A template split around its blanks: `parts.length` is always one more than the number of blanks. */
export function blankTemplateParts(template: string): string[] {
  return template.split(BLANK_RE);
}

/**
 * A phrase card's active check (`phrase_read` with `choices`). `lockedWords`: the phrase word indices the check
 * tests; before Check they only play, every other tile is a peek tile (it plays and opens its popover). Absent,
 * every tile only plays. `blankTemplate`: an English sentence with blanks the choices fill.
 */
export interface PhraseCheck extends StoryCheck {
  lockedWords?: readonly number[];
  blankTemplate?: CopyLine;
}

/**
 * The vetted words a phrase check tests: its locked token indices read from the word's 1★ phrase (`الدَّارِس` →
 * `daris`). Until Check no popover may show them (spoiler rule), glossary examples included.
 */
export function phraseCheckTargets(wordId: WordId, lockedWords: readonly number[] | undefined): WordId[] {
  const tokens = splitArabicTokens(WORDS[wordId].phraseVoweled);
  return [...new Set((lockedWords ?? []).map((i) => phraseTokenWord(tokens[i] ?? "")).filter((id): id is WordId => id !== null))];
}

/**
 * What a `read_check` shows above its choices: two words side by side (root gold, pattern green), or one
 * sentence of the lesson's story (`text`, owner-vetted), every word tap-to-hear.
 */
export type ReadShow = { type: "pair"; wordIds: readonly [WordId, WordId] } | { type: "sentence"; lessonId: LessonId; index: number; text: string };

export type LessonStep =
  | { kind: "teach"; id: string; card: TeachCard; text: TeachText }
  /** `tone: "gold"` highlights the root letters in gold (default: the learn color). */
  | { kind: "root_reveal"; id: string; rootId: RootId; wordIds: readonly WordId[]; text: TeachText; tone?: "gold" }
  /** A guided card: copy + a display. Declares exactly what it teaches and needs. */
  | { kind: "story"; id: string; eyebrow: string; title?: CopyLine; copy: CopyLine; display: StoryDisplay; teaches: readonly string[]; requires?: readonly string[] }
  | ({ kind: "dot_placer"; wordId: WordId; letter: string; position: number; familyId: DotFamilyId; options: readonly DotConfig[] } & ChoiceStep & WithCopy)
  | ({ kind: "join_or_break"; wordId: WordId; position: number; letters: readonly [string, string]; joins: boolean; options: readonly ["joins", "breaks"] } & ChoiceStep & WithCopy)
  /** `bare`: the tiles are the word's bare letters (no vowel marks); otherwise its letter + vowel clusters. */
  /** `hideTarget`: no spelled word before the last tile, only its sound and meaning (a spelling-by-ear build). */
  /** `meaning`: the meaning a `hideTarget` build shows (human copy; default: the word's first vetted meaning). */
  | ({ kind: "word_build"; id: string; wordId: WordId; tiles: readonly string[]; bare?: true; hideTarget?: true; meaning?: string } & WithCopy & WithPattern & WithRoot & WithCallout)
  | ({ kind: "morph_craft"; id: string; wordId: WordId; tray: readonly string[] } & WithCopy)
  | ({ kind: "deduce"; wordId: WordId; options: readonly WordId[] } & ChoiceStep & WithCopy)
  /** `text` / `audioKey`: a definite-form target (النَّاظِر) and its clip, in place of the bare word and its clip. */
  | ({ kind: "root_spotter"; id: string; wordId: WordId; text?: string; audioKey?: string } & WithCopy & WithPattern)
  /** Hear `wordId` bare or with a sun-letter `الـ` (`definiteForm`), pick which form played. */
  | ({ kind: "article_contrast"; id: string; wordId: WordId; options: readonly ("bare" | "definite")[] } & ChoiceStep & WithCopy & WithTapOnly)
  | ({ kind: "phrase_fill"; wordId: WordId; star: StarTier; tokens: readonly string[]; targetIndex: number; options: readonly string[] } & ChoiceStep & WithCopy)
  | ({ kind: "acoustic_duel"; duelId: AcousticDuelId; pair: number; playSide: 0 | 1; options: readonly [string, string] } & ChoiceStep & WithCopy)
  /** `explained`: the step's own copy explains true cousins, so the cousins card isn't required. */
  | ({ kind: "cousin"; setId: string; rootId: RootId; anchorId: WordId; options: readonly CousinOption[]; explained?: boolean } & ChoiceStep & WithCopy)
  | ({ kind: "blind_audio"; wordId: WordId; options: readonly WordId[]; definite?: readonly WordId[] } & ChoiceStep & WithCopy & WithCallout & WithTapOnly)
  /** Read the word at its test star form (2★ partial / 3★ unvoweled, inside its phrase) and pick its meaning. */
  | ({ kind: "read_meaning"; wordId: WordId; star: StarTier; tokens: readonly string[]; targetIndex: number; options: readonly WordId[] } & ChoiceStep)
  /** Daily Warm-Up Meaning Recall: the word in neutral ink (tap to hear, optional Root lens), three English meanings. */
  | ({ kind: "meaning_recall"; wordId: WordId; options: readonly WordId[] } & ChoiceStep)
  | ({ kind: "passage"; id: string; lessonId: LessonId; text: string } & WithCopy)
  /**
   * Tap letters inside a joined word (cluster indices). With `spotlight`, the letter's own shape and its
   * joined start shape are shown side by side first (shape-shifter spotlight), and the step teaches it.
   * `joined`: each tile shows its letter in the shape it has inside the joined word (`contextualCluster`).
   */
  | ({ kind: "letter_spot"; id: string; wordId: WordId; targets: readonly number[]; spotlight?: string; lookAlike?: LookAlikePair; joined?: true } & WithCopy)
  /**
   * Two look-alike words: hear one, pick it (vowel / sound contrast). `sameLetters`: the two options share their
   * bare letters and differ only in their (always shown) vowels, e.g. دَرَسَ vs. دَرْس.
   */
  | ({ kind: "listen_contrast"; wordId: WordId; options: readonly WordId[]; sameLetters?: true } & ChoiceStep & WithCopy & WithCallout & WithTapOnly)
  /**
   * Analogy Mirror: `base` is `wordId` split into clusters with `insert` taken out; the learner picks the gap
   * where `insert` goes (gap g = after base cluster g − 1). Teaches the finished word.
   */
  | ({ kind: "analogy"; fromId: WordId; wordId: WordId; insert: string; base: readonly string[]; options: readonly number[] } & ChoiceStep & WithCopy & WithPattern & WithTapOnly)
  /**
   * Decode before being told: hear a new word made from a known pattern + root, pick its meaning. With
   * `choices` (English answers), `options` is empty and `correctIndex` points into `choices`; `compareWith`
   * shows a known word with the same pattern above it. `plainUntilCheck`: the new word shows its root and
   * pattern colors only after Check.
   */
  | ({ kind: "decode"; wordId: WordId; options: readonly WordId[]; choices?: readonly CopyLine[]; compareWith?: readonly WordId[]; plainUntilCheck?: true; compareGloss?: Partial<Record<WordId, string>> } & ChoiceStep & WithCopy)
  /**
   * An ungraded 1-tap guess by ear (same screen as `decode`; never re-queued, never graded, never scheduled).
   * `choices`: English answers (copy lines) instead of word meanings; then `options` is empty and
   * `correctIndex` points into `choices`. `compareWith`: a known word shown above, both words with their
   * pattern letters marked. `newRoot`: the copy introduces the word's root, which is not taught yet.
   */
  | ({ kind: "guess"; wordId: WordId; options: readonly WordId[]; choices?: readonly CopyLine[]; compareWith?: readonly WordId[]; newRoot?: true } & ChoiceStep & WithCopy)
  /** An English meaning → pick the Arabic word that has it. */
  | ({ kind: "meaning_pick"; wordId: WordId; options: readonly WordId[] } & ChoiceStep & WithCopy)
  /** Payoff: hear each word in turn and pick it, no hints. Reports one outcome per word. */
  /** `definite`: words heard and shown in their definite form (النَّاظِر), graded as the word itself. */
  | ({ kind: "payoff_run"; id: string; rounds: ReadonlyArray<{ wordId: WordId; options: readonly WordId[]; correctIndex: number }>; definite?: readonly WordId[]; roundHints?: Partial<Record<WordId, CopyLine>> } & WithCopy & WithTapOnly)
  /** A passage sentence → pick its plain-English meaning from every sentence's meaning. */
  | ({ kind: "comprehension"; lessonId: LessonId; sentence: number; options: readonly number[] } & ChoiceStep & WithCopy)
  /**
   * Hear one vetted word or glue word, pick it from Arabic-only tiles. `introduces`: glue words taught on
   * sight by this step (the first one sits on a tap-to-hear card above the check).
   */
  | ({ kind: "listen_pick"; target: LexRef; options: readonly LexRef[]; introduces?: readonly GlueId[] } & ChoiceStep & WithCopy)
  /**
   * Read two words or a story sentence, pick the English meaning (`correctIndex` into `choices`). Ungraded
   * like `guess`: feedback after Check, never re-queued, graded or scheduled.
   */
  | ({ kind: "read_check"; show: ReadShow; choices: readonly CopyLine[] } & ChoiceStep & WithCopy)
  /**
   * One beat of a progressive story (SPEC §12T): story sentence `index` active (tap-to-hear words, "Hear the
   * sentence", the Root Lens), sentences `0 … index − 1` dimmed above it, `copy` the reading prompt, and an
   * optional light `check` under it. Never any English. Ungraded like `read_check`.
   */
  | { kind: "story_sentence"; id: string; lessonId: LessonId; index: number; eyebrow: string; copy: CopyLine; check?: StoryCheck };

export type LessonStepKind = LessonStep["kind"];

const GRADED_KINDS: ReadonlySet<LessonStepKind> = new Set<LessonStepKind>([
  "dot_placer", "join_or_break", "word_build", "morph_craft", "deduce", "root_spotter", "phrase_fill", "acoustic_duel", "cousin", "blind_audio", "read_meaning", "meaning_recall",
  "letter_spot", "listen_contrast", "analogy", "decode", "meaning_pick", "payoff_run", "comprehension", "listen_pick", "article_contrast",
]);

/** Steps the learner answers (and that can be re-queued when missed). */
export type GradedStep = Exclude<LessonStep, { kind: "teach" | "root_reveal" | "passage" | "story" | "guess" | "read_check" | "story_sentence" }>;

export function isGradedStep(step: LessonStep): step is GradedStep {
  return GRADED_KINDS.has(step.kind);
}

export interface LessonPlan {
  lessonId: LessonId;
  steps: LessonStep[];
}

export interface PlanContext {
  /** Current star tier of an unlocked word (passage phrase checks use it). Defaults to 1. */
  starOf?: (wordId: WordId) => StarTier | undefined;
}

/* ---------- Concepts (Teach → Touch → Build) ---------- */

const unique = <T,>(items: readonly T[]) => [...new Set(items)];

/** Base letters of a vetted word, in order (`كِتَاب` → ك ت ا ب). */
export function baseLetters(wordId: WordId): string[] {
  return letterClusters(WORDS[wordId].voweled).map((c) => c.base);
}

/** The first sun-letter `الـ` token (e.g. `النَّاظِر`) in a word's 1★ phrase, if any. */
export function sunLetterToken(wordId: WordId): number {
  return splitArabicTokens(WORDS[wordId].phraseVoweled).findIndex(isSunLetterArticle);
}

/** The first `الـ` token in a word's 1★ phrase (−1 if none). */
export function articleToken(wordId: WordId): number {
  return splitArabicTokens(WORDS[wordId].phraseVoweled).findIndex(hasDefiniteArticle);
}

/** The glue word a phrase token is (its text or a vetted in-phrase variant), if any. */
function glueOfToken(token: string): GlueId | undefined {
  return GLUE_IDS.find((id) => GLUE_WORDS[id].text === token || GLUE_WORDS[id].variants?.includes(token));
}

/** What reading a word's 1★ phrase needs besides the word: its glue words and `الـ`. */
export function phraseNeeds(wordId: WordId): string[] {
  const tokens = splitArabicTokens(WORDS[wordId].phraseVoweled);
  const glue = tokens.map(glueOfToken).filter((g): g is GlueId => Boolean(g));
  return unique([...glue.map((g) => `glue:${g}`), ...(tokens.some(hasDefiniteArticle) ? ["article"] : [])]);
}

/** What a token with `الـ` needs on its own: the article, and the sun-letter sound note when it blends (an-nāẓir). */
function articleNeeds(token: string): string[] {
  return hasDefiniteArticle(token) ? ["article", ...(isSunLetterArticle(token) ? ["article:sun"] : [])] : [];
}

/**
 * What reading one sentence needs: every vetted word in it (also behind `الـ`), every glue word, and `الـ`
 * itself when a word carries it.
 */
export function sentenceNeeds(sentence: string): string[] {
  return unique(
    splitArabicTokens(sentence).flatMap((token) => {
      const glue = glueOfToken(token);
      if (glue) return [`glue:${glue}`];
      const { article, stem } = splitDefiniteArticle(token);
      const word = WORD_IDS.find((id) => WORDS[id].voweled === stem);
      return [...(article ? ["article"] : []), ...(word ? [`word:${word}`] : [])];
    }),
  );
}

/** The sentences of a lesson's read-along story (owner-vetted text, reading order). */
export function storySentences(lessonId: LessonId): ReadonlyArray<{ text: string; english: string }> {
  return LESSONS_BY_ID[lessonId].story?.sentences ?? [];
}

/** What a step teaches and what it needs the learner to have met already. */
export function stepConcepts(step: LessonStep): { teaches: string[]; requires: string[] } {
  const base = ownConcepts(step);
  // A vowel callout teaches its vowel on the same screen, before the learner answers; a step whose copy
  // explains its word pattern teaches that pattern.
  const extra = [
    ...("callout" in step && step.callout ? [`vowel:${step.callout.vowel}`] : []),
    ...("teachesPattern" in step && step.teachesPattern ? [`pattern:${step.teachesPattern}`] : []),
    ...("teachesRoot" in step && step.teachesRoot ? [`root:${step.teachesRoot}`] : []),
  ];
  if (extra.length === 0) return base;
  return { teaches: unique([...base.teaches, ...extra]), requires: base.requires.filter((c) => !extra.includes(c)) };
}

function ownConcepts(step: LessonStep): { teaches: string[]; requires: string[] } {
  const letters = (id: WordId) => baseLetters(id).map((l) => `letter:${l}`);
  const vowels = (id: WordId) => vowelSigns(WORDS[id].voweled).map((v) => `vowel:${v}`);
  switch (step.kind) {
    case "teach": {
      const c = step.card;
      switch (c.topic) {
        case "letters":
          return {
            teaches: [
              ...c.letters.map((l) => `letter:${l}`),
              ...(c.dots ? [`dots:${c.dots}`] : []),
              ...(c.joins?.length ? ["join:general", ...c.joins.map((l) => `join:${l}`)] : []),
            ],
            requires: [],
          };
        case "joins":
          return { teaches: ["join:general", ...c.letters.map((l) => `join:${l}`)], requires: [] };
        case "forms":
          // The card shows the letter itself, so it introduces it as well as its shapes.
          return { teaches: [`letter:${c.letter}`], requires: [] };
        case "connect_rule":
          // The card shows the letter itself, so it introduces it as well as its joining rule.
          return { teaches: [`letter:${c.letter}`, "join:general", `join:${c.letter}`], requires: [] };
        case "dots":
          return { teaches: [`dots:${c.familyId}`], requires: [] };
        case "vowels":
          return { teaches: c.vowels.map((v) => `vowel:${v}`), requires: [] };
        case "vowel_pair":
          return { teaches: vowelPairConcepts(VOWEL_PAIRS[c.pairId]), requires: [] };
        case "pattern":
          return { teaches: [`pattern:${c.pattern}`], requires: [] };
        case "sounds":
          return { teaches: [`sounds:${c.duelId}`], requires: [] };
        case "cousins":
          return { teaches: ["cousins"], requires: [] };
        case "glue":
          return { teaches: [...c.glueIds.map((g) => `glue:${g}`), ...(c.article ? ["article"] : [])], requires: [] };
        case "article":
          return { teaches: ["article"], requires: [] };
        case "sun_letter":
          return { teaches: ["article:sun"], requires: [] };
      }
      break;
    }
    case "root_reveal":
      return { teaches: [`root:${step.rootId}`], requires: [] };
    case "story":
      return { teaches: [...step.teaches], requires: [...(step.requires ?? [])] };
    case "letter_spot": {
      const bases = letterClusters(WORDS[step.wordId].voweled).map((c) => c.base);
      const targets = unique(step.targets.map((i) => bases[i]));
      return {
        teaches: step.spotlight ? [`letter:${step.spotlight}`, `word:${step.wordId}`] : [`word:${step.wordId}`],
        requires: targets.filter((l) => l !== step.spotlight).map((l) => `letter:${l}`),
      };
    }
    case "listen_contrast":
    case "meaning_pick":
      return { teaches: [], requires: unique([step.wordId, ...step.options].map((id) => `word:${id}`)) };
    case "analogy":
      return { teaches: [`word:${step.wordId}`], requires: [`word:${step.fromId}`, "vowel:long_a"] };
    case "decode": {
      const w = WORDS[step.wordId];
      return { teaches: [`word:${step.wordId}`], requires: [`root:${w.rootId}`, `pattern:${w.pattern}`, ...(step.compareWith ?? []).map((id) => `word:${id}`)] };
    }
    case "guess":
      // A guess on a brand-new root introduces it in its own copy (and teaches nothing: it is a teaser).
      if (step.newRoot) return { teaches: [], requires: (step.compareWith ?? []).map((id) => `word:${id}`) };
      return {
        teaches: [],
        requires: [...(WORDS[step.wordId].rootId ? [`root:${WORDS[step.wordId].rootId}`] : []), ...(step.compareWith ?? []).map((id) => `word:${id}`)],
      };
    case "payoff_run":
      return {
        teaches: [],
        requires: unique([...step.rounds.flatMap((r) => r.options).map((id) => `word:${id}`), ...(step.definite ?? []).flatMap((id) => articleNeeds(definiteForm(id) ?? ""))]),
      };
    case "comprehension":
      return { teaches: [], requires: [] };
    case "listen_pick": {
      const taught = (step.introduces ?? []).map((g) => `glue:${g}`);
      return { teaches: taught, requires: unique([step.target, ...step.options].map(lexId)).filter((c) => !taught.includes(c)) };
    }
    case "read_check":
      return { teaches: [], requires: step.show.type === "pair" ? step.show.wordIds.map((id) => `word:${id}`) : sentenceNeeds(step.show.text) };
    case "story_sentence":
      // The active sentence and every earlier one (shown above it as context).
      return { teaches: [], requires: unique(storySentences(step.lessonId).slice(0, step.index + 1).flatMap((x) => sentenceNeeds(x.text))) };
    case "dot_placer":
      return { teaches: [], requires: [`letter:${step.letter}`, `dots:${step.familyId}`] };
    case "join_or_break":
      return {
        teaches: [],
        requires: [`letter:${step.letters[0]}`, `letter:${step.letters[1]}`, "join:general", ...(step.joins ? [] : [`join:${step.letters[0]}`])],
      };
    case "word_build":
      // Bare-letter tiles ask only for the letters; vowel-marked tiles ask for their vowels too.
      return { teaches: [`word:${step.wordId}`], requires: unique([...letters(step.wordId), ...(step.bare ? [] : vowels(step.wordId))]) };
    case "morph_craft": {
      const w = WORDS[step.wordId];
      return {
        teaches: [`word:${step.wordId}`],
        requires: unique([`root:${w.rootId}`, `pattern:${w.pattern}`, ...letters(step.wordId), ...vowels(step.wordId)]),
      };
    }
    case "deduce": {
      const w = WORDS[step.wordId];
      return { teaches: [], requires: [`root:${w.rootId}`, `pattern:${w.pattern}`, `word:${step.wordId}`] };
    }
    case "root_spotter": {
      // Only the 3 root letters are asked about; the pattern's own letters (and a `الـ` in front) are just shown.
      const root = WORDS[step.wordId].rootId!;
      return { teaches: [], requires: [`root:${root}`, ...ROOTS[root].letters.map((l) => `letter:${l}`), ...(step.text ? articleNeeds(step.text) : [])] };
    }
    case "article_contrast":
      return { teaches: [], requires: [`word:${step.wordId}`, ...articleNeeds(definiteForm(step.wordId) ?? "")] };
    case "acoustic_duel":
      return { teaches: [], requires: [`sounds:${step.duelId}`] };
    case "cousin": {
      const set = COUSIN_FOIL_SETS.find((s) => s.id === step.setId)!;
      // A cousin check whose own copy explains the idea doesn't need the cousins card.
      const cousins = step.explained ? [] : ["cousins"];
      return { teaches: [], requires: [`root:${step.rootId}`, ...cousins, `word:${set.anchorId}`, `word:${set.trueCousinId}`] };
    }
    case "phrase_fill":
      // Its glue words and `الـ`, plus the sound note when the audio has a sun-letter `الـ` (an-nāẓir).
      return {
        teaches: [],
        requires: [`word:${step.wordId}`, ...phraseNeeds(step.wordId), ...(sunLetterToken(step.wordId) >= 0 ? ["article:sun"] : [])],
      };
    case "blind_audio":
    case "read_meaning":
    case "meaning_recall":
      return { teaches: [], requires: [`word:${step.wordId}`] };
    case "passage":
      return { teaches: [], requires: [] };
  }
  return { teaches: [], requires: [] };
}

function cardKey(card: TeachCard): string {
  switch (card.topic) {
    case "letters":
    case "joins":
      return card.letters.join("") || "rule";
    case "connect_rule":
      return card.letter;
    case "forms":
      return `${card.letter}-${card.forms.join("-")}`;
    case "dots":
      return card.familyId;
    case "vowels":
      return card.vowels.join("-");
    case "vowel_pair":
      return card.pairId;
    case "pattern":
      return card.pattern;
    case "sounds":
      return card.duelId;
    case "cousins":
      return card.rootId;
    case "glue":
      return card.glueIds.join("-") || "article";
    case "article":
    case "sun_letter":
      return card.wordId;
  }
}

/* ---------- Teach copy ---------- */

const letterTok = (glyph: string) => tok.letter(letterByGlyph(glyph)?.id ?? glyph);

/** A teach card's eyebrow, title and body from the shared templates; a manifest `note` replaces the body. */
export function teachText(card: TeachCard, note?: CopyLine, footnote?: CopyLine): TeachText {
  const text = (base: { eyebrow: string; title: CopyLine; body?: CopyLine }): TeachText => ({ ...base, body: note ?? base.body, ...(footnote ? { footnote } : {}) });
  switch (card.topic) {
    case "letters": {
      const tpl = card.letters.length === 1 ? T.letters_one : T.letters_many;
      // With per-card copy, the note is the beat's one-line intro: it stands as the title (no template title
      // repeating it, no body), and the cards carry the explanations.
      if (card.cardNotes && note) return { eyebrow: tpl.eyebrow, title: note };
      return text({ eyebrow: tpl.eyebrow, title: fillTemplate(tpl.title, { count: String(card.letters.length) }), body: tpl.body });
    }
    case "joins":
      return text(T.joins);
    case "forms":
      // The note is the card's one-line intro: it stands as the title (the shapes carry the rest).
      return { eyebrow: T.forms.eyebrow, title: note ?? fillTemplate(T.forms.title, { letter: letterTok(card.letter) }) };
    case "connect_rule":
      return text({ ...T.connect_rule, body: fillTemplate(T.connect_rule.body, { letter: letterTok(card.letter) }) });
    case "dots":
      return text(T.dots);
    case "vowels":
      return text(T.vowels);
    case "vowel_pair":
      return text({ eyebrow: T.vowel_pair.eyebrow, title: VOWEL_PAIRS[card.pairId].title, body: T.vowel_pair.body });
    case "pattern": {
      const p = PATTERN_ENTITIES[card.pattern];
      return text({ eyebrow: T.pattern.eyebrow, title: fillTemplate(T.pattern.title, { category: p.categoryLabel.toLowerCase() }), body: `${p.plainRule} ${p.englishBridge}` });
    }
    case "sounds":
      return text(T.sounds);
    case "cousins":
      return text(T.cousins);
    case "glue":
      return text(T.glue);
    case "article":
      return text({ ...T.article, title: fillTemplate(T.article.title, { article: "{article}" }), body: fillTemplate(T.article.body, { article: "{article}" }) });
    case "sun_letter":
      // Labeled sound points replace the template body, which would repeat them with another word as its example.
      if (card.points) return { eyebrow: card.eyebrow ?? T.sun_letter.eyebrow, title: card.title ?? T.sun_letter.title, ...(note ? { body: note } : {}), ...(footnote ? { footnote } : {}) };
      return text({ ...T.sun_letter, ...(card.eyebrow ? { eyebrow: card.eyebrow } : {}), ...(card.title ? { title: card.title } : {}) });
  }
}

function rootRevealText(rootId: RootId, note?: CopyLine): TeachText {
  return { eyebrow: T.root_reveal.eyebrow, title: fillTemplate(T.root_reveal.title, { root: tok.root(rootId) }), body: note ?? T.root_reveal.body };
}

/**
 * Builds a step list while keeping it teach-first: `add()` inserts a Micro-Teach card (or a Root
 * Reveal) for every concept the step needs that hasn't been taught yet, then the step itself. Every
 * card it had to insert on its own is listed in `autoTaught`.
 */
class Teacher {
  readonly steps: LessonStep[] = [];
  readonly autoTaught: string[] = [];
  private readonly known: Set<string>;

  constructor(
    known: Iterable<string>,
    private readonly seed: string,
    /** Words the learner has met or this plan builds, used as examples for a Root Reveal. */
    private readonly planWords: readonly WordId[] = [],
  ) {
    this.known = new Set(known);
  }

  knows(concept: string): boolean {
    return this.known.has(concept);
  }

  /** Whether a step with this id is already in the plan. */
  has(id: string): boolean {
    return this.steps.some((s) => "id" in s && s.id === id);
  }

  teach(card: TeachCard, note?: CopyLine, footnote?: CopyLine) {
    this.push({ kind: "teach", id: `${this.seed}:teach:${card.topic}:${cardKey(card)}`, card, text: teachText(card, note, footnote) });
  }

  revealRoot(rootId: RootId, wordIds: readonly WordId[], note?: CopyLine, tone?: "gold") {
    this.push({ kind: "root_reveal", id: `${this.seed}:reveal:${rootId}`, rootId, wordIds, text: rootRevealText(rootId, note), ...(tone ? { tone } : {}) });
  }

  /** Teaches whatever `step` still needs (letters → joins → dots → vowels → root → pattern → sounds → glue → cousins), then adds it. */
  add(step: LessonStep) {
    const before = this.steps.length;
    const missing = stepConcepts(step).requires.filter((c) => !this.known.has(c));
    const of = (prefix: string) => missing.filter((c) => c.startsWith(`${prefix}:`)).map((c) => c.slice(prefix.length + 1));
    const example = "wordId" in step ? step.wordId : this.planWords[0];

    const letters = of("letter");
    if (letters.length > 0) this.teach({ topic: "letters", letters, wordId: example });
    // A new non-connecting letter always gets its joining rule too, even if no step tests it.
    for (const l of letters) if (isNonConnector(l) && !this.known.has(`join:${l}`)) missing.push(`join:${l}`);
    const joins = unique(of("join").filter((l) => l !== "general"));
    if (joins.length > 0 || missing.includes("join:general")) this.teach({ topic: "joins", letters: joins, wordId: example });
    for (const familyId of of("dots") as DotFamilyId[]) this.teach({ topic: "dots", familyId, wordId: example });
    const vowels = of("vowel") as VowelSign[];
    if (vowels.length > 0) this.teach({ topic: "vowels", vowels, wordId: example });
    for (const rootId of of("root") as RootId[]) {
      const shown = this.planWords.filter((id) => WORDS[id].rootId === rootId && this.knows(`word:${id}`));
      this.revealRoot(rootId, shown.length > 0 ? shown : [example]);
    }
    for (const pattern of of("pattern") as PatternId[]) this.teach({ topic: "pattern", pattern, wordId: example });
    for (const duelId of of("sounds") as AcousticDuelId[]) this.teach({ topic: "sounds", duelId });
    const glue = of("glue") as GlueId[];
    if (glue.length > 0 || missing.includes("article")) this.teach({ topic: "glue", glueIds: glue, article: missing.includes("article") });
    if (missing.includes("article:sun") && "wordId" in step && sunLetterToken(step.wordId) >= 0) {
      this.teach({ topic: "sun_letter", wordId: step.wordId, tokenIndex: sunLetterToken(step.wordId) });
    }
    if (missing.includes("cousins") && step.kind === "cousin") {
      const known = WORD_IDS.filter((id) => this.knows(`word:${id}`));
      const cousins = known.filter((id) => WORDS[id].rootId === step.rootId).slice(0, 2);
      const rootLetters = ROOTS[step.rootId].letters;
      const lookAlikeId = known.find((id) => WORDS[id].rootId !== step.rootId && baseLetters(id).some((l) => rootLetters.includes(l)));
      this.teach({ topic: "cousins", rootId: step.rootId, wordIds: cousins, lookAlikeId });
    }
    this.autoTaught.push(...this.steps.slice(before).map((s) => s.id));
    this.push(step);
  }

  private push(step: LessonStep) {
    this.steps.push(step);
    for (const c of stepConcepts(step).teaches) this.known.add(c);
  }
}

/* ---------- Small helpers ---------- */

const isDerived = (w: WordEntity) => isPatternRole(w.role);

/** Builds a shuffled option list and records where the answer landed. */
function choice<T>(correct: T, distractors: readonly T[], seed: string, eq: (a: T, b: T) => boolean = Object.is) {
  const options = seededShuffle([correct, ...distractors], seed);
  return { options, correctIndex: options.findIndex((o) => eq(o, correct)) };
}

/** Shuffles, but never hands back the solved order (so a build tray always needs real taps). */
function scramble<T>(items: readonly T[], seed: string): T[] {
  const out = seededShuffle(items, seed);
  const same = out.every((x, i) => x === items[i]);
  return same && out.length > 1 ? [...out.slice(1), out[0]] : out;
}

/**
 * Picks `count` distractor word IDs: preferred pool first, then words the learner already knows
 * (same role first), then same role, then anything else.
 */
function pickWordFoils(
  target: WordId,
  count: number,
  seed: string,
  preferred: readonly WordId[] = [],
  known: readonly WordId[] = [],
  /** Lesson checks: only words the learner has met (so a foil never shows an untaught letter). */
  knownOnly = false,
): WordId[] {
  const role = WORDS[target].role;
  const pools = knownOnly
    ? [preferred.filter((id) => known.includes(id)), known.filter((id) => WORDS[id].role === role), known]
    : [preferred, known.filter((id) => WORDS[id].role === role), known, WORD_IDS.filter((id) => WORDS[id].role === role), WORD_IDS];
  const picked: WordId[] = [];
  for (const pool of pools) {
    for (const id of seededShuffle(pool, `${seed}:${picked.length}`)) {
      if (picked.length >= count) break;
      if (id === target || picked.includes(id)) continue;
      // Never offer a foil that reads the same as the answer once harakat are stripped.
      if (matchesUnvoweled(WORDS[id].voweled, WORDS[target].voweled)) continue;
      picked.push(id);
    }
  }
  return picked;
}

/** The three forms of a word's vetted context phrase, by star tier. */
export function phraseForStar(word: WordEntity, star: StarTier): string {
  if (star === 1) return word.phraseVoweled;
  if (star === 2) return word.phrasePartial;
  return word.phraseUnvoweled;
}

function targetToken(word: WordEntity, star: StarTier): string {
  return splitArabicTokens(phraseForStar(word, star))[word.phraseTargetIndex];
}

/** The vetted `الـ` prefix, shown before a definite blank so the finished phrase stays grammatical. */
export const DEFINITE_BLANK_PREFIX = DEFINITE_PREFIX.text;
const hasArticle = hasDefiniteArticle;

/* ---------- Step builders ---------- */

function phraseFillStep(wordId: WordId, star: StarTier, seedBase: string, known: readonly WordId[] = []): LessonStep {
  const word = WORDS[wordId];
  const tokens = splitArabicTokens(phraseForStar(word, star));
  const answer = tokens[word.phraseTargetIndex];
  // Distractors are other vetted target tokens in the same star form, preferring words the learner
  // knows and the same article status (so `الـ` alone never gives the answer away).
  const candidates = WORD_IDS.filter((id) => id !== wordId)
    .map((id) => ({ id, token: targetToken(WORDS[id], star) }))
    .filter(
      (c, i, all) =>
        all.findIndex((x) => x.token === c.token) === i && !matchesUnvoweled(c.token, answer) && !tokens.some((x) => matchesUnvoweled(x, c.token)),
    );
  // Every option carries the answer's `الـ` status, so the blank (shown as `الـ[___]` when definite)
  // reads as a grammatical phrase whichever tile is tried — and `الـ` alone never gives it away.
  const pool = candidates.filter((c) => hasArticle(c.token) === hasArticle(answer));
  const knownPool = pool.filter((c) => known.includes(c.id));
  const source = knownPool.length >= 2 ? knownPool : pool;
  const distractors = seededShuffle(
    source.map((c) => c.token),
    `${seedBase}:foils`,
  ).slice(0, 2);
  return {
    kind: "phrase_fill",
    id: `${seedBase}:phrase:${wordId}:${star}`,
    wordId,
    star,
    tokens,
    targetIndex: word.phraseTargetIndex,
    ...choice(answer, distractors, `${seedBase}:phrase:${wordId}`),
  };
}

function blindAudioStep(wordId: WordId, seedBase: string, preferred: readonly WordId[], known: readonly WordId[] = [], knownOnly = false): LessonStep {
  return {
    kind: "blind_audio",
    id: `${seedBase}:blind:${wordId}`,
    wordId,
    ...choice(wordId, pickWordFoils(wordId, 2, `${seedBase}:blind:${wordId}`, preferred, known, knownOnly), `${seedBase}:blind-order:${wordId}`),
  };
}

/**
 * The Dot-Placer's explicit choices, each one tile (keys `1`–`5`): no dots, 1 / 2 / 3 dots above, or
 * 1 dot below. Together they cover every vetted dot family (`ب` 1 below · `ت` 2 above · `ث` 3 above ·
 * `ج` 1 below · `خ` `غ` 1 above · `ح` `ع` none), so the right answer is always one tap away.
 */
export const DOT_OPTIONS: readonly DotConfig[] = [
  { zone: "none", count: 0 },
  { zone: "above", count: 1 },
  { zone: "above", count: 2 },
  { zone: "above", count: 3 },
  { zone: "below", count: 1 },
];

export const sameDots = (a: DotConfig, b: DotConfig) => a.zone === b.zone && a.count === b.count;

/** Dot-Placer: hear the word, then place the dots on the bare base of one of its letters. */
function dotPlacerStep(wordId: WordId, letter: string, seedBase: string): LessonStep | null {
  const family = dotFamilyOf(letter);
  const position = baseLetters(wordId).indexOf(letter);
  if (!family || position < 0) return null;
  const member = family.members.find((m) => m.letter === letter)!;
  return {
    kind: "dot_placer",
    id: `${seedBase}:dots:${wordId}:${position}`,
    wordId,
    letter,
    position,
    familyId: family.id,
    options: DOT_OPTIONS,
    correctIndex: DOT_OPTIONS.findIndex((o) => sameDots(o, member)),
  };
}

/** Adjacent letter pairs of a word (base letters), with whether the first joins the second. */
export function letterPairs(wordId: WordId): Array<{ position: number; letters: [string, string]; joins: boolean }> {
  const letters = baseLetters(wordId);
  return letters.slice(0, -1).map((a, i) => ({ position: i, letters: [a, letters[i + 1]], joins: !isNonConnector(a) }));
}

/** RTL Word Builder: the word's own letter + vowel clusters (or, `bare`, its bare letters), scrambled into a tray. */
function wordBuildStep(wordId: WordId, seedBase: string, bare = false): LessonStep {
  const tiles = bare ? baseLetters(wordId) : segmentLetters(WORDS[wordId].voweled);
  return { kind: "word_build", id: `${seedBase}:build:${wordId}`, wordId, tiles: scramble(tiles, `${seedBase}:build:${wordId}`), ...(bare ? { bare: true as const } : {}) };
}

/**
 * Root-slot Forge: the 3 root letters plus up to 2 of the word's own shape letters (e.g. the `م` of
 * `مَكْتَب`) as look-alikes. If the word has no extra letter, one letter from another vetted root joins.
 */
function morphCraftStep(wordId: WordId, seedBase: string): LessonStep {
  const word = WORDS[wordId];
  const root = ROOTS[word.rootId!].letters;
  let extras = unique(baseLetters(wordId).filter((l) => !root.includes(l))).slice(0, 2);
  if (extras.length === 0) {
    const others = unique(Object.values(ROOTS).flatMap((r) => r.letters)).filter((l) => !root.includes(l));
    extras = seededShuffle(others, `${seedBase}:extra:${wordId}`).slice(0, 1);
  }
  return { kind: "morph_craft", id: `${seedBase}:morph:${wordId}`, wordId, tray: scramble([...root, ...extras], `${seedBase}:tray:${wordId}`) };
}

/** Root + shape clues → meaning. Foils prefer same-root siblings (so the shape is the clue). */
function deduceStep(wordId: WordId, seedBase: string): LessonStep {
  const word = WORDS[wordId];
  const siblings = WORD_IDS.filter((id) => id !== wordId && WORDS[id].rootId === word.rootId && isDerived(WORDS[id]));
  const foils = pickWordFoils(wordId, 2, `${seedBase}:deduce:${wordId}`, siblings);
  return { kind: "deduce", id: `${seedBase}:deduce:${wordId}`, wordId, ...choice(wordId, foils, `${seedBase}:deduce-order:${wordId}`) };
}

function duelSteps(duelId: AcousticDuelId, seedBase: string): LessonStep[] {
  return ACOUSTIC_DUELS[duelId].pairs.map((pair, i) => {
    const playSide: 0 | 1 = seededShuffle([0, 1] as const, `${seedBase}:duel:${i}`)[0];
    return {
      kind: "acoustic_duel",
      id: `${seedBase}:duel:${duelId}:${i}`,
      duelId,
      pair: i,
      playSide,
      options: [pair[0], pair[1]] as const,
      correctIndex: playSide,
    };
  });
}

function cousinSteps(setIds: readonly string[], seedBase: string): LessonStep[] {
  const sameOption = (a: CousinOption, b: CousinOption) => a.kind === b.kind && a.id === b.id;
  return setIds.flatMap((setId) => {
    const set = COUSIN_FOIL_SETS.find((s) => s.id === setId);
    if (!set) return [];
    const truth: CousinOption = { kind: "word", id: set.trueCousinId };
    return [
      {
        kind: "cousin",
        id: `${seedBase}:cousin:${setId}`,
        setId,
        rootId: set.rootId,
        anchorId: set.anchorId,
        ...choice(truth, set.impostors, `${seedBase}:cousin:${setId}`, sameOption),
      },
    ];
  });
}

/* ---------- Concepts learned before a lesson ---------- */

const conceptCache = new Map<LessonId, ReadonlySet<string>>();

/** Every concept the Learn path has taught before `lessonId` (lessons run strictly in order). */
export function conceptsBefore(lessonId: LessonId): Set<string> {
  const cached = conceptCache.get(lessonId);
  if (cached) return new Set(cached);
  const index = LESSONS.findIndex((l) => l.id === lessonId);
  const known = index <= 0 ? new Set<string>() : conceptsAfter(LESSONS[index - 1].id);
  conceptCache.set(lessonId, new Set(known));
  return known;
}

/** Concepts known once `lessonId` is finished. */
export function conceptsAfter(lessonId: LessonId): Set<string> {
  const known = conceptsBefore(lessonId);
  for (const step of planSteps(lessonId, {})) for (const c of stepConcepts(step).teaches) known.add(c);
  return known;
}

/**
 * The words a drill asks for: its target, its word options and its payoff rounds. Popovers never show
 * these (spoiler rule), whether as a word popover or inside a root popover's word row.
 */
export function stepDrillWords(step: LessonStep): Set<WordId> {
  const words = new Set<WordId>();
  if (!isGradedStep(step) && step.kind !== "guess") return words;
  if ("wordId" in step) words.add(step.wordId);
  if ("options" in step && Array.isArray(step.options)) for (const o of step.options) if (typeof o === "string") words.add(o as WordId);
  if (step.kind === "payoff_run") for (const r of step.rounds) words.add(r.wordId);
  if (step.kind === "listen_pick") for (const ref of [step.target, ...step.options]) if (ref.word) words.add(ref.word);
  return words;
}

/** Steps whose answer is a position or a letter, not a word: naming their word gives nothing away. */
const NON_WORD_ANSWER_KINDS: ReadonlySet<LessonStepKind> = new Set<LessonStepKind>(["analogy", "letter_spot", "dot_placer", "join_or_break"]);

/**
 * The words a word popover must not show before the learner answers (spoiler rule): unanswered blind
 * listening targets and options, a spelling builder's target, a Root Spotter's word, an unseen word to
 * deduce, a meaning pick's options. An analogy, a letter spot, a dot or a joining drill has none (its
 * word is the material, not the answer). Lines shown after Check may use popovers freely.
 */
export function stepSpoilerWords(step: LessonStep): Set<WordId> {
  return NON_WORD_ANSWER_KINDS.has(step.kind) ? new Set() : stepDrillWords(step);
}

/**
 * The words taught before step `index` of a lesson's plan: everything earlier lessons taught plus the
 * `word:` concepts of this lesson's earlier steps (the Teacher's own bookkeeping).
 */
export function wordsTaughtBefore(lessonId: LessonId, steps: readonly LessonStep[], index: number): Set<WordId> {
  const concepts = conceptsBefore(lessonId);
  for (const step of steps.slice(0, Math.max(index, 0))) for (const c of stepConcepts(step).teaches) concepts.add(c);
  return new Set([...concepts].filter((c) => c.startsWith("word:")).map((c) => c.slice(5) as WordId));
}

/**
 * Words a later step of the plan (after step `index`) asks the learner to work out (`decode` / `guess`).
 * Until then no popover lists them with their meaning (a root popover's word row, a preview tile), even
 * though a preview has already played them.
 */
export function wordsDeducedAfter(steps: readonly LessonStep[], index: number): Set<WordId> {
  return new Set(steps.slice(index + 1).flatMap((s) => (s.kind === "decode" || s.kind === "guess" ? [s.wordId] : [])));
}

/**
 * The clue a spelling build shows right after a wrong tap: which letter the current slot (0 = rightmost)
 * needs, named by its glossary term where it has one (a dotted-underline popover), else by its glyph.
 */
export function slotClue(slot: number, expected: string): CopyLine {
  const letter = letterByGlyph(letterClusters(expected)[0]?.base ?? expected);
  const name = letter ? (isGlossaryId(letter.id) ? `{${letter.id}}` : tok.letter(letter.id)) : expected;
  return fillTemplate(P.slot_clue, { slot: String(slot + 1), letter: name });
}

/** Words the learner has met before `lessonId`. */
function wordsBefore(lessonId: LessonId): WordId[] {
  const index = LESSONS.findIndex((l) => l.id === lessonId);
  return LESSONS.slice(0, Math.max(index, 0)).flatMap((l) => l.wordIds);
}

/* ---------- Pacing: never 3 graded steps of the same mechanic in a row ---------- */

/** At most this many graded steps of one mechanic may run back to back (teach cards don't count). */
export const MAX_SAME_MECHANIC_RUN = 2;

const wordNeeds = (step: LessonStep) => stepConcepts(step).requires.filter((c) => c.startsWith("word:"));

/**
 * Orders graded steps so no mechanic runs more than MAX_SAME_MECHANIC_RUN times in a row, keeping
 * the authored order wherever it already complies. A step is only placed once the words it needs
 * have been built (or were known before). Pure and deterministic.
 */
export function paceSteps(steps: readonly LessonStep[], known: Iterable<string>): LessonStep[] {
  const seen = new Set(known);
  const pending = [...steps];
  const out: LessonStep[] = [];
  const runKind = () => {
    const graded = out.filter(isGradedStep);
    const tail = graded.slice(-MAX_SAME_MECHANIC_RUN);
    return tail.length === MAX_SAME_MECHANIC_RUN && tail.every((st) => st.kind === tail[0].kind) ? tail[0].kind : null;
  };
  while (pending.length > 0) {
    const ready = pending.filter((st) => wordNeeds(st).every((c) => seen.has(c)));
    const pool = ready.length > 0 ? ready : pending;
    const blocked = runKind();
    const pick = pool.find((st) => !isGradedStep(st) || st.kind !== blocked) ?? pool[0];
    pending.splice(pending.indexOf(pick), 1);
    out.push(pick);
    for (const c of stepConcepts(pick).teaches) seen.add(c);
  }
  return out;
}

/* ---------- Lesson manifests → steps ---------- */

/** `a`, `a and b`, `a, b and c`. */
function listJoin(items: readonly string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const gloss = (id: WordId) => glossInline(WORDS[id].english);
const letterIdTok = (id: LetterId) => tok.letter(id);

/**
 * A step's copy: the template prompt (or the manifest's `note`) plus any feedback lines. A manifest that
 * gives both a `note` and a `prompt` shows the note as an intro above the prompt (the instruction).
 */
function copyFor(spec: StepText, prompt: CopyLine, extra: Partial<StepCopy> = {}): StepCopy {
  const copy: StepCopy = { ...extra, ...(spec.note && spec.prompt ? { intro: spec.note } : {}), prompt: spec.prompt ?? spec.note ?? prompt };
  if (spec.hint) copy.wrongHint = spec.hint;
  if (spec.onCorrect) copy.onCorrect = spec.onCorrect;
  if (spec.reveal) copy.reveal = spec.reveal;
  if (spec.footnote) copy.footnote = spec.footnote;
  return copy;
}

/** A manifest's `compareWith` (one word or several) as a list. */
const compareList = (value: CompareWith | undefined): readonly WordId[] | undefined => (value === undefined ? undefined : typeof value === "string" ? [value] : [...value]);

/**
 * The look-alike trap pair: `lookAlike` (a non-connecting letter) with the letter after it in its word, and the
 * spotted letter with the letter after it in the step's word. Pure cluster slices of vetted words.
 */
function lookAlikePair(letter: LetterId, wordId: WordId, lookAlike: { letter: LetterId; wordId: WordId }): LookAlikePair {
  const pairAfter = (id: WordId, glyph: string, what: string) => {
    const clusters = letterClusters(WORDS[id].voweled);
    const i = clusters.findIndex((c) => c.base === glyph);
    need(i >= 0 && i + 1 < clusters.length ? i : null, `${what}: ${glyph} has no letter after it in ${id}`);
    return clusters[i].text + clusters[i + 1].text;
  };
  const gappedLetter = LETTERS[lookAlike.letter].glyph;
  const joinedLetter = LETTERS[letter].glyph;
  need(!LETTERS[lookAlike.letter].connectsLeft ? true : null, `lookAlike ${lookAlike.letter} must be a non-connecting letter`);
  need(LETTERS[letter].connectsLeft ? true : null, `${letter} must connect to the letter after it`);
  return { gappedLetter, gapped: pairAfter(lookAlike.wordId, gappedLetter, "lookAlike"), joinedLetter, joined: pairAfter(wordId, joinedLetter, "spotlight") };
}

/** The cluster index of a letter inside a word (−1 if absent). */
function clusterOf(wordId: WordId, glyph: string): number {
  return letterClusters(WORDS[wordId].voweled).findIndex((c) => c.base === glyph);
}

/** The pair a non-connecting letter makes with the letter before it (joined) and after it (gapped). */
function connectSlices(wordId: WordId, glyph: string): { joined?: string; gapped?: string } {
  const clusters = letterClusters(WORDS[wordId].voweled);
  const i = clusters.findIndex((c) => c.base === glyph);
  if (i < 0) return {};
  const slice = (a: number, b: number) => clusters.slice(a, b).map((c) => c.text).join("");
  return {
    joined: i > 0 && !isNonConnector(clusters[i - 1].base) ? slice(i - 1, i + 1) : undefined,
    gapped: i + 1 < clusters.length ? slice(i, i + 2) : undefined,
  };
}

/** A vowel callout: the first letter cluster of the word that carries the vowel (a pure split). */
function vowelCallout(spec: VowelCalloutSpec): VowelCallout {
  const clusters = segmentLetters(WORDS[spec.wordId].voweled);
  const cluster = need(clusters.find((cl, i) => vowelSign(cl, clusters[i - 1]) === spec.vowel), `${spec.wordId} has no ${spec.vowel}`);
  return { vowel: spec.vowel, cluster, mark: spec.vowel === "sukun" ? SUKUN_DISPLAY : MARK_DISPLAY[spec.vowel], text: spec.text };
}

interface CompileContext {
  t: Teacher;
  seed: string;
  lesson: LessonNode;
  /** Words met before this lesson plus this lesson's own. */
  knownWords: readonly WordId[];
  ctx: PlanContext;
}

function need<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`lesson manifest: ${what}`);
  return value;
}

/** Compiles one step spec into steps, through the Teacher. */
function compileSpec(spec: StepSpec, c: CompileContext): void {
  const { t, seed, lesson, knownWords } = c;
  /** A pick among fixed options: shuffled with the seed, answer tracked. */
  // `fixedOrder` keeps the options as the manifest lists them.
  const fixed = "fixedOrder" in spec && spec.fixedOrder === true;
  const pick = (wordId: WordId, options: readonly WordId[], key: string) =>
    fixed ? { options: [...options], correctIndex: options.indexOf(wordId) } : choice(wordId, options.filter((o) => o !== wordId), `${seed}:${key}`);
  const callout = "callout" in spec && spec.callout ? { callout: vowelCallout(spec.callout) } : {};
  const tapOnly = "tapToPlayOnly" in spec && spec.tapToPlayOnly ? { tapOnly: true as const } : {};
  /** The word pattern a step teaches when its own copy explains it (`teachesPattern`). */
  const taughtPattern = "teachesPattern" in spec && spec.teachesPattern && "wordId" in spec ? { teachesPattern: need(WORDS[spec.wordId].pattern, `${spec.wordId} has no word pattern`) } : {};
  /** The root a step teaches when its own copy names the root letters (`teachesRoot`). */
  const taughtRoot = "teachesRoot" in spec && spec.teachesRoot && "wordId" in spec ? { teachesRoot: need(WORDS[spec.wordId].rootId, `${spec.wordId} has no root`) } : {};
  switch (spec.kind) {
    /* ----- Teach ----- */
    case "preview": {
      if ("rootId" in spec) {
        const root = ROOT_ENTITIES[spec.rootId];
        const copy = spec.note ?? fillTemplate(P.preview_root, { root: tok.root(spec.rootId), rootLatin: root.latin, core: root.coreMeaning.toLowerCase() });
        return t.add({ kind: "story", id: `${seed}:story:preview`, eyebrow: T.preview.eyebrow, copy, display: { type: "root", rootId: spec.rootId }, teaches: [`root:${spec.rootId}`] });
      }
      if ("rootIds" in spec) {
        // A recap opener: it names roots the learner already knows, so it teaches nothing and needs them all.
        need(spec.rootIds.length > 0 && new Set(spec.rootIds).size === spec.rootIds.length ? true : null, "preview: rootIds must list distinct roots");
        return t.add({
          kind: "story",
          id: `${seed}:story:preview`,
          eyebrow: T.preview.eyebrow,
          copy: need(spec.note, "preview with rootIds needs a note"),
          display: { type: "roots", rootIds: spec.rootIds },
          teaches: [],
          requires: spec.rootIds.map((id) => `root:${id}`),
        });
      }
      const words = listJoin(spec.words.map((id) => `${tok.word(id)} (${gloss(id)})`));
      if (spec.introducesRoot) need(spec.words.some((id) => WORDS[id].rootId === spec.introducesRoot) ? true : null, `preview: no word of ${spec.introducesRoot}`);
      return t.add({
        kind: "story",
        id: `${seed}:story:preview`,
        eyebrow: T.preview.eyebrow,
        copy: spec.note ?? fillTemplate(P.preview_words, { words }),
        display: { type: "words", wordIds: spec.words, ...(spec.allNew ? { hideGloss: spec.words } : {}), ...(spec.mystery ? { mystery: true as const } : {}) },
        teaches: [...spec.words.map((id) => `word:${id}`), ...(spec.introducesRoot ? [`root:${spec.introducesRoot}`] : [])],
      });
    }
    case "teach_letter": {
      const glyphs = spec.letters.map((id) => LETTERS[id].glyph);
      if (spec.contrast) need(spec.letters.includes(EAR_CONTRASTS[spec.contrast].letter) ? true : null, `teach_letter: the ${spec.contrast} ear contrast needs ${spec.contrast} among its letters`);
      if (spec.contrastNote || spec.contrastLabels) need(spec.contrast ? true : null, "teach_letter: contrastNote / contrastLabels need a contrast");
      const cardEntries = Object.entries(spec.cards ?? {}) as Array<[LetterId, CopyLine]>;
      for (const [id] of cardEntries) need(spec.letters.includes(id) ? true : null, `teach_letter: card copy for ${id}, which is not among its letters`);
      const cardNotes = cardEntries.length > 0 ? Object.fromEntries(cardEntries.map(([id, line]) => [LETTERS[id].glyph, line])) : undefined;
      const formEntries = Object.entries(spec.forms ?? {}) as Array<[LetterId, readonly LetterFormId[]]>;
      for (const [id, forms] of formEntries) {
        need(spec.letters.includes(id) ? true : null, `teach_letter: forms for ${id}, which is not among its letters`);
        need(forms.length > 0 && !forms.includes("alone") ? true : null, `teach_letter: forms for ${id} must be joined shapes (start, middle, end)`);
      }
      const cardForms = formEntries.length > 0 ? Object.fromEntries(formEntries.map(([id, forms]) => [LETTERS[id].glyph, forms])) : undefined;
      if (spec.familyRow) need(spec.dots ? true : null, "teach_letter: familyRow needs a dot family (dots)");
      for (const id of spec.joins ?? []) {
        need(spec.letters.includes(id) ? true : null, `teach_letter: joins ${id}, which is not among its letters`);
        need(NON_CONNECTORS.has(LETTERS[id].glyph) ? true : null, `teach_letter: joins ${id}, which is not a non-connecting letter`);
        need(spec.cards?.[id] ? true : null, `teach_letter: joins ${id} needs its card copy to state the joining rule`);
      }
      return t.teach(
        {
          topic: "letters",
          letters: glyphs,
          ...(spec.wordId ? { wordId: spec.wordId } : {}),
          dots: spec.dots,
          ...(spec.contrast ? { contrast: spec.contrast } : {}),
          ...(spec.contrastNote ? { contrastNote: spec.contrastNote } : {}),
          ...(spec.contrastLabels ? { contrastLabels: spec.contrastLabels } : {}),
          ...(cardNotes ? { cardNotes } : {}),
          ...(cardForms ? { cardForms } : {}),
          ...(spec.joins?.length ? { joins: spec.joins.map((id) => LETTERS[id].glyph) } : {}),
          ...(spec.isolatedOnly ? { isolatedOnly: true } : {}),
          ...(spec.familyRow ? { familyRow: true } : {}),
        },
        spec.note,
      );
    }
    case "teach_shape_shifter": {
      const glyph = LETTERS[spec.letter].glyph;
      const target = clusterOf(spec.wordId, glyph);
      need(target >= 0 ? target : null, `${spec.letter} is not in ${spec.wordId}`);
      return t.add({
        kind: "letter_spot",
        id: `${seed}:spot:${spec.letter}`,
        wordId: spec.wordId,
        targets: [target],
        spotlight: glyph,
        ...(spec.lookAlike ? { lookAlike: lookAlikePair(spec.letter, spec.wordId, spec.lookAlike) } : {}),
        copy: {
          // A manifest that gives only a `prompt` has one line for both, so there is no separate intro.
          ...(spec.note || !spec.prompt ? { intro: spec.note ?? fillTemplate(P.shape_shifter, { letter: letterIdTok(spec.letter), start: `{start:${spec.letter}}` }) } : {}),
          prompt: spec.prompt ?? fillTemplate(P.letter_spot, { letters: letterIdTok(spec.letter), word: tok.word(spec.wordId), english: gloss(spec.wordId) }),
          ...(spec.hint ? { wrongHint: spec.hint } : {}),
          ...(spec.onCorrect ? { onCorrect: spec.onCorrect } : {}),
          ...(spec.reveal ? { reveal: spec.reveal } : {}),
          ...(spec.footnote ? { footnote: spec.footnote } : {}),
        },
      });
    }
    case "teach_letter_forms": {
      const glyph = LETTERS[spec.letter].glyph;
      need(clusterOf(spec.wordId, glyph) >= 0 ? true : null, `${spec.letter} is not in ${spec.wordId}`);
      need(spec.forms.length > 0 && new Set(spec.forms).size === spec.forms.length ? true : null, `teach_letter_forms: forms must be distinct and non-empty`);
      return t.teach({ topic: "forms", letter: glyph, forms: spec.forms, wordId: spec.wordId }, spec.note);
    }
    case "teach_vowel_pair":
      return t.teach({ topic: "vowel_pair", pairId: spec.pair }, spec.note);
    case "teach_vowels":
      return t.teach({ topic: "vowels", vowels: spec.marks, wordId: spec.wordId }, spec.note);
    case "teach_join": {
      const glyph = LETTERS[spec.letter].glyph;
      return t.teach({ topic: "connect_rule", letter: glyph, wordId: spec.wordId, ...connectSlices(spec.wordId, glyph) }, spec.note);
    }
    case "teach_joins":
      return t.teach({ topic: "joins", letters: spec.letters.map((id) => LETTERS[id].glyph), wordId: spec.wordId }, spec.note);
    case "teach_dots":
      return t.teach({ topic: "dots", familyId: spec.family, wordId: spec.wordId }, spec.note);
    case "teach_glue":
      return t.teach({ topic: "glue", glueIds: spec.glue, article: false }, spec.note);
    case "teach_article":
      return t.teach({ topic: "article", wordId: spec.wordId, tokenIndex: need(articleToken(spec.wordId) >= 0 ? articleToken(spec.wordId) : null, `${spec.wordId}'s phrase has no الـ`) }, spec.note);
    case "teach_sounds":
      return t.teach({ topic: "sounds", duelId: spec.duel }, spec.note);
    case "teach_cousins":
      return t.teach({ topic: "cousins", rootId: spec.rootId, wordIds: spec.wordIds, lookAlikeId: spec.lookAlikeId }, spec.note);
    case "teach_sun_letter": {
      const tokenIndex = need(sunLetterToken(spec.wordId) >= 0 ? sunLetterToken(spec.wordId) : null, `${spec.wordId}'s phrase has no sun letter`);
      if (spec.contrastWith) {
        // Both sides are vetted definite forms with their own clips; the clear one must not be a sun-letter blend.
        for (const id of [spec.contrastWith, spec.wordId]) need(definiteForm(id) && definiteAudioKey(id) ? true : null, `teach_sun_letter: ${id} has no vetted definite form with a clip`);
        need(!isSunLetterArticle(definiteForm(spec.contrastWith)!) ? true : null, `teach_sun_letter: ${spec.contrastWith}'s definite form is a blend too`);
      }
      if (spec.contrastLabels) need(spec.contrastWith ? true : null, "teach_sun_letter: contrastLabels need contrastWith");
      if (spec.fromBare) need(!spec.contrastWith && definiteAudioKey(spec.wordId) ? true : null, "teach_sun_letter: fromBare needs a definite clip and no contrastWith");
      return t.teach(
        {
          topic: "sun_letter",
          wordId: spec.wordId,
          tokenIndex,
          ...(spec.contrastWith ? { contrastWith: spec.contrastWith } : {}),
          ...(spec.contrastLabels ? { contrastLabels: spec.contrastLabels } : {}),
          ...(spec.eyebrow ? { eyebrow: spec.eyebrow } : {}),
          ...(spec.title ? { title: spec.title } : {}),
          ...(spec.fromBare ? { fromBare: true as const } : {}),
          ...(spec.points ? { points: spec.points } : {}),
        },
        spec.note,
        spec.footnote,
      );
    }
    case "pattern_intro": {
      const p = PATTERN_ENTITIES[spec.pattern];
      const rootId = spec.wordIds.map((id) => WORDS[id].rootId).find((r): r is RootId => Boolean(r)) ?? null;
      // A pattern note compares words from several roots: it needs each of them. Its `prompt` (tap to hear) is the
      // heading and its note the supporting line under it; without a prompt the note is the heading. The words on the
      // cards already show the pattern, so a compare card has no eyebrow unless the manifest gives one.
      const roots = spec.compare ? [...new Set(spec.wordIds.map((id) => WORDS[id].rootId).filter((r): r is RootId => Boolean(r)))] : rootId ? [rootId] : [];
      return t.add({
        kind: "story",
        id: `${seed}:pattern:${spec.pattern}${spec.compare ? `:${spec.wordIds.join("-")}` : ""}`,
        eyebrow: spec.eyebrow ?? (spec.compare ? "" : T.pattern.eyebrow),
        ...(spec.compare ? (spec.prompt ? { title: spec.prompt } : {}) : { title: fillTemplate(T.pattern.title, { category: p.categoryLabel.toLowerCase() }) }),
        copy: spec.note ?? `${p.plainRule} ${p.englishBridge}`,
        display: { type: "pattern", pattern: spec.pattern, wordIds: spec.wordIds, rootId, ...(spec.compare ? { compare: true as const } : {}), ...(spec.compareGloss ? { compareGloss: spec.compareGloss } : {}) },
        teaches: [`pattern:${spec.pattern}`, ...spec.wordIds.filter((id) => WORDS[id].pattern === spec.pattern).map((id) => `word:${id}`)],
        requires: roots.map((r) => `root:${r}`),
      });
    }
    case "root_reveal":
      return t.revealRoot(spec.rootId, spec.wordIds, spec.note, spec.tone);
    case "phrase_read": {
      const teaches = [...(spec.introduces?.glue ?? []).map((g) => `glue:${g}`), ...(spec.introduces?.article ? ["article"] : [])];
      const id = `${seed}:phrase:${spec.wordId}`;
      // Opt-in comprehension check: English choices, the answer among them, and both feedback lines.
      let check: PhraseCheck | undefined;
      if (spec.choices) {
        const answer = need(spec.answer, "phrase_read: choices need an answer");
        need(spec.choices.length >= 2 && new Set(spec.choices).size === spec.choices.length && spec.choices.includes(answer) ? true : null, "phrase_read: choices must be distinct and include the answer");
        const wrongHint = need(spec.hint, "phrase_read: a phrase check needs a hint");
        const onCorrect = need(spec.onCorrect, "phrase_read: a phrase check needs an onCorrect line");
        const choices = fixed ? [...spec.choices] : seededShuffle(spec.choices, `${id}:check:choices`);
        // Locked words: real, distinct phrase word indices (the words the check tests).
        const locked = spec.lockedWordIndices;
        if (locked) {
          const count = splitArabicTokens(WORDS[spec.wordId].phraseVoweled).length;
          need(locked.length > 0 && new Set(locked).size === locked.length && locked.every((i) => Number.isInteger(i) && i >= 0 && i < count) ? true : null, "phrase_read: lockedWordIndices must be distinct phrase word indices");
        }
        // A blank template: at least one blank, and every choice fills each blank once.
        const template = spec.blankTemplate;
        if (template) {
          const blanks = blankTemplateParts(template).length - 1;
          need(blanks > 0 ? true : null, "phrase_read: a blankTemplate needs a _____ blank");
          need(spec.choices.every((c) => blankFills(c).length === blanks && blankFills(c).every((f) => f.trim() === f && f.length > 0)) ? true : null, "phrase_read: every choice fills each blank once (parts joined by ' · ')");
        }
        check = { choices, correctIndex: choices.indexOf(answer), copy: { wrongHint, onCorrect }, ...(locked ? { lockedWords: [...locked] } : {}), ...(template ? { blankTemplate: template } : {}) };
      } else need(spec.answer === undefined && spec.lockedWordIndices === undefined && spec.blankTemplate === undefined ? true : null, "phrase_read: an answer, locked words or a blank template need choices");
      return t.add({
        kind: "story",
        id,
        eyebrow: T.phrase_read.eyebrow,
        // A `prompt` is the card's heading; the `note` then sits under it as a short supporting line. A phrase check
        // with a heading and no note has the heading alone (its peek line comes from the card, not the manifest).
        ...(spec.prompt && (spec.note || !check) ? { title: spec.prompt } : {}),
        copy: spec.note ?? (check && spec.prompt ? spec.prompt : P.phrase_read),
        display: { type: "phrase", wordId: spec.wordId, ...(spec.wholeClip ? { wholeClip: true as const } : {}), ...(check ? { check } : {}) },
        teaches,
        requires: phraseNeeds(spec.wordId).filter((x) => !teaches.includes(x)),
      });
    }
    case "family_compare": {
      const x = spec.extras;
      const stackNeeds: string[] = [];
      if (spec.stack) {
        const { subtitle } = spec.stack;
        // One family takes one subtitle line; several families (stacked one under another) take one per root.
        if (spec.families.length === 1) need(typeof subtitle === "string" ? true : null, "family_compare: a one-family stack has one subtitle line");
        else for (const f of spec.families) need(typeof subtitle === "object" && subtitle[f.rootId] ? true : null, `family_compare: the stack has no subtitle for ${f.rootId}`);
        for (const id of spec.families.flatMap((f) => f.wordIds)) {
          const row = need(spec.stack.rows[id], `family_compare: the stack has no row for ${id}`);
          if (!row.definite) continue;
          need(definiteForm(id) && definiteAudioKey(id) ? true : null, `family_compare: ${id} has no vetted definite form with a clip`);
          stackNeeds.push(...articleNeeds(definiteForm(id)!));
        }
      }
      return t.add({
        kind: "story",
        id: `${seed}:families:${spec.families.map((f) => f.rootId).join("-")}`,
        eyebrow: T.families.eyebrow,
        copy: need(spec.note, "family_compare needs a note"),
        display: { type: "families", families: spec.families, ...(x ? { extras: x } : {}), ...(spec.stack ? { stack: spec.stack } : {}) },
        teaches: [],
        requires: unique([
          ...spec.families.flatMap((f) => [`root:${f.rootId}`, ...f.wordIds.map((id) => `word:${id}`)]),
          ...(x?.words ?? []).map((id) => `word:${id}`),
          ...(x?.glue ?? []).map((g) => `glue:${g}`),
          ...(x?.article ? ["article"] : []),
          ...stackNeeds,
        ]),
      });
    }
    case "story_read": {
      const sentences = storySentences(lesson.id);
      need(sentences.length > 0 ? sentences : null, `${lesson.id} has no story`);
      return t.add({
        kind: "story",
        id: `${seed}:story-read`,
        eyebrow: T.story.eyebrow,
        copy: spec.note ?? P.story_read,
        display: { type: "story", lessonId: lesson.id, ...(spec.fullPassage ? { fullPassage: true as const } : {}), ...(spec.rootLens ? { rootLens: true as const } : {}) },
        teaches: [],
        requires: unique(sentences.flatMap((x) => sentenceNeeds(x.text))),
      });
    }
    case "sentence_read": {
      const sentences = storySentences(lesson.id);
      need(sentences[spec.sentence]?.text, `${lesson.id} has no story sentence ${spec.sentence}`);
      const id = `${seed}:sentence:s${spec.sentence}`;
      let check: StoryCheck | undefined;
      if (spec.check) {
        const q = spec.check;
        need(q.choices.length >= 2 ? true : null, "sentence_read: a story check needs at least two choices");
        // The first listed choice is the answer; the order is shuffled with the seed.
        const choices = seededShuffle(q.choices, `${id}:check:choices`);
        check = { choices, correctIndex: choices.indexOf(q.choices[0]), copy: { prompt: q.prompt, wrongHint: q.hint, onCorrect: q.onCorrect } };
      }
      return t.add({
        kind: "story_sentence",
        id,
        lessonId: lesson.id,
        index: spec.sentence,
        eyebrow: `${T.sentence.eyebrow} ${spec.sentence + 1} of ${sentences.length}`,
        copy: spec.note ?? P.sentence_read,
        ...(check ? { check } : {}),
      });
    }
    case "passage_read": {
      const passage = need(lesson.passage, `${lesson.id} has no passage`);
      return t.add({ kind: "passage", id: `${seed}:passage`, lessonId: lesson.id, text: passage.text, copy: copyFor(spec, P.passage_read) });
    }

    /* ----- Graded ----- */
    case "dot_place": {
      const letter = LETTERS[spec.letter];
      const step = need(dotPlacerStep(spec.wordId, letter.glyph, seed), `${spec.letter} in ${spec.wordId} has no dot family`);
      return t.add({ ...step, copy: copyFor(spec, fillTemplate(P.dot_place, { name: letter.name, letter: letterIdTok(spec.letter) })) } as LessonStep);
    }
    case "connect_break": {
      const pair = need(letterPairs(spec.wordId)[spec.position], `${spec.wordId} has no letter pair at ${spec.position}`);
      return t.add({
        kind: "join_or_break",
        id: `${seed}:join:${pair.letters.join("")}`,
        wordId: spec.wordId,
        position: pair.position,
        letters: pair.letters,
        joins: pair.joins,
        options: ["joins", "breaks"] as const,
        correctIndex: pair.joins ? 0 : 1,
        copy: copyFor(spec, fillTemplate(P.connect_break, { first: letterTok(pair.letters[0]), second: letterTok(pair.letters[1]) })),
      });
    }
    case "letter_spot": {
      const targets = spec.letters.map((id) => clusterOf(spec.wordId, LETTERS[id].glyph));
      need(targets.every((i) => i >= 0) ? targets : null, `${spec.letters.join(", ")} not all in ${spec.wordId}`);
      // A second spot on the same word (L2-3 spots ظ, then ح, in حَفِظَ) adds its letters to keep ids unique.
      const spotId = `${seed}:spot:${spec.wordId}`;
      return t.add({
        kind: "letter_spot",
        id: t.has(spotId) ? `${spotId}:${spec.letters.join("-")}` : spotId,
        wordId: spec.wordId,
        targets,
        ...(spec.joinedTiles ? { joined: true as const } : {}),
        copy: copyFor(spec, fillTemplate(P.letter_spot, { letters: listJoin(spec.letters.map(letterIdTok)), word: tok.word(spec.wordId), english: gloss(spec.wordId) })),
      });
    }
    case "audio_pick": {
      const copy = copyFor(spec, P.audio_pick);
      const step = spec.options
        ? ({ kind: "blind_audio", id: `${seed}:blind:${spec.wordId}`, wordId: spec.wordId, ...pick(spec.wordId, spec.options, `blind:${spec.wordId}`) } as const)
        : blindAudioStep(spec.wordId, seed, lesson.wordIds, knownWords, true);
      return t.add({ ...step, copy, ...callout } as LessonStep);
    }
    case "listen_pick": {
      const key = lexId(spec.target);
      need(spec.options.some((o) => lexId(o) === key) ? true : null, `listen_pick: ${key} is not among its options`);
      const options = fixed ? [...spec.options] : seededShuffle(spec.options, `${seed}:listen:${key}`);
      return t.add({
        kind: "listen_pick",
        id: `${seed}:listen:${key}`,
        target: spec.target,
        options,
        correctIndex: options.findIndex((o) => lexId(o) === key),
        ...(spec.introduces ? { introduces: spec.introduces } : {}),
        copy: copyFor(spec, P.audio_pick),
      });
    }
    case "read_check": {
      const show: ReadShow =
        spec.show.pair !== undefined
          ? { type: "pair", wordIds: spec.show.pair }
          : {
              type: "sentence",
              lessonId: lesson.id,
              index: spec.show.sentence,
              text: need(storySentences(lesson.id)[spec.show.sentence]?.text, `${lesson.id} has no story sentence ${spec.show.sentence}`),
            };
      const id = `${seed}:read:${show.type === "pair" ? show.wordIds.join("-") : `s${show.index}`}`;
      // The first listed choice is the answer.
      const choices = fixed ? [...spec.choices] : seededShuffle(spec.choices, `${id}:choices`);
      return t.add({ kind: "read_check", id, show, choices, correctIndex: choices.indexOf(spec.choices[0]), copy: copyFor(spec, P.read_check) });
    }
    case "vowel_contrast":
      if (spec.sameLetters) need(spec.options.length === 2 ? true : null, "vowel_contrast: sameLetters takes exactly two options");
      return t.add({
        kind: "listen_contrast",
        id: `${seed}:contrast:${spec.wordId}`,
        wordId: spec.wordId,
        ...pick(spec.wordId, spec.options, `contrast:${spec.wordId}`),
        ...(spec.sameLetters ? { sameLetters: true as const } : {}),
        copy: copyFor(spec, P.vowel_contrast),
        ...callout,
        ...tapOnly,
      });
    case "article_contrast": {
      const form = need(definiteForm(spec.wordId), `article_contrast: ${spec.wordId} has no vetted definite form`);
      need(isSunLetterArticle(form) && definiteAudioKey(spec.wordId) ? true : null, `article_contrast: ${spec.wordId}'s definite form needs a sun-letter blend and a clip`);
      const target = spec.target ?? "definite";
      const forms = ["bare", "definite"] as const;
      const options = fixed ? [...forms] : seededShuffle(forms, `${seed}:article:${spec.wordId}`);
      return t.add({ kind: "article_contrast", id: `${seed}:article:${spec.wordId}`, wordId: spec.wordId, options, correctIndex: options.indexOf(target), copy: copyFor(spec, P.vowel_contrast), ...tapOnly });
    }
    case "word_build": {
      const word = WORDS[spec.wordId];
      if (isDerived(word) && spec.tiles !== "letters") {
        return t.add({ ...morphCraftStep(spec.wordId, seed), copy: copyFor(spec, fillTemplate(P.word_forge, { root: tok.root(word.rootId!) })) } as LessonStep);
      }
      return t.add({
        ...wordBuildStep(spec.wordId, seed, spec.tiles === "letters"),
        ...(spec.hideTarget ? { hideTarget: true as const } : {}),
        ...(spec.meaning ? { meaning: spec.meaning } : {}),
        copy: copyFor(spec, fillTemplate(P.word_build, { word: tok.word(spec.wordId), english: gloss(spec.wordId) })),
        ...taughtPattern,
        ...taughtRoot,
        ...callout,
      } as LessonStep);
    }
    case "analogy_mirror": {
      const clusters = letterClusters(WORDS[spec.wordId].voweled);
      const at = clusters.findIndex((cl) => cl.base === LETTERS[spec.insert].glyph);
      need(at >= 0 ? at : null, `${spec.insert} is not in ${spec.wordId}`);
      const gaps = Array.from({ length: clusters.length }, (_, g) => g).filter((g) => g > 0 && g !== at);
      return t.add({
        kind: "analogy",
        id: `${seed}:analogy:${spec.wordId}`,
        fromId: spec.from,
        wordId: spec.wordId,
        ...tapOnly,
        insert: clusters[at].text,
        base: clusters.filter((_, i) => i !== at).map((cl) => cl.text),
        ...choice(at, gaps.slice(0, 2), `${seed}:analogy`),
        copy: copyFor(
          spec,
          fillTemplate(P.analogy_mirror, { from: tok.word(spec.from), fromEnglish: gloss(spec.from), word: tok.word(spec.wordId), english: gloss(spec.wordId), insert: letterIdTok(spec.insert) }),
        ),
        ...taughtPattern,
      });
    }
    case "root_spot": {
      const definite = spec.definite ? { text: need(definiteForm(spec.wordId), `root_spot: ${spec.wordId} has no vetted definite form`), audioKey: need(definiteAudioKey(spec.wordId), `root_spot: ${spec.wordId}'s definite form has no clip`) } : {};
      const word = spec.definite ? `{definite:${spec.wordId}}` : tok.word(spec.wordId);
      return t.add({ kind: "root_spotter", id: `${seed}:rootspot:${spec.wordId}`, wordId: spec.wordId, ...definite, copy: copyFor(spec, fillTemplate(P.root_spot, { word })), ...taughtPattern });
    }
    case "decode_word": {
      const id = `${seed}:decode:${spec.wordId}`;
      const copy = copyFor(spec, fillTemplate(P.decode_word, { word: tok.word(spec.wordId) }));
      const compare = {
        ...(spec.compareWith ? { compareWith: compareList(spec.compareWith) } : {}),
        ...(spec.plainUntilCheck ? { plainUntilCheck: true as const } : {}),
        ...(spec.compareGloss ? { compareGloss: spec.compareGloss } : {}),
      };
      if (spec.choices) {
        // The answer is `answer`, else the first listed choice.
        const answer = spec.answer ?? spec.choices[0];
        need(spec.choices.includes(answer) ? true : null, `decode_word: answer "${answer}" is not among its choices`);
        const choices = fixed ? [...spec.choices] : seededShuffle(spec.choices, `${seed}:decode-choices:${spec.wordId}`);
        return t.add({ kind: "decode", id, wordId: spec.wordId, options: [], choices, correctIndex: choices.indexOf(answer), ...compare, copy });
      }
      return t.add({ kind: "decode", id, wordId: spec.wordId, ...pick(spec.wordId, spec.options, `decode:${spec.wordId}`), ...compare, copy });
    }
    case "deduce_word":
      return t.add({ ...deduceStep(spec.wordId, seed), copy: copyFor(spec, fillTemplate(P.deduce_word, { word: tok.word(spec.wordId) })) } as LessonStep);
    case "guess": {
      const extra = { ...(spec.compareWith ? { compareWith: compareList(spec.compareWith) } : {}), ...(spec.newRoot ? { newRoot: true as const } : {}) };
      const copy = copyFor(spec, fillTemplate(P.decode_word, { word: tok.word(spec.wordId) }));
      const id = `${seed}:guess:${spec.wordId}`;
      if (spec.choices) {
        // The first listed choice is the answer.
        const choices = fixed ? [...spec.choices] : seededShuffle(spec.choices, `${seed}:guess-choices:${spec.wordId}`);
        return t.add({ kind: "guess", id, wordId: spec.wordId, options: [], choices, correctIndex: choices.indexOf(spec.choices[0]), ...extra, copy });
      }
      return t.add({ kind: "guess", id, wordId: spec.wordId, ...pick(spec.wordId, spec.options, `guess:${spec.wordId}`), ...extra, copy });
    }
    case "meaning_pick":
      return t.add({ kind: "meaning_pick", id: `${seed}:meaning:${spec.wordId}`, wordId: spec.wordId, ...pick(spec.wordId, spec.options, `meaning:${spec.wordId}`), copy: copyFor(spec, fillTemplate(P.meaning_pick, { english: gloss(spec.wordId) })) });
    case "phrase_fill": {
      const star = spec.currentStar ? (c.ctx.starOf?.(spec.wordId) ?? 1) : 1;
      return t.add({ ...phraseFillStep(spec.wordId, star, seed, knownWords), copy: copyFor(spec, P.phrase_fill) } as LessonStep);
    }
    case "sound_duel":
      for (const step of duelSteps(spec.duel, seed)) t.add({ ...step, copy: copyFor(spec, P.sound_duel) } as LessonStep);
      return;
    case "cousin_check": {
      const [step] = need(cousinSteps([spec.setId], seed), `unknown cousin set ${spec.setId}`) as Array<Extract<LessonStep, { kind: "cousin" }>>;
      need(step, `unknown cousin set ${spec.setId}`);
      const prompt = fillTemplate(P.cousin_check, { anchor: tok.word(step.anchorId), rootLatin: ROOT_ENTITIES[step.rootId].latin });
      return t.add({ ...step, explained: Boolean(spec.note || spec.reveal), copy: copyFor(spec, prompt) });
    }
    case "comprehension": {
      const passage = need(lesson.passage, `${lesson.id} has no passage`);
      const others = passage.sentenceEnglish.map((_, i) => i).filter((i) => i !== spec.sentence);
      return t.add({
        kind: "comprehension",
        id: `${seed}:comprehension:${spec.sentence}`,
        lessonId: lesson.id,
        sentence: spec.sentence,
        ...choice(spec.sentence, others, `${seed}:comprehension`),
        copy: copyFor(spec, P.comprehension),
      });
    }
    case "payoff": {
      const words = spec.words ?? lesson.wordIds;
      // Foils are extra tiles only: every round offers them, none is ever a round (so none is graded).
      const tiles = unique([...words, ...(spec.foils ?? [])]);
      for (const id of spec.definite ?? []) need(words.includes(id) && definiteForm(id) && definiteAudioKey(id) ? true : null, `payoff: definite ${id} must be a round word with a vetted definite form and clip`);
      // A round's own wrong-answer hint (the cue of the word actually played) replaces the step's shared `hint`.
      for (const id of Object.keys(spec.roundHints ?? {}) as WordId[]) need(words.includes(id) ? true : null, `payoff: roundHints names ${id}, which is not a round word`);
      return t.add({
        kind: "payoff_run",
        id: `${seed}:payoff`,
        rounds: (spec.inOrder ? words : seededShuffle(words, `${seed}:payoff-order`)).map((wordId, i) => ({ wordId, ...pick(wordId, tiles, `payoff:${i}`) })),
        ...(spec.definite?.length ? { definite: [...spec.definite] } : {}),
        ...(spec.roundHints ? { roundHints: spec.roundHints } : {}),
        copy: copyFor(spec, P.payoff),
        ...tapOnly,
      });
    }
  }
}

export interface CompiledLesson extends LessonPlan {
  /** IDs of teach cards the Teacher had to insert because the manifest didn't teach a concept first. */
  autoTaught: string[];
}

/** Compiles a lesson manifest into steps, in authored order. */
export function compileManifest(manifest: LessonManifest, ctx: PlanContext = {}): CompiledLesson {
  const lesson = LESSONS_BY_ID[manifest.id];
  const knownWords = [...wordsBefore(manifest.id), ...lesson.wordIds];
  const t = new Teacher(conceptsBefore(manifest.id), manifest.id, knownWords);
  for (const spec of manifest.steps) compileSpec(spec, { t, seed: manifest.id, lesson, knownWords, ctx });
  return { lessonId: manifest.id, steps: withoutPreviewSpoilers(t.steps), autoTaught: [...t.autoTaught] };
}

/**
 * A word tile shown before a step that asks the learner to work out that word's meaning (`decode` / `guess`)
 * keeps its meaning hidden ("New word"), so a preview never answers a later deduction.
 */
function withoutPreviewSpoilers(steps: LessonStep[]): LessonStep[] {
  return steps.map((step, i) => {
    if (step.kind !== "story" || step.display.type !== "words") return step;
    const later = wordsDeducedAfter(steps, i);
    const hideGloss = step.display.wordIds.filter((id) => later.has(id) || step.display.type === "words" && step.display.hideGloss?.includes(id));
    return hideGloss.length > 0 ? { ...step, display: { ...step.display, hideGloss } } : step;
  });
}

export function compileLesson(lessonId: LessonId, ctx: PlanContext = {}): CompiledLesson {
  return compileManifest(LESSON_MANIFESTS[lessonId], ctx);
}

function planSteps(lessonId: LessonId, ctx: PlanContext): LessonStep[] {
  return compileLesson(lessonId, ctx).steps;
}

export function buildLessonPlan(lessonId: LessonId, ctx: PlanContext = {}): LessonPlan {
  return { lessonId, steps: planSteps(lessonId, ctx) };
}

/** The completion-screen copy a lesson's manifest provides, if any. */
export function lessonWrapUp(lessonId: LessonId): CopyLine | undefined {
  return LESSON_MANIFESTS[lessonId].wrapUp;
}

/** The sentences of a lesson's passage (pure split of the vetted text). */
export function passageSentences(lessonId: LessonId): string[] {
  const text = LESSONS_BY_ID[lessonId].passage?.text;
  return text ? splitSentences(text) : [];
}

/* ---------- Quick Review ---------- */

/**
 * One item per due word, matched to its star tier (SPEC §5):
 * 1★ blind audio-first pick · 2★ partial-vowel Phrase Fill · 3★ unvoweled Phrase Fill (always in context).
 */
export function buildReviewSteps(queue: readonly WordId[], starOf: (wordId: WordId) => StarTier, seed: string): LessonStep[] {
  return queue.map((wordId) => {
    const star = starOf(wordId);
    return star === 1 ? blindAudioStep(wordId, `${seed}:review`, queue) : phraseFillStep(wordId, star, `${seed}:review`, queue);
  });
}

/* ---------- Daily Warm-Up (SPEC §13) ---------- */

/**
 * One card per queued word in its rotated format, built only from words the learner has unlocked (`known`):
 * an Ear Check (hear it, pick it from three Arabic tiles), a Meaning Recall (read it, pick its meaning from
 * three) or a Quick Root Spot (tap its 3 root letters). Foils with the same English meaning are skipped.
 */
export function buildWarmUpSteps(queue: readonly WordId[], formats: readonly WarmUpFormat[], known: readonly WordId[], seed: string): LessonStep[] {
  return queue.map((wordId, i) => {
    const format = formats[i] ?? "ear";
    const base = `${seed}:warmup:${i}`;
    if (format === "root_spot" && WORDS[wordId].rootId) {
      return { kind: "root_spotter", id: `${base}:rootspot:${wordId}`, wordId, copy: { prompt: MASTERY_UI.rootSpotPrompt } };
    }
    if (format === "meaning") {
      const pool = known.filter((id) => WORDS[id].english !== WORDS[wordId].english);
      const foils = pickWordFoils(wordId, 2, `${base}:meaning`, [], pool, true);
      return { kind: "meaning_recall", id: `${base}:meaning:${wordId}`, wordId, ...choice(wordId, foils, `${base}:meaning-order`) };
    }
    // A miss names the word it was (a popover) before the card's one retry.
    const copy = { prompt: MASTERY_UI.earPrompt, wrongHint: fillTemplate(MASTERY_UI.missEar, { word: tok.wordref(wordId) }) };
    return { ...blindAudioStep(wordId, base, [], known, true), copy } as LessonStep;
  });
}

/* ---------- Optional Mastery Test (/roots "Test for 2★ / 3★") ---------- */

/**
 * Two quick checks at the target star form, both in context: a Phrase Fill (2★ partial / 3★
 * unvoweled) and a read-for-meaning pick. Foils prefer words the learner knows.
 */
export function buildMasteryTestSteps(wordId: WordId, star: 2 | 3, known: readonly WordId[], seed = `test:${wordId}:${star}`): LessonStep[] {
  const word = WORDS[wordId];
  const tokens = splitArabicTokens(phraseForStar(word, star));
  const foils = pickWordFoils(wordId, 2, `${seed}:meaning`, [], known);
  return [
    phraseFillStep(wordId, star, seed, known),
    {
      kind: "read_meaning",
      id: `${seed}:read:${wordId}`,
      wordId,
      star,
      tokens,
      targetIndex: word.phraseTargetIndex,
      ...choice(wordId, foils, `${seed}:read-order:${wordId}`),
    },
  ];
}

/* ---------- Placement Gate ---------- */

/** 5 audio-to-word taps; each offers 4 of the 5 placement words. */
export function buildPlacementSteps(seed = "placement"): Array<Extract<LessonStep, { kind: "blind_audio" }>> {
  const words = PLACEMENT_GATE.wordIds;
  return words.map((wordId) => {
    const foils = seededShuffle(
      words.filter((id) => id !== wordId),
      `${seed}:${wordId}`,
    ).slice(0, 3);
    return { kind: "blind_audio", id: `${seed}:${wordId}`, wordId, ...choice<WordId>(wordId, foils, `${seed}:order:${wordId}`) };
  });
}

/* ---------- Display helpers (pure) ---------- */

/** `ك-ت-ب` style root label from vetted root letters. */
export function rootLabel(rootId: RootId): string {
  return ROOTS[rootId].letters.join("-");
}

export function patternName(pattern: PatternId): string {
  return PATTERNS[pattern];
}

/** Words a lesson step teaches or tests (for progress / summaries). */
export function stepWordId(step: LessonStep): WordId | null {
  return "wordId" in step ? step.wordId : null;
}

/* ---------- Early Craft ---------- */

/**
 * Early Root Garden Craft micro-flow (SPEC §6): spending Ink never skips learning — any Micro-Teach
 * card the crafted word still needs (given the lessons already completed), then a brisk root-slot
 * Forge (which plays the Cursive Morph) and a 1★ Phrase Fill.
 */
export function buildCraftSteps(wordId: WordId, completedLessonIds: readonly LessonId[] = []): LessonStep[] {
  const seed = `craft:${wordId}`;
  const known = new Set<string>();
  for (const id of completedLessonIds) for (const c of conceptsAfter(id)) known.add(c);
  const knownWords = LESSONS.filter((l) => completedLessonIds.includes(l.id)).flatMap((l) => l.wordIds);
  const t = new Teacher(known, seed, [...knownWords, wordId]);
  t.add(morphCraftStep(wordId, seed));
  t.add(phraseFillStep(wordId, 1, seed, knownWords));
  return t.steps;
}
