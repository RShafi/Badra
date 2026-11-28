/**
 * Pure Arabic text helpers (SPEC §8). Zero React, zero timers.
 * Every helper only splits, measures, or strips existing vetted strings — none adds letters or harakat.
 */

/**
 * Tashkeel / harakat: U+064B–U+065F (tanwin, fatha, damma, kasra, shadda, sukun, extended marks),
 * U+0610–U+061A (honorific / small high marks), U+06D6–U+06ED (Quranic annotation marks),
 * plus the dagger alif U+0670.
 */
const HARAKAT_CLASS = "\\u064B-\\u065F\\u0610-\\u061A\\u06D6-\\u06ED\\u0670";
const HARAKAT_GLOBAL = new RegExp(`[${HARAKAT_CLASS}]`, "g");
const HARAKAT_SINGLE = new RegExp(`^[${HARAKAT_CLASS}]$`);

/** The only sanctioned way to derive unvoweled text: `هٰذَا` → `هذا`. */
export function stripHarakat(text: string): string {
  return text.replace(HARAKAT_GLOBAL, "");
}

/** True for a single tashkeel / harakat code point (including the dagger alif). */
export function isHaraka(char: string): boolean {
  return HARAKAT_SINGLE.test(char);
}

/** Letters that never connect to the following (left-hand) letter. */
export const NON_CONNECTORS: ReadonlySet<string> = new Set(["ا", "د", "ذ", "ر", "ز", "و"]);

/** Whether a letter (with or without harakat) is a non-connector: `ا د ذ ر ز و`. */
export function isNonConnector(char: string): boolean {
  return NON_CONNECTORS.has(stripHarakat(char));
}

/** Splits a vetted phrase on whitespace. Token indices match `phraseTargetIndex`. */
export function splitArabicTokens(phrase: string): string[] {
  return phrase.trim().split(/\s+/u).filter(Boolean);
}

/** Splits a word into clusters of one base letter plus its trailing harakat (`كَاتِب` → `كَ`,`ا`,`تِ`,`ب`). */
export function segmentLetters(word: string): string[] {
  const clusters: string[] = [];
  for (const char of word) {
    if (isHaraka(char) && clusters.length > 0) {
      clusters[clusters.length - 1] += char;
    } else {
      clusters.push(char);
    }
  }
  return clusters;
}

export type RootLetterSegment = { text: string; isRoot: boolean };

/**
 * Identifies which letter clusters of `word` are its root letters, matching root letters in order
 * against each cluster's base letter (harakat ignored). E.g. `كَاتِب` + [ك,ت,ب] → [true,false,true,true].
 * Each returned segment keeps its harakat attached, so rendering segments as color-only spans inside
 * one ArabicText node never breaks cursive joining.
 */
export function getRootLetterMask(word: string, rootLetters: readonly string[]): RootLetterSegment[] {
  let next = 0;
  return segmentLetters(word).map((cluster) => {
    const isRoot = next < rootLetters.length && stripHarakat(cluster) === rootLetters[next];
    if (isRoot) next += 1;
    return { text: cluster, isRoot };
  });
}

/**
 * Letters that carry nuqat (dots). Used only to choose which existing letters to accent during the
 * Cursive Morph *nuqat* pulse — it never adds or changes text.
 */
export const DOTTED_LETTERS: ReadonlySet<string> = new Set([
  "ب", "ت", "ث", "ج", "خ", "ذ", "ز", "ش", "ض", "ظ", "غ", "ف", "ق", "ن", "ي", "ة",
]);

export function hasNuqat(cluster: string): boolean {
  return DOTTED_LETTERS.has(stripHarakat(cluster));
}

/** Answer matching: two vetted strings match when they are identical once harakat are stripped. */
export function matchesUnvoweled(a: string, b: string): boolean {
  return stripHarakat(a).trim() === stripHarakat(b).trim();
}

/* ---------- Vowel signs (Micro-Teach vowel cards, SPEC §10A) ---------- */

export type VowelSign = "fatha" | "kasra" | "damma" | "sukun" | "long_a" | "long_u" | "long_i" | "plain";

const FATHA = "َ";
const DAMMA = "ُ";
const KASRA = "ِ";
const SUKUN = "ْ";

/**
 * Classifies one letter cluster (from `segmentLetters`) by the vowel it carries: its haraka, or a long
 * vowel for a bare `ا`, or a bare `و` / `ي` after a damma / kasra. Reads existing marks only.
 */
export function vowelSign(cluster: string, previous?: string): VowelSign {
  if (cluster.includes(FATHA)) return "fatha";
  if (cluster.includes(KASRA)) return "kasra";
  if (cluster.includes(DAMMA)) return "damma";
  if (cluster.includes(SUKUN)) return "sukun";
  const base = stripHarakat(cluster);
  if (base === "ا") return "long_a";
  if (base === "و" && previous?.includes(DAMMA)) return "long_u";
  if (base === "ي" && previous?.includes(KASRA)) return "long_i";
  return "plain";
}

/** The distinct vowel signs a vetted word uses (in first-seen order), `plain` excluded. */
export function vowelSigns(word: string): VowelSign[] {
  const clusters = segmentLetters(word);
  const signs = clusters.map((c, i) => vowelSign(c, clusters[i - 1])).filter((v) => v !== "plain");
  return [...new Set(signs)];
}
