/**
 * Pure Arabic text helpers (SPEC §8). Zero React, zero timers.
 * These helpers only split, mark or strip existing vetted strings — they never add letters or harakat.
 */

/** Harakat U+064B–U+0652 (tanwin, fatha, damma, kasra, shadda, sukun) + dagger alif U+0670. */
const HARAKAT_RE = /[ً-ْٰ]/g;

/** Any Arabic combining mark that attaches to the preceding base letter. */
const COMBINING_RE = /[ؐ-ًؚ-ٰٟۖ-ۭ]/;

/** The only sanctioned way to derive unvoweled text: `هٰذَا` → `هذا`. */
export function stripHarakat(text: string): string {
  return text.replace(HARAKAT_RE, "");
}

/** Splits a word into clusters of one base letter plus its trailing marks (e.g. `كَ`, `ا`, `تِ`, `ب`). */
export function segmentLetters(word: string): string[] {
  const clusters: string[] = [];
  for (const char of word) {
    if (COMBINING_RE.test(char) && clusters.length > 0) {
      clusters[clusters.length - 1] += char;
    } else {
      clusters.push(char);
    }
  }
  return clusters;
}

export type MarkedLetter = { text: string; isRoot: boolean };

/**
 * Marks the root letters of a word, matching them left-to-right in root order against each
 * cluster's base letter (e.g. `كَاتِب` with root ك-ت-ب marks ك, ت, ب but not ا).
 */
export function markRootLetters(word: string, rootLetters: readonly string[]): MarkedLetter[] {
  let next = 0;
  return segmentLetters(word).map((cluster) => {
    const base = stripHarakat(cluster);
    const isRoot = next < rootLetters.length && base === rootLetters[next];
    if (isRoot) next += 1;
    return { text: cluster, isRoot };
  });
}
