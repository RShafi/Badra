/**
 * Pure lesson / review / placement planners (SPEC §5, §10A). Zero React, zero timers.
 * Every Arabic string a step carries is read from the vetted data files (or derived via
 * `stripHarakat` / whitespace or letter splitting); planners only choose and order vetted content.
 * Option and tile order is shuffled with a string seed, so a given plan is always identical.
 *
 * Teach → Touch → Build (SPEC §10A): a `Teacher` tracks which concepts (letters, vowels, dot rules,
 * joining rules, roots, word shapes, sounds) the learner has met. Before any step that asks the
 * learner to act on a concept, it inserts a Micro-Teach card for whatever is still new.
 */
import { L1_1_COPY, L1_2_COPY, L1_3_COPY, L1_P_COPY, type CopyLine } from "@/data/lessonCopy";
import { DOT_FAMILIES, LESSONS, LESSONS_BY_ID, PLACEMENT_GATE, dotFamilyOf, type DotConfig, type DotFamilyId } from "@/data/mvpCurriculum";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, DEFINITE_PREFIX, PATTERNS, ROOTS, WORD_IDS, WORDS, isPatternRole } from "@/data/mvpLexicon";
import { VAULTS } from "@/data/mvpVaults";
import type { AcousticDuelId, CousinOption, GlueId, LessonId, PatternId, RootId, WordEntity, WordId } from "@/data/types";
import {
  hasDefiniteArticle,
  isNonConnector,
  isSunLetterArticle,
  letterClusters,
  matchesUnvoweled,
  segmentLetters,
  splitArabicTokens,
  splitSentences,
  vowelSigns,
  type VowelSign,
} from "./arabicUtils";
import type { StarTier } from "./fsrsEngine";
import { seededShuffle } from "./random";

/* ---------- Step shapes ---------- */

export type ChoiceStep = { id: string; correctIndex: number };

/** A Micro-Teach Beat: the isolated shape / rule + audio + plain English, before anything is asked. */
export type TeachCard =
  | { topic: "letters"; letters: readonly string[]; wordId: WordId }
  | { topic: "joins"; letters: readonly string[]; wordId: WordId }
  | { topic: "dots"; familyId: DotFamilyId; wordId: WordId }
  | { topic: "vowels"; vowels: readonly VowelSign[]; wordId: WordId }
  | { topic: "pattern"; pattern: PatternId; wordId: WordId }
  | { topic: "sounds"; duelId: AcousticDuelId }
  | { topic: "cousins"; rootId: RootId; wordIds: readonly WordId[]; lookAlikeId?: WordId }
  | { topic: "glue"; glueIds: readonly GlueId[]; article: boolean }
  /** Sun-letter note: the `ل` of `الـ` blends into the next letter (`النَّاظِر` = *an-nāẓir*). */
  | { topic: "sun_letter"; wordId: WordId; tokenIndex: number };

/**
 * Human-written copy a guided step shows (`lessonCopy.ts` lines, Arabic as tokens). Steps without it
 * fall back to the component's default prompt.
 */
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
}

type WithCopy = { copy?: StepCopy };

/**
 * What a guided teach card (`story`) shows under its copy. Every Arabic string is read from the data:
 * `words` tappable word tiles · `letters` letter plates with audio (+ an example word with them marked) ·
 * `vowels` the short-vowel marks + example words · `pair` words played in order (pattern cards) ·
 * `root` the root letters · `phrase` a vetted phrase, tap any word · `glue` glue words · `article` الـ.
 */
export type StoryDisplay =
  | { type: "words"; wordIds: readonly WordId[] }
  | { type: "letters"; letters: readonly string[]; exampleId?: WordId }
  | { type: "vowels"; vowels: readonly ("fatha" | "kasra")[]; exampleIds: readonly WordId[] }
  | { type: "pair"; wordIds: readonly WordId[]; rootId: RootId }
  | { type: "root"; rootId: RootId }
  | { type: "phrase"; wordId: WordId }
  | { type: "glue"; glueIds: readonly GlueId[] }
  | { type: "article" };

