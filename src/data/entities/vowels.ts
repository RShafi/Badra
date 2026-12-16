/**
 * Vowels — the single source of truth for the short-vowel marks and the three vowel pairs
 * (`a`: ـَ + ا → ـَا · `u`: ـُ + و → ـُو · `i`: ـِ + ي → ـِي), taught by the 3-part `teach_vowel_pair` card.
 *
 * Every example syllable is a slice of letter clusters from a vetted word or glue word (a pure split,
 * `letterClusters`), never typed. The marks shown on their own sit on a tatweel exactly as the v0.1.7 and
 * v0.1.8 briefs wrote them (“ـَ”, “ـُ”, “ـَا” …): display only, never sent to TTS or used for matching.
 */
import { letterClusters } from "@/engine/arabicUtils";
import { glueAudioKey, syllableAudioKey, wordAudioKey } from "../audioKeys";
import { GLUE_WORDS, WORDS } from "../mvpLexicon";
import type { GlueId, WordId } from "../types";
import { LETTERS, type LetterId } from "./letters";

export type ShortMarkId = "fatha" | "kasra" | "damma";
export type VowelPairId = "a" | "u" | "i";

/** A short-vowel mark on its own, on a tatweel (display only). */
export const MARK_DISPLAY: Readonly<Record<ShortMarkId, string>> = { fatha: "ـَ", kasra: "ـِ", damma: "ـُ" };

/** The sukun mark on its own, on a tatweel like the marks above (display only; the glossary shows it). */
export const SUKUN_DISPLAY = "ـْ";

/** The shadda mark (a held, doubled letter) on its own, on a tatweel like the marks above (display only). */
export const SHADDA_DISPLAY = "ـّ";

/** A short vowel + its long-vowel letter, on a tatweel (display only). */
export const LONG_DISPLAY: Readonly<Record<VowelPairId, string>> = { a: "ـَا", u: "ـُو", i: "ـِي" };

/** Plain-English names and one-line explanations of each vowel sign (shown on generic vowel cards). */
export const VOWEL_SIGN_NOTES = {
  fatha: { name: "fatha", how: "A small dash above the letter is a short “a”." },
  kasra: { name: "kasra", how: "A small dash below the letter is a short “i”." },
  damma: { name: "damma", how: "A small curl above the letter is a short “u”." },
  sukun: { name: "sukun", how: "A small circle above means no vowel sound on that letter." },
  long_a: { name: "long ā", how: "Alif after a fatha makes a long “ā”." },
  long_u: { name: "long ū", how: "Wāw after a damma makes a long “ū”." },
  long_i: { name: "long ī", how: "Yāʼ after a kasra makes a long “ī”." },
  plain: { name: "—", how: "" },
} as const;

/* ---------- Examples ---------- */

/** A run of letter clusters `[start, end)` from a vetted word or glue word, with its own clip. */
export interface SyllableSlice {
  source: { kind: "word"; id: WordId } | { kind: "glue"; id: GlueId };
  start: number;
  end: number;
  /** ASCII clip name: the key is `syl_{name}`. */
  name: string;
}

export type VowelExample =
  | { kind: "letter"; id: LetterId }
  | { kind: "syllable"; slice: SyllableSlice }
  | { kind: "word"; id: WordId }
  | { kind: "glue"; id: GlueId };

function sourceText(source: SyllableSlice["source"]): string {
  return source.kind === "word" ? WORDS[source.id].voweled : GLUE_WORDS[source.id].text;
}

/** The vetted text a syllable slice stands for (a pure cluster split). */
export function sliceText(slice: SyllableSlice): string {
  return letterClusters(sourceText(slice.source))
    .slice(slice.start, slice.end)
    .map((c) => c.text)
    .join("");
}

/** What an example shows. A letter shows its clip syllable (`تَ`), so the text matches what you hear. */
export function exampleText(example: VowelExample): string {
  switch (example.kind) {
    case "letter":
      return LETTERS[example.id].tts ?? LETTERS[example.id].glyph;
    case "syllable":
      return sliceText(example.slice);
    case "word":
      return WORDS[example.id].voweled;
    case "glue":
      return GLUE_WORDS[example.id].text;
  }
}

export function exampleAudioKey(example: VowelExample): string | null {
  switch (example.kind) {
    case "letter":
      return LETTERS[example.id].audioKey;
    case "syllable":
      return syllableAudioKey(example.slice.name);
    case "word":
      return wordAudioKey(example.id);
    case "glue":
      return glueAudioKey(example.id);
  }
}

/* ---------- The three vowel pairs ---------- */

export interface VowelPart {
  glyph: string;
  name: string;
  /** Short card heading. When every part of a pair has one, the card shows its parts side by side. */
  label?: string;
  explanation?: string;
}

