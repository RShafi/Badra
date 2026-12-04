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

/** Strips trailing sentence punctuation (`.`) from a vetted passage token. Letters are untouched. */
export function stripPunctuation(token: string): string {
  return token.replace(/[.،؟!]+$/u, "");
}

/** Splits a vetted passage into its sentences (each keeps its own full stop). */
export function splitSentences(passage: string): string[] {
  return passage.split(/(?<=\.)\s+/u).map((s) => s.trim()).filter(Boolean);
}

/** Whether a letter (with or without harakat) is a non-connector: `ا د ذ ر ز و`. */
export function isNonConnector(char: string): boolean {
  return NON_CONNECTORS.has(stripHarakat(char));
}

/** Splits a vetted phrase on whitespace. Token indices match `phraseTargetIndex`. */
export function splitArabicTokens(phrase: string): string[] {
  return phrase.trim().split(/\s+/u).filter(Boolean);
}

/** One base letter plus the combining marks written on it, in their original order. */
export interface LetterCluster {
  base: string;
  marks: string[];
  /** `base + marks`, exactly as it appears in the vetted string. */
  text: string;
}

/**
 * Groups a word into base-letter clusters (`[baseChar, ...combiningMarks]`) by Unicode code point,
 * never by UTF-16 code unit. Every mark (shadda, vowels, sukun, dagger alif) attaches to the letter
 * before it, so `نَّ` and `نَّ` (shadda + fatha in either order) are both one cluster and indices
 * never shift. A mark with no letter before it starts its own cluster. Nothing is added or reordered.
 */
export function letterClusters(word: string): LetterCluster[] {
  const clusters: LetterCluster[] = [];
  for (const char of word) {
    const last = clusters[clusters.length - 1];
    if (isHaraka(char) && last) {
      last.marks.push(char);
      last.text += char;
    } else {
      clusters.push({ base: char, marks: [], text: char });
    }
  }
  return clusters;
}

/** Splits a word into clusters of one base letter plus its trailing harakat (`كَاتِب` → `كَ`,`ا`,`تِ`,`ب`). */
export function segmentLetters(word: string): string[] {
  return letterClusters(word).map((c) => c.text);
}

export type RootLetterSegment = { text: string; isRoot: boolean };

/**
 * Identifies which letter clusters of `word` are its root letters, matching root letters in order
 * against each cluster's base letter (harakat ignored). E.g. `كَاتِب` + [ك,ت,ب] → [true,false,true,true].
 * Each returned segment keeps its harakat attached, so rendering segments as color-only spans inside
 * one ArabicText node never breaks cursive joining.
 */
export function getRootLetterMask(word: string, rootLetters: readonly string[], template?: string): RootLetterSegment[] {
  return letterRoles(word, rootLetters, template).map((c) => ({ text: c.text, isRoot: c.role === "root" }));
}

/* ---------- Semantic letter roles ---------- */

/**
 * What one base-letter cluster does in a word: a `root` letter, a `pattern` letter (the vowels-and-letters
 * frame around the root, e.g. the مَ and و of مَكْتُوب), a `prefix` (the الـ article), or `plain` (a
 * word with no root, e.g. بَاب).
 */
export type LetterRole = "root" | "pattern" | "prefix" | "plain";

export interface RoleCluster {
  /** 0-based base-letter cluster index, counted in reading order (right to left on screen). */
  index: number;
  text: string;
  base: string;
  role: LetterRole;
}

/** The three placeholder root letters of every vetted pattern template (فَاعِل, مَفْعَل, مَفْعُول, مِفْعَال). */
const TEMPLATE_ROOT = ["ف", "ع", "ل"] as const;

/**
 * Each base-letter cluster of a vetted word with its role. Indices are clusters, never UTF-16 units, so
 * harakat, shadda and sukun never shift a highlight. A leading `ال` is the `prefix`. With a vetted
 * pattern `template` whose clusters line up with the word's, the template's ف / ع / ل slots are the root
 * letters and everything else is the pattern; otherwise the root letters are matched in order.
 */
