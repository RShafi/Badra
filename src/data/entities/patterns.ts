/**
 * Word patterns — the single source of truth for the four patterns a 3-letter root is poured into.
 * The Arabic template comes from the vetted `PATTERNS` table; the rest is plain English for the
 * `pattern_intro` card (a lesson can still pass a `note` when a specific remark helps).
 */
import { getWordClusterRoles, type RoleCluster } from "@/engine/arabicUtils";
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
    plainRule: "A long “ā” after the first root letter and an “i” after the second names the person who does it.",
    englishBridge: "It works a lot like adding “-er” in English.",
  }),
  definePattern({
    id: "mafal",
    categoryLabel: "Place",
    tagLabel: "Place",
    plainRule: "Putting “ma-” in front of the three root letters names the place where it happens.",
    englishBridge: "Think of the way “-ery” turns bake into bakery.",
  }),
  definePattern({
    id: "mafool",
    categoryLabel: "State",
    tagLabel: "Already done",
    plainRule: "Starting with “ma-” and adding a long “ū” before the last root letter describes what it was done to.",
    englishBridge: "It works a lot like “-ed” or “-en” in English.",
  }),
  definePattern({
    id: "mifaal",
    categoryLabel: "Tool",
    tagLabel: "Tool",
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

/**
 * Roles for any vetted text and its root letters when the word id is unknown (e.g. a WordTile given only
 * text): the shared rule, trying every vetted pattern template.
 */
export function wordClusterRoles(text: string, rootLetters: readonly string[] | null | undefined): RoleCluster[] {
  return getWordClusterRoles(text, rootLetters, { templates: ALL_TEMPLATES });
}

/** The vetted pattern template of a word (`فَاعِل` for كَاتِب), if it has a word pattern. */
export function wordTemplate(wordId: WordId): string | undefined {
  const pattern = WORDS[wordId].pattern;
  return pattern ? VETTED_TEMPLATES[pattern] : undefined;
}
