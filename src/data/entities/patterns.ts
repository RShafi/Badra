/**
 * Word patterns — the single source of truth for the four patterns a 3-letter root is poured into.
 * The Arabic template comes from the vetted `PATTERNS` table; the rest is plain English for the
 * `pattern_intro` card (a lesson can still pass a `note` when a specific remark helps).
 */
import { getWordClusterRoles, letterClusters, splitDefiniteArticle, stripPunctuation, type RoleCluster } from "@/engine/arabicUtils";
import { PATTERNS as VETTED_TEMPLATES, PATTERN_FOR_ROLE, ROOTS, WORD_IDS, WORDS } from "../mvpLexicon";
import type { PatternId, PatternRole, WordId } from "../types";

export interface PatternEntity {
  id: PatternId;
  /** The vetted template word, e.g. `فَاعِل`. */
  arabicTemplate: string;
  /** Tier 1 category, e.g. `Doer`. */
  categoryLabel: string;
  /** The compact tag under a patterned word's popover letter strip (`Pattern: Person`). */
  tagLabel: string;
  role: PatternRole;
  /**
   * The short cue under the tag label on a word-family comparison row: the letters the pattern adds, as
   * a copy line (Arabic only as `{kind:id}` tokens).
   */
  rowCue: string;
  /** What the pattern does, in one plain sentence. */
  plainRule: string;
  /** The nearest English habit, in one sentence. */
  englishBridge: string;
  /** Vetted words built on this pattern, in lexicon order. */
  exampleWordIds: readonly WordId[];
}

type PatternInput = Omit<PatternEntity, "arabicTemplate" | "role" | "exampleWordIds">;

const ROLE_OF: Readonly<Record<PatternId, PatternRole>> = Object.fromEntries(
  (Object.entries(PATTERN_FOR_ROLE) as [PatternRole, PatternId][]).map(([role, id]) => [id, role]),
) as Record<PatternId, PatternRole>;

function definePattern(input: PatternInput): PatternEntity {
  return {
    ...input,
    arabicTemplate: VETTED_TEMPLATES[input.id],
    role: ROLE_OF[input.id],
    exampleWordIds: WORD_IDS.filter((id) => WORDS[id].pattern === input.id),
  };
}

const PATTERN_LIST: readonly PatternEntity[] = [
  definePattern({
    id: "faail",
    categoryLabel: "Doer",
    tagLabel: "Person",
    rowCue: "{letter:alif} after the 1st root letter",
    plainRule: "A long “ā” after the first root letter and an “i” after the second names the person who does it.",
    englishBridge: "It works a lot like adding “-er” in English.",
  }),
  definePattern({
    id: "mafal",
    categoryLabel: "Place",
    tagLabel: "Place",
    rowCue: "{cluster:maktab:0}",
    plainRule: "Putting “ma-” in front of the three root letters names the place where it happens.",
    englishBridge: "Think of the way “-ery” turns bake into bakery.",
  }),
  definePattern({
    id: "mafool",
    categoryLabel: "State",
    tagLabel: "Already done",
    rowCue: "{cluster:maktub:0} + {letter:waw}",
    plainRule: "Starting with “ma-” and adding a long “ū” before the last root letter describes what it was done to.",
    englishBridge: "It works a lot like “-ed” or “-en” in English.",
  }),
  definePattern({
    id: "mifaal",
    categoryLabel: "Tool",
    tagLabel: "Tool",
    rowCue: "{cluster:miftah:0} + {letter:alif}",
    plainRule: "Starting with “mi-” and adding a long “ā” before the last root letter names a tool for the action.",
    englishBridge: "Think of an object named after its job.",
  }),
];

export const PATTERN_IDS: readonly PatternId[] = PATTERN_LIST.map((p) => p.id);

export const PATTERN_ENTITIES: Readonly<Record<PatternId, PatternEntity>> = Object.fromEntries(PATTERN_LIST.map((p) => [p.id, p])) as Record<PatternId, PatternEntity>;

/**
 * The semantic role of every base-letter cluster of a vetted word (root / pattern / prefix / plain),
 * read from its root entity and its pattern template. Highlights use these roles, never hand-typed indices.
 */