export function letterRoles(word: string, rootLetters: readonly string[] | null | undefined, template?: string): RoleCluster[] {
  const { article } = splitDefiniteArticle(word);
  const clusters = letterClusters(word);
  const prefixCount = article ? 2 : 0;
  const stem = clusters.slice(prefixCount);
  const roles: LetterRole[] = stem.map(() => (rootLetters?.length ? "pattern" : "plain"));
  if (rootLetters?.length) {
    const slots = template ? letterClusters(template) : [];
    const rootIdx = slots.flatMap((s, i) => (TEMPLATE_ROOT.includes(s.base as (typeof TEMPLATE_ROOT)[number]) ? [i] : []));
    const fits = slots.length === stem.length && rootIdx.length === rootLetters.length && rootIdx.every((i, k) => stem[i].base === rootLetters[k]);
    if (fits) {
      for (const i of rootIdx) roles[i] = "root";
    } else {
      let next = 0;
      stem.forEach((c, i) => {
        if (next < rootLetters.length && c.base === rootLetters[next]) {
          roles[i] = "root";
          next += 1;
        }
      });
    }
  }
  return clusters.map((c, index) => ({ index, text: c.text, base: c.base, role: index < prefixCount ? "prefix" : roles[index - prefixCount] }));
}

/* ---------- Definite article (الـ) ---------- */

const ALIF = "ا";
const LAM = "ل";
const SHADDA = "ّ";

/**
 * Splits a vetted token into its `ال` prefix and the rest, by cluster (so the marks stay with their
 * letters): `الكِتَاب` → `{ article: "ال", stem: "كِتَاب" }`. Tokens without `ال` return `article: ""`.
 * A pure split of existing text: nothing is added, removed or re-voweled.
 */
export function splitDefiniteArticle(token: string): { article: string; stem: string } {
  const clusters = letterClusters(token);
  if (clusters.length > 2 && clusters[0].base === ALIF && clusters[1].base === LAM) {
    const article = clusters[0].text + clusters[1].text;
    return { article, stem: token.slice(article.length) };
  }
  return { article: "", stem: token };
}

/** True when a token starts with `ال`. */
export function hasDefiniteArticle(token: string): boolean {
  return splitDefiniteArticle(token).article !== "";
}

/**
 * Sun-letter article: the `ل` of `ال` is silent and the next letter is doubled (it carries a shadda),
 * e.g. `النَّاظِر` is said *an-nāẓir*. Reads the vetted shadda; never guesses from the letter alone.
 */
export function isSunLetterArticle(token: string): boolean {
  const { article, stem } = splitDefiniteArticle(token);
  return article !== "" && (letterClusters(stem)[0]?.marks.includes(SHADDA) ?? false);
}

/* ---------- Positional letter forms (Micro-Teach 3-form strips) ---------- */

/** U+200D ZERO WIDTH JOINER: an invisible joining control, not a letter. */
const ZWJ = "‍";

export interface LetterForms {
  /** Start of a word (joins to the next letter). Non-connectors have no distinct start form. */
  start: string;
  middle: string;
  end: string;
}

/**
 * Start / Middle / End shapes of one vetted letter, for the Micro-Teach 3-form strip. Built only with
 * the invisible zero-width joiner, so the font draws the letter's own contextual glyph and no letter,
 * tatweel or haraka is added. Non-connectors (`ا د ذ ر ز و`) never join forward, so their start form
 * is the plain letter and their middle form equals their end form.
 */
export function letterForms(letter: string): LetterForms {
  if (NON_CONNECTORS.has(letter)) return { start: letter, middle: `${ZWJ}${letter}`, end: `${ZWJ}${letter}` };
  return { start: `${letter}${ZWJ}`, middle: `${ZWJ}${letter}${ZWJ}`, end: `${ZWJ}${letter}` };
}

/**
 * Letter cluster `index` of a vetted word (a pure split, with its harakat), in the shape it has inside the
 * word: when it joins the next letter, the invisible ZWJ is added so it is drawn joined (`مَكْتَب` → `مَ` + ZWJ).
 */
export function joinedCluster(word: string, index: number): string | undefined {
  const clusters = letterClusters(word);
  const cluster = clusters[index];
  if (!cluster) return undefined;
  return index + 1 < clusters.length && !NON_CONNECTORS.has(cluster.base) ? `${cluster.text}${ZWJ}` : cluster.text;
}

/** The base letters a ZWJ-built form contains (for tests: the joiner is the only extra code point). */
export function formBaseLetters(form: string): string {
  return form.split(ZWJ).join("");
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