export interface VowelPair {
  id: VowelPairId;
  /** Card heading. */
  title: string;
  shortMark: VowelPart & { markId: ShortMarkId; example: VowelExample };
  letterAlone: VowelPart & { letterId: LetterId; example: VowelExample };
  combinedLong: VowelPart & { examples: readonly VowelExample[] };
}

const syllable = (name: string, source: SyllableSlice["source"], start: number, end: number): VowelExample => ({
  kind: "syllable",
  slice: { name, source, start, end },
});

const PAIR_LIST: readonly VowelPair[] = [
  {
    id: "a",
    title: "Short “a”, alif, and long “ā”",
    shortMark: {
      markId: "fatha", glyph: MARK_DISPLAY.fatha, name: "fatha",
      label: "Short 'a'",
      example: { kind: "letter", id: "ta" },
    },
    letterAlone: {
      letterId: "alif", glyph: LETTERS.alif.glyph, name: "alif",
      label: "Vertical letter",
      explanation: "No consonant sound of its own—it's a vowel helper that stretches 'a'",
      example: { kind: "letter", id: "alif" },
    },
    combinedLong: {
      glyph: LONG_DISPLAY.a, name: "long ā",
      label: "Combined",
      explanation: "Stretches 'a' into a long 'ā'.",
      // تَا is clusters 1–3 of كِتَاب.
      examples: [syllable("taa", { kind: "word", id: "kitab" }, 1, 3), { kind: "word", id: "bab" }],
    },
  },
  {
    id: "u",
    title: "Short “u”, wāw, and long “ū”",
    shortMark: {
      markId: "damma", glyph: MARK_DISPLAY.damma, name: "damma",
      label: "Short 'u'",
      // تُ is cluster 2 of مَكْتُوب.
      example: syllable("tu", { kind: "word", id: "maktub" }, 2, 3),
    },
    letterAlone: {
      letterId: "waw", glyph: LETTERS.waw.glyph, name: "wāw",
      label: "On its own, makes a 'w' sound",
      example: { kind: "letter", id: "waw" },
    },
    combinedLong: {
      glyph: LONG_DISPLAY.u, name: "long ū",
      label: "Combined",
      explanation: "Stretches 'u' into a long 'ū'.",
      // تُو is clusters 2–4 of مَكْتُوب.
      examples: [syllable("tuu", { kind: "word", id: "maktub" }, 2, 4), { kind: "word", id: "maktub" }],
    },
  },
  {
    id: "i",
    title: "Short “i”, yāʼ, and long “ī”",
    shortMark: {
      markId: "kasra", glyph: MARK_DISPLAY.kasra, name: "kasra",
      label: "Short 'i'",
      // كِ is cluster 0 of كِتَاب.
      example: syllable("ki", { kind: "word", id: "kitab" }, 0, 1),
    },
    letterAlone: {
      letterId: "ya", glyph: LETTERS.ya.glyph, name: "yāʼ",
      label: "On its own, makes a 'y' sound",
      example: { kind: "letter", id: "ya" },
    },
    combinedLong: {
      glyph: LONG_DISPLAY.i, name: "long ī",
      label: "Combined",
      explanation: "Stretches 'i' into a long 'ī'.",
      examples: [{ kind: "glue", id: "fi" }],
    },
  },
];

export const VOWEL_PAIR_IDS: readonly VowelPairId[] = PAIR_LIST.map((p) => p.id);

export const VOWEL_PAIRS: Readonly<Record<VowelPairId, VowelPair>> = Object.fromEntries(PAIR_LIST.map((p) => [p.id, p])) as Record<VowelPairId, VowelPair>;

/** Every example across the pairs (for the audio manifest and the validator). */
export function vowelPairExamples(pair: VowelPair): VowelExample[] {
  return [pair.shortMark.example, pair.letterAlone.example, ...pair.combinedLong.examples];
}

/** Syllable slices that need their own clip, deduped by name. */
export function vowelSyllables(): SyllableSlice[] {
  const seen = new Map<string, SyllableSlice>();
  for (const pair of PAIR_LIST) {
    for (const ex of vowelPairExamples(pair)) if (ex.kind === "syllable" && !seen.has(ex.slice.name)) seen.set(ex.slice.name, ex.slice);
  }
  return [...seen.values()];
}

/** The planner concepts a pair card teaches: the short mark, the letter, the long vowel. */
export function vowelPairConcepts(pair: VowelPair): string[] {
  const letter = LETTERS[pair.letterAlone.letterId];
  return [
    `vowel:${pair.shortMark.markId}`,
    `letter:${letter.glyph}`,
    `vowel:long_${pair.id}`,
    // A non-connecting letter (alif, wāw) carries its joining rule on the card too.
    ...(letter.connectsLeft ? [] : [`join:${letter.glyph}`]),
  ];
}