export function wordLetterRoles(wordId: WordId, text: string = WORDS[wordId].voweled): RoleCluster[] {
  const word = WORDS[wordId];
  return getWordClusterRoles(text, word.rootId ? ROOTS[word.rootId].letters : null, {
    template: word.pattern ? VETTED_TEMPLATES[word.pattern] : undefined,
    templates: ALL_TEMPLATES,
  });
}

/** Every vetted pattern template, for text whose word is not known (a phrase token, a tile). */
const ALL_TEMPLATES: readonly string[] = Object.values(VETTED_TEMPLATES);

const SHADDA = String.fromCharCode(0x651);
const withoutShadda = (s: string) => s.split(SHADDA).join("");

/**
 * The roles of one token of vetted sentence text (a read-along highlight): a vetted word, bare or behind
 * `الـ` (a sun letter's added shadda aside, النَّاظِر), by the shared rule (`wordLetterRoles`, its `الـ` a
 * prefix); anything else (a glue word, a proclitic وَ) all plain. A pure split: the text is never changed.
 */
export function phraseTokenRoles(token: string): RoleCluster[] {
  const text = stripPunctuation(token);
  const word = phraseTokenWord(token);
  return word ? wordLetterRoles(word, text) : letterClusters(text).map((c, index): RoleCluster => ({ index, text: c.text, base: c.base, role: "plain" }));
}

/**
 * The vetted word one token of sentence text spells, bare or behind `الـ` (النَّاظِر → `nazir`), or `null` for a
 * glue word or a proclitic وَ. A pure lookup: the text is never changed.
 */
export function phraseTokenWord(token: string): WordId | null {
  const stem = withoutShadda(splitDefiniteArticle(stripPunctuation(token)).stem);
  return WORD_IDS.find((id) => withoutShadda(WORDS[id].voweled) === stem) ?? null;
}

/**
 * Roles for any vetted text and its root letters when the word id is unknown (e.g. a WordTile given only
 * text): the shared rule, trying every vetted pattern template.
 */
export function wordClusterRoles(text: string, rootLetters: readonly string[] | null | undefined): RoleCluster[] {
  return getWordClusterRoles(text, rootLetters, { templates: ALL_TEMPLATES });
}

/** One row of a word-family comparison: a word pattern, every verb (`verb`), or a word with no taught pattern (`other`). */
export type FamilyRowKey = PatternId | "verb" | "other";

export interface FamilyRow {
  key: FamilyRowKey;
  /** One cell per family, in family order: the family's word for this row, or `null` (an empty slot). */
  cells: ReadonlyArray<WordId | null>;
}

const familyRowKey = (id: WordId): FamilyRowKey => WORDS[id].pattern ?? (WORDS[id].role === "verb" ? "verb" : "other");

/**
 * Word families side by side, aligned strictly by pattern: one row per pattern (verbs share one row), in
 * the order the families first use them, so a row never pairs two different patterns. A family with no
 * word for a row gets an empty slot. Words with no taught pattern (e.g. كِتَاب) come last, one row each.
 */
export function familyPatternRows(families: ReadonlyArray<{ wordIds: readonly WordId[] }>): FamilyRow[] {
  const order: FamilyRowKey[] = [];
  for (const family of families) for (const id of family.wordIds) if (!order.includes(familyRowKey(id))) order.push(familyRowKey(id));
  order.sort((a, b) => Number(a === "other") - Number(b === "other"));
  return order.flatMap((key) => {
    const columns = families.map((f) => f.wordIds.filter((id) => familyRowKey(id) === key));
    const depth = Math.max(...columns.map((c) => c.length));
    return Array.from({ length: depth }, (_, i) => ({ key, cells: columns.map((c) => c[i] ?? null) }));
  });
}

/** The vetted pattern template of a word (`فَاعِل` for كَاتِب), if it has a word pattern. */
export function wordTemplate(wordId: WordId): string | undefined {
  const pattern = WORDS[wordId].pattern;
  return pattern ? VETTED_TEMPLATES[pattern] : undefined;
}