export type LessonStep =
  | { kind: "teach"; id: string; card: TeachCard }
  | { kind: "root_reveal"; id: string; rootId: RootId; wordIds: readonly WordId[] }
  /** A guided Micro-Teach card: verbatim copy + a display. Declares exactly what it teaches. */
  | { kind: "story"; id: string; eyebrow: string; copy: CopyLine; display: StoryDisplay; teaches: readonly string[] }
  | ({ kind: "dot_placer"; wordId: WordId; letter: string; position: number; familyId: DotFamilyId; options: readonly DotConfig[] } & ChoiceStep & WithCopy)
  | ({ kind: "join_or_break"; wordId: WordId; position: number; letters: readonly [string, string]; joins: boolean; options: readonly ["joins", "breaks"] } & ChoiceStep & WithCopy)
  | ({ kind: "word_build"; id: string; wordId: WordId; tiles: readonly string[] } & WithCopy)
  | { kind: "morph_craft"; id: string; wordId: WordId; tray: readonly string[] }
  | ({ kind: "deduce"; wordId: WordId; options: readonly WordId[] } & ChoiceStep)
  | ({ kind: "root_spotter"; id: string; wordId: WordId } & WithCopy)
  | ({ kind: "phrase_fill"; wordId: WordId; star: StarTier; tokens: readonly string[]; targetIndex: number; options: readonly string[] } & ChoiceStep & WithCopy)
  | ({ kind: "acoustic_duel"; duelId: AcousticDuelId; pair: number; playSide: 0 | 1; options: readonly [string, string] } & ChoiceStep)
  | ({ kind: "cousin"; setId: string; rootId: RootId; anchorId: WordId; options: readonly CousinOption[] } & ChoiceStep & WithCopy)
  | ({ kind: "blind_audio"; wordId: WordId; options: readonly WordId[] } & ChoiceStep & WithCopy)
  /** Read the word at its test star form (2★ partial / 3★ unvoweled, inside its phrase) and pick its meaning. */
  | ({ kind: "read_meaning"; wordId: WordId; star: StarTier; tokens: readonly string[]; targetIndex: number; options: readonly WordId[] } & ChoiceStep)
  | ({ kind: "passage"; id: string; lessonId: LessonId; text: string } & WithCopy)
  /**
   * Tap letters inside a joined word (cluster indices). With `spotlight`, the letter's own shape and its
   * joined start shape are shown side by side first (shape-shifter spotlight), and the step teaches it.
   */
  | ({ kind: "letter_spot"; id: string; wordId: WordId; targets: readonly number[]; spotlight?: string } & WithCopy)
  /** Two look-alike words: hear one, pick it (vowel / sound contrast). */
  | ({ kind: "listen_contrast"; wordId: WordId; options: readonly WordId[] } & ChoiceStep & WithCopy)
  /**
   * Analogy Mirror: `base` is `wordId` split into clusters with `insert` taken out; the learner picks the gap
   * where `insert` goes (gap g = after base cluster g − 1). Teaches the finished word.
   */
  | ({ kind: "analogy"; fromId: WordId; wordId: WordId; insert: string; base: readonly string[]; options: readonly number[] } & ChoiceStep & WithCopy)
  /** Decode before being told: hear a new word made from a known pattern + root, pick its meaning. */
  | ({ kind: "decode"; wordId: WordId; options: readonly WordId[] } & ChoiceStep & WithCopy)
  /** An English meaning → pick the Arabic word that has it. */
  | ({ kind: "meaning_pick"; wordId: WordId; options: readonly WordId[] } & ChoiceStep & WithCopy)
  /** Payoff: hear each word in turn and pick it, no hints. Reports one outcome per word. */
  | ({ kind: "payoff_run"; id: string; rounds: ReadonlyArray<{ wordId: WordId; options: readonly WordId[]; correctIndex: number }> } & WithCopy)
  /** A passage sentence → pick its plain-English meaning from every sentence's meaning. */
  | ({ kind: "comprehension"; lessonId: LessonId; sentence: number; options: readonly number[] } & ChoiceStep & WithCopy);

export type LessonStepKind = LessonStep["kind"];

const GRADED_KINDS: ReadonlySet<LessonStepKind> = new Set<LessonStepKind>([
  "dot_placer", "join_or_break", "word_build", "morph_craft", "deduce", "root_spotter", "phrase_fill", "acoustic_duel", "cousin", "blind_audio", "read_meaning",
  "letter_spot", "listen_contrast", "analogy", "decode", "meaning_pick", "payoff_run", "comprehension",
]);

/** Steps the learner answers (and that can be re-queued when missed). */
export type GradedStep = Exclude<LessonStep, { kind: "teach" | "root_reveal" | "passage" | "story" }>;

export function isGradedStep(step: LessonStep): step is GradedStep {
  return GRADED_KINDS.has(step.kind);
}

export interface LessonPlan {
  lessonId: LessonId;
  steps: LessonStep[];
}

export interface PlanContext {
  /** Current star tier of an unlocked word (passage phrase taps use it). Defaults to 1. */
  starOf?: (wordId: WordId) => StarTier | undefined;
}

/* ---------- Concepts (Teach → Touch → Build) ---------- */

/** Base letters of a vetted word, in order (`كِتَاب` → ك ت ا ب). */
export function baseLetters(wordId: WordId): string[] {
  return letterClusters(WORDS[wordId].voweled).map((c) => c.base);
}

/** The first sun-letter `الـ` token (e.g. `النَّاظِر`) in a word's 1★ phrase, if any. */
export function sunLetterToken(wordId: WordId): number {
  return splitArabicTokens(WORDS[wordId].phraseVoweled).findIndex(isSunLetterArticle);
}

const unique = <T,>(items: readonly T[]) => [...new Set(items)];

/** What a step teaches and what it needs the learner to have met already. */
export function stepConcepts(step: LessonStep): { teaches: string[]; requires: string[] } {
  const letters = (id: WordId) => baseLetters(id).map((l) => `letter:${l}`);
  const vowels = (id: WordId) => vowelSigns(WORDS[id].voweled).map((v) => `vowel:${v}`);
  switch (step.kind) {
    case "teach": {
      const c = step.card;
      switch (c.topic) {
        case "letters":
          return { teaches: c.letters.map((l) => `letter:${l}`), requires: [] };
        case "joins":
          return { teaches: ["join:general", ...c.letters.map((l) => `join:${l}`)], requires: [] };
        case "dots":
          return { teaches: [`dots:${c.familyId}`], requires: [] };
        case "vowels":
          return { teaches: c.vowels.map((v) => `vowel:${v}`), requires: [] };
        case "pattern":
          return { teaches: [`pattern:${c.pattern}`], requires: [] };
        case "sounds":
          return { teaches: [`sounds:${c.duelId}`], requires: [] };
        case "cousins":
          return { teaches: ["cousins"], requires: [] };
        case "glue":
          return { teaches: c.glueIds.map((g) => `glue:${g}`), requires: [] };
        case "sun_letter":
          return { teaches: ["article:sun"], requires: [] };
      }
      break;
    }
    case "root_reveal":
      return { teaches: [`root:${step.rootId}`], requires: [] };
    case "story":
      return { teaches: [...step.teaches], requires: [] };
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
      return { teaches: [`word:${step.wordId}`], requires: [`root:${w.rootId}`, `pattern:${w.pattern}`] };
    }
    case "payoff_run":
      return { teaches: [], requires: unique(step.rounds.flatMap((r) => r.options).map((id) => `word:${id}`)) };
    case "comprehension":
      return { teaches: [], requires: [] };
    case "dot_placer":
      return { teaches: [], requires: [`letter:${step.letter}`, `dots:${step.familyId}`] };
    case "join_or_break":
      return {
        teaches: [],
        requires: [`letter:${step.letters[0]}`, `letter:${step.letters[1]}`, "join:general", ...(step.joins ? [] : [`join:${step.letters[0]}`])],
      };
    case "word_build":
      return { teaches: [`word:${step.wordId}`], requires: unique([...letters(step.wordId), ...vowels(step.wordId)]) };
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
      // Only the 3 root letters are asked about; the pattern's own letters are just shown.
      const root = WORDS[step.wordId].rootId!;
      return { teaches: [], requires: [`root:${root}`, ...ROOTS[root].letters.map((l) => `letter:${l}`)] };
    }
    case "acoustic_duel":
      return { teaches: [], requires: [`sounds:${step.duelId}`] };
    case "cousin": {
      const set = COUSIN_FOIL_SETS.find((s) => s.id === step.setId)!;
      // A guided cousin check explains the idea in its own prompt; the generic one needs the cousins card.
      const cousins = step.copy?.prompt ? [] : ["cousins"];
      return { teaches: [], requires: [`root:${step.rootId}`, ...cousins, `word:${set.anchorId}`, `word:${set.trueCousinId}`] };
    }
    case "phrase_fill":
      // A phrase whose audio has a sun-letter `الـ` (an-nāẓir) needs the sound note first.
      return { teaches: [], requires: [`word:${step.wordId}`, ...(sunLetterToken(step.wordId) >= 0 ? ["article:sun"] : [])] };
    case "blind_audio":
    case "read_meaning":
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
    case "dots":
      return card.familyId;
    case "vowels":
      return card.vowels.join("-");
    case "pattern":
      return card.pattern;
    case "sounds":
      return card.duelId;
    case "cousins":
      return card.rootId;
    case "glue":
      return card.glueIds.join("-") || "article";
    case "sun_letter":
      return card.wordId;
  }
}

/**
 * Builds a step list while keeping it teach-first: `add()` inserts a Micro-Teach card (or a Root
 * Reveal) for every concept the step needs that hasn't been taught yet, then the step itself.
 */
class Teacher {
  readonly steps: LessonStep[] = [];
  private readonly known: Set<string>;

  constructor(
    known: Iterable<string>,
    private readonly seed: string,
    /** Words this plan builds, used as examples for a Root Reveal. */
    private readonly planWords: readonly WordId[] = [],
  ) {
    this.known = new Set(known);
  }

  knows(concept: string): boolean {
    return this.known.has(concept);
  }

  teach(card: TeachCard) {
    this.push({ kind: "teach", id: `${this.seed}:teach:${card.topic}:${cardKey(card)}`, card });
  }

  revealRoot(rootId: RootId, wordIds: readonly WordId[]) {
    if (this.knows(`root:${rootId}`)) return;
    this.push({ kind: "root_reveal", id: `${this.seed}:reveal:${rootId}`, rootId, wordIds });
  }

  /** Teaches whatever `step` still needs (letters → joins → dots → vowels → root → shape → sounds → cousins), then adds it. */
  add(step: LessonStep) {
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
    if (missing.includes("article:sun") && step.kind === "phrase_fill") {
      this.teach({ topic: "sun_letter", wordId: step.wordId, tokenIndex: sunLetterToken(step.wordId) });
    }
    if (missing.includes("cousins") && step.kind === "cousin") {
      const known = WORD_IDS.filter((id) => this.knows(`word:${id}`));
      const cousins = known.filter((id) => WORDS[id].rootId === step.rootId).slice(0, 2);
      const rootLetters = ROOTS[step.rootId].letters;
      const lookAlikeId = known.find((id) => WORDS[id].rootId !== step.rootId && baseLetters(id).some((l) => rootLetters.includes(l)));
      this.teach({ topic: "cousins", rootId: step.rootId, wordIds: cousins, lookAlikeId });
    }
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

type JoinStep = Extract<LessonStep, { kind: "join_or_break" }>;

/** Up to `max` distinct pairs across the words, alternating joins and breaks (a break first when asked). */
function joinOrBreakSteps(wordIds: readonly WordId[], max: number, seedBase: string, breakFirst = false): JoinStep[] {
  const seen = new Set<string>();
  const all: Array<{ wordId: WordId; position: number; letters: [string, string]; joins: boolean }> = [];
  for (const wordId of wordIds) {
    for (const pair of letterPairs(wordId)) {
      const key = pair.letters.join("");
      if (seen.has(key)) continue;
      seen.add(key);
      all.push({ wordId, ...pair });
    }
  }
  const breaks = all.filter((p) => !p.joins);
  const joins = all.filter((p) => p.joins);
  const picked: typeof all = [];
  while (picked.length < max && (breaks.length || joins.length)) {
    const wantJoin = (picked.length % 2 === 0) !== breakFirst;
    const next = (wantJoin ? joins.shift() : breaks.shift()) ?? joins.shift() ?? breaks.shift();
    if (next) picked.push(next);
  }
  return picked.map((p) => ({
    kind: "join_or_break",
    id: `${seedBase}:join:${p.letters.join("")}`,
    wordId: p.wordId,
    position: p.position,
    letters: p.letters,
    joins: p.joins,
    options: ["joins", "breaks"] as const,
    correctIndex: p.joins ? 0 : 1,
  }));
}

/** RTL Word Builder: the word's own letter + vowel clusters, scrambled into a tray. */
function wordBuildStep(wordId: WordId, seedBase: string): LessonStep {
  return { kind: "word_build", id: `${seedBase}:build:${wordId}`, wordId, tiles: scramble(segmentLetters(WORDS[wordId].voweled), `${seedBase}:build:${wordId}`) };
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

/** Interleaves phrase fills and blind checks in pairs: P P B B P P B B (max run 2). */
function phraseAndBlindRounds(phrases: readonly LessonStep[], blinds: readonly LessonStep[]): LessonStep[] {
  const out: LessonStep[] = [];
  for (let i = 0; i < Math.max(phrases.length, blinds.length); i += MAX_SAME_MECHANIC_RUN) {
    out.push(...phrases.slice(i, i + MAX_SAME_MECHANIC_RUN), ...blinds.slice(i, i + MAX_SAME_MECHANIC_RUN));
  }
  return out;
}

/* ---------- Lesson plans ---------- */

/**
 * Chapter 1 (`L1-1`–`L1-3`, v0.1.7): hand-scripted, teach-first lessons that follow
 * Preview → Teach & Spot → Contrast Practice → Payoff, with the verbatim copy from `lessonCopy.ts`.
 * Every step still goes through the Teacher, so a step that needs something untaught would get a
 * Micro-Teach card (`test-sprint2-lessons.ts` asserts none is ever needed here).
 */
function chapterOnePlan(lessonId: LessonId): LessonStep[] {
  const seed = lessonId;
  const lesson = LESSONS_BY_ID[lessonId];
  const t = new Teacher(conceptsBefore(lessonId), seed, [...wordsBefore(lessonId), ...lesson.wordIds]);
  const story = (key: string, eyebrow: string, copy: CopyLine, display: StoryDisplay, teaches: readonly string[]) =>
    t.add({ kind: "story", id: `${seed}:story:${key}`, eyebrow, copy, display, teaches });
  /** A pick among fixed options: shuffled with the seed, answer tracked. */
  const pick = (wordId: WordId, options: readonly WordId[], key: string) => choice(wordId, options.filter((o) => o !== wordId), `${seed}:${key}`);
  const cluster = (wordId: WordId, letter: string) => letterClusters(WORDS[wordId].voweled).findIndex((c) => c.base === letter);
  const payoff = (wordIds: readonly WordId[], copy: CopyLine): LessonStep => ({
    kind: "payoff_run",
    id: `${seed}:payoff`,
    rounds: seededShuffle(wordIds, `${seed}:payoff-order`).map((wordId, i) => ({ wordId, ...pick(wordId, wordIds, `payoff:${i}`) })),
    copy: { prompt: copy },
  });

  switch (lessonId) {
    case "L1-1": {
      const C = L1_1_COPY;
      story("preview", "Lesson preview", C.preview, { type: "words", wordIds: ["bab", "kataba", "kitab"] }, ["word:bab", "word:kataba", "word:kitab"]);
      story("beh-teh", "Two letters, one shape", C.teachBehTeh, { type: "letters", letters: ["ب", "ت"] }, ["letter:ب", "letter:ت", "dots:beh"]);
      t.add({ ...dotPlacerStep("bab", "ب", seed)!, copy: { prompt: C.dotBeh } } as LessonStep);
      t.add({ ...dotPlacerStep("kataba", "ت", seed)!, copy: { prompt: C.dotTeh } } as LessonStep);
      story("alif", "A long vowel", C.teachAlif, { type: "letters", letters: ["ا"], exampleId: "bab" }, ["letter:ا", "join:general", "join:ا", "vowel:long_a"]);
      const [behAlif, alifBeh] = joinOrBreakSteps(["bab"], 2, seed);
      const joinFirst = behAlif.joins ? behAlif : alifBeh;
      const breakSecond = behAlif.joins ? alifBeh : behAlif;
      t.add({ ...joinFirst, copy: { prompt: C.joinBehAlif } });
      t.add({ ...breakSecond, copy: { prompt: C.joinAlifBeh } });
      t.add({
        kind: "letter_spot",
        id: `${seed}:spot:kaf`,
        wordId: "kataba",
        targets: [cluster("kataba", "ك")],
        spotlight: "ك",
        copy: { intro: C.spotlightKaf, prompt: C.spotKaf },
      });
      story("vowels", "Short vowels", C.teachVowels, { type: "vowels", vowels: ["fatha", "kasra"], exampleIds: ["kataba", "kitab"] }, ["vowel:fatha", "vowel:kasra"]);
      t.add({ kind: "blind_audio", id: `${seed}:blind:bab`, wordId: "bab", ...pick("bab", lesson.wordIds, "blind:bab"), copy: { prompt: C.pickBab, wrongHint: C.pickBabHint } });
      t.add({ ...(wordBuildStep("kataba", seed) as Extract<LessonStep, { kind: "word_build" }>), copy: { prompt: C.buildKataba } });
      t.add({ kind: "listen_contrast", id: `${seed}:contrast:kitab`, wordId: "kitab", ...pick("kitab", ["kitab", "kataba"], "contrast"), copy: { prompt: C.vowelContrast } });
      t.add({ kind: "blind_audio", id: `${seed}:blind:kataba`, wordId: "kataba", ...pick("kataba", lesson.wordIds, "blind:kataba"), copy: { prompt: C.pickKataba } });
      t.add(payoff(lesson.wordIds, C.payoff));
      break;
    }
    case "L1-2": {
      const C = L1_2_COPY;
      story("preview", "Lesson preview", C.preview, { type: "words", wordIds: ["katib", "maktab", "maktub"] }, ["root:ktb"]);
      t.add({
        kind: "letter_spot",
        id: `${seed}:spot:mim`,
        wordId: "maktab",
        targets: [cluster("maktab", "م")],
        spotlight: "م",
        copy: { prompt: C.spotlightMim },
      });
      story("katib", "Word pattern: a person", C.patternKatib, { type: "pair", wordIds: ["kataba", "katib"], rootId: "ktb" }, ["pattern:faail", "word:katib"]);
      story("maktab", "Word pattern: a place", C.patternMaktab, { type: "pair", wordIds: ["maktab"], rootId: "ktb" }, ["pattern:mafal", "word:maktab"]);
      story("maktub", "Word pattern: done to it", C.patternMaktub, { type: "pair", wordIds: ["maktub"], rootId: "ktb" }, [
        "pattern:mafool",
        "word:maktub",
        "letter:و",
        "join:و",
        "vowel:damma",
        "vowel:long_u",
      ]);
      t.add({
        kind: "listen_contrast",
        id: `${seed}:contrast:katib`,
        wordId: "katib",
        ...pick("katib", ["katib", "kitab"], "contrast"),
        copy: { prompt: C.soundContrast, wrongHint: C.soundContrastHint },
      });
      const katib = letterClusters(WORDS.katib.voweled).map((c) => c.text);
      const alif = katib.findIndex((c) => c === "ا");
      t.add({
        kind: "analogy",
        id: `${seed}:analogy:katib`,
        fromId: "kataba",
        wordId: "katib",
        insert: katib[alif],
        base: katib.filter((_, i) => i !== alif),
        ...choice(alif, [1, 2, 3].filter((g) => g !== alif), `${seed}:analogy`),
        copy: { prompt: C.analogy },
      } as LessonStep);
      t.add({ kind: "root_spotter", id: `${seed}:spot:maktub`, wordId: "maktub", copy: { prompt: C.rootSpot, reveal: C.rootSpotReveal } });
      t.add({ kind: "meaning_pick", id: `${seed}:meaning:maktab`, wordId: "maktab", ...pick("maktab", lesson.wordIds, "meaning"), copy: { prompt: C.meaningMatch } });
      story("payoff", "Read a phrase", C.payoff, { type: "phrase", wordId: "katib" }, ["glue:fi", "article"]);
      break;
    }
    case "L1-3": {
      const C = L1_3_COPY;
      story("preview", "Lesson preview", C.preview, { type: "root", rootId: "fth" }, ["root:fth"]);
      story("fa", "New letter", C.teachFa, { type: "letters", letters: ["ف"] }, ["letter:ف"]);
      story("hha", "New letter", C.teachHha, { type: "letters", letters: ["ح"] }, ["letter:ح"]);
      t.add({
        kind: "letter_spot",
        id: `${seed}:spot:fataha`,
        wordId: "fataha",
        targets: [cluster("fataha", "ف"), cluster("fataha", "ح")],
        copy: { prompt: C.anchor },
      });
      t.add({ kind: "decode", id: `${seed}:decode:fatih`, wordId: "fatih", ...pick("fatih", ["fatih", "katib", "bab"], "decode:fatih"), copy: { prompt: C.decodeFatih, onCorrect: C.decodeFatihCorrect } });
      t.add({
        kind: "decode",
        id: `${seed}:decode:maftuh`,
        wordId: "maftuh",
        ...pick("maftuh", ["maftuh", "maktub", "fataha"], "decode:maftuh"),
        copy: { prompt: C.decodeMaftuh, onCorrect: C.decodeMaftuhCorrect },
      });
      story("miftah", "Word pattern: a tool", C.toolPattern, { type: "pair", wordIds: ["miftah"], rootId: "fth" }, ["pattern:mifaal", "word:miftah"]);
      t.add({ kind: "blind_audio", id: `${seed}:blind:miftah`, wordId: "miftah", ...pick("miftah", ["miftah", "maftuh", "fataha"], "blind:miftah"), copy: { prompt: C.audioContrast } });
      const [cousin] = cousinSteps(lesson.cousinSetIds ?? [], seed);
      t.add({ ...cousin, copy: { prompt: C.rootFamily, reveal: C.rootFamilyReveal } } as LessonStep);
      t.add({ ...(phraseFillStep("maftuh", 1, seed, [...wordsBefore(lessonId), ...lesson.wordIds]) as Extract<LessonStep, { kind: "phrase_fill" }>), copy: { prompt: C.phraseFill } });
      story("payoff", "Read a sentence", C.payoff, { type: "phrase", wordId: "fataha" }, []);
      break;
    }
  }
  return t.steps;
}

/** The letter a lesson's Dot-Placer uses: a focus letter with a dot family first, else any word letter that has one. */
function dotPlacerLetter(lessonId: LessonId): { wordId: WordId; letter: string } | null {
  const lesson = LESSONS_BY_ID[lessonId];
  const candidates = [...(lesson.focusLetters ?? []), ...lesson.wordIds.flatMap(baseLetters)];
  for (const letter of candidates) {
    if (!DOT_FAMILIES.some((f) => f.members.some((m) => m.letter === letter))) continue;
    const wordId = lesson.wordIds.find((id) => baseLetters(id).includes(letter));
    if (wordId) return { wordId, letter };
  }
  return null;
}

/**
 * Standard 5-beat loop, once per lesson (SPEC §5), taught first (SPEC §10A):
 * new letters → Touch (dots / joins) → Build the Foundational words → Root Reveal → Forge the derived
 * words in their word pattern → Beat 3 (duel / cousin / spotter / deduce) → glue words → Phrase → Blind
 * audio. `paceSteps` keeps any one mechanic to 2 graded steps in a row, so Beat 3 items slot between
 * long runs of Forges and the phrase / blind checks alternate in pairs.
 */
function standardPlan(lessonId: LessonId): LessonStep[] {
  const lesson = LESSONS_BY_ID[lessonId];
  const seed = lessonId;
  const words = lesson.wordIds;
  const known = [...wordsBefore(lessonId), ...words];
  const before = conceptsBefore(lessonId);
  const t = new Teacher(before, seed, words);
  const foundational = words.filter((id) => !isDerived(WORDS[id]));
  const derived = words.filter((id) => isDerived(WORDS[id]));

  // Teach: the lesson's new letters, up front.
  const newLetters = (lesson.focusLetters ?? []).filter((l) => !t.knows(`letter:${l}`));
  if (newLetters.length > 0) {
    const host = words.find((id) => baseLetters(id).some((l) => newLetters.includes(l))) ?? words[0];
    t.teach({ topic: "letters", letters: newLetters, wordId: host });
    // A new non-connecting letter gets its joining rule taught even if no vetted pair tests it (e.g. `ر`).
    const nonJoiners = newLetters.filter((l) => isNonConnector(l) && !t.knows(`join:${l}`));
    if (nonJoiners.length > 0) t.teach({ topic: "joins", letters: nonJoiners, wordId: host });
  }

  // Graded steps in authored order; paceSteps only reorders to break 3-in-a-row runs.
  const graded: LessonStep[] = [];
  if (lesson.exercises.includes("sound_dot_match")) {
    const pick = dotPlacerLetter(lessonId);
    const step = pick ? dotPlacerStep(pick.wordId, pick.letter, seed) : null;
    if (step) graded.push(step);
  }
  if (lesson.exercises.includes("join_or_break")) graded.push(...joinOrBreakSteps(words, 2, seed, true));
  for (const wordId of foundational) graded.push(wordBuildStep(wordId, seed));
  for (const wordId of derived) graded.push(morphCraftStep(wordId, seed));
  if (lesson.acousticDuel) graded.push(...duelSteps(lesson.acousticDuel, seed));
  if (lesson.cousinSetIds?.length) graded.push(...cousinSteps(lesson.cousinSetIds, seed));
  if (lesson.exercises.includes("root_spotter")) {
    const vault = VAULTS.find((v) => v.id === lesson.rootSpotterPrepForVault);
    const spotWord = vault?.bossLock?.wordId ?? derived[0];
    if (spotWord) graded.push({ kind: "root_spotter", id: `${seed}:spot:${spotWord}`, wordId: spotWord });
  }
  if (!lesson.acousticDuel && !lesson.cousinSetIds?.length && derived[0]) graded.push(deduceStep(derived[0], seed));

  // Beat 4: Phrase & Echo, Beat 5: Deploy & Bloom — alternating in pairs.
  const phrases = words.map((wordId) => phraseFillStep(wordId, 1, seed, known));
  const blinds = words.map((wordId) => blindAudioStep(wordId, seed, words, known, true));
  graded.push(...phraseAndBlindRounds(phrases, blinds));

  let glueTaught = lesson.gluesIntroduced.length === 0 && !lesson.introducesDefinitePrefix;
  for (const step of paceSteps(graded, before)) {
    // Glue words this lesson introduces, right before the first phrase that uses them.
    if (!glueTaught && step.kind === "phrase_fill") {
      t.teach({ topic: "glue", glueIds: lesson.gluesIntroduced, article: lesson.introducesDefinitePrefix === true });
      glueTaught = true;
    }
    t.add(step);
  }
  return t.steps;
}

function passagePlan(lessonId: LessonId, ctx: PlanContext): LessonStep[] {
  const lesson = LESSONS_BY_ID[lessonId];
  if (!lesson.passage) return [];
  const known = wordsBefore(lessonId);
  const guided = lessonId === "L1-P";
  const steps: LessonStep[] = [];
  if (guided) {
    steps.push(
      { kind: "story", id: `${lessonId}:story:intro`, eyebrow: "Chapter 1 reading", copy: L1_P_COPY.intro, display: { type: "glue", glueIds: ["hatha", "fi"] }, teaches: ["glue:hatha", "glue:ala"] },
      { kind: "story", id: `${lessonId}:story:article`, eyebrow: "Reminder", copy: L1_P_COPY.articleNote, display: { type: "article" }, teaches: [] },
    );
  }
  steps.push({ kind: "passage", id: `${lessonId}:passage`, lessonId, text: lesson.passage.text, ...(guided ? { copy: { prompt: L1_P_COPY.sentencePrompt } } : {}) });
  for (const wordId of lesson.passage.phraseTapWordIds.slice(0, lesson.passage.phraseTaps)) {
    steps.push(phraseFillStep(wordId, ctx.starOf?.(wordId) ?? 1, lessonId, known));
  }
  const sentence = lesson.passage.comprehensionSentence;
  if (sentence !== undefined) {
    const others = lesson.passage.sentenceEnglish.map((_, i) => i).filter((i) => i !== sentence);
    steps.push({
      kind: "comprehension",
      id: `${lessonId}:comprehension:${sentence}`,
      lessonId,
      sentence,
      ...choice(sentence, others, `${lessonId}:comprehension`),
      ...(guided ? { copy: { prompt: L1_P_COPY.comprehension } } : {}),
    });
  }
  return steps;
}

/** The sentences of a lesson's passage (pure split of the vetted text). */
export function passageSentences(lessonId: LessonId): string[] {
  const text = LESSONS_BY_ID[lessonId].passage?.text;
  return text ? splitSentences(text) : [];
}

function planSteps(lessonId: LessonId, ctx: PlanContext): LessonStep[] {
  const lesson = LESSONS_BY_ID[lessonId];
  return lesson.kind === "guided" ? chapterOnePlan(lessonId) : lesson.kind === "passage" ? passagePlan(lessonId, ctx) : standardPlan(lessonId);
}

export function buildLessonPlan(lessonId: LessonId, ctx: PlanContext = {}): LessonPlan {
  return { lessonId, steps: planSteps(lessonId, ctx) };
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
