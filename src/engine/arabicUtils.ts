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
 * Identifies which letter clusters of `word` are its root letters (a thin view of `getWordClusterRoles`).
 * E.g. `كَاتِب` + [ك,ت,ب] → [true,false,true,true]. Each returned segment keeps its harakat attached, so
 * rendering segments as color-only spans inside one ArabicText node never breaks cursive joining.
 */
export function getRootLetterMask(word: string, rootLetters: readonly string[], template?: string): RootLetterSegment[] {
  return getWordClusterRoles(word, rootLetters, { template }).map((c) => ({ text: c.text, isRoot: c.role === "root" }));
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

/** Tatweel and the invisible joiners: they stretch or join a letter but are never letters themselves. */
const JOINERS: ReadonlySet<string> = new Set(["ـ", "‍", "‌"]);

/** Letter variants folded to the one form the vetted roots use (keheh, Farsi yeh, alif maqsura, wasla). */
const LETTER_VARIANTS: Readonly<Record<string, string>> = {
  "ک": "ك", // ک keheh
  "ڪ": "ك", // ڪ swash kaf
  "ی": "ي", // ی Farsi yeh
  "ى": "ي", // ى alif maqsura
  "ٱ": "ا", // ٱ alif wasla
};

/** Folds one base letter to the form the vetted roots use (`ک` → `ك`); anything else is returned as is. */
export function normalizeArabicLetter(letter: string): string {
  return LETTER_VARIANTS[letter] ?? letter;
}

/**
 * Base-letter clusters for highlighting: like `letterClusters`, but a tatweel or invisible joiner rides
 * on the letter before it (so `مَـ` is one cluster) and each base is normalized for matching. `text`
 * always keeps the exact original characters.
 */
function highlightClusters(word: string): { text: string; base: string; key: string }[] {
  const out: { text: string; base: string; key: string }[] = [];
  for (const c of letterClusters(word)) {
    const last = out[out.length - 1];
    if (JOINERS.has(c.base) && last) {
      last.text += c.text;
      continue;
    }
    out.push({ text: c.text, base: c.base, key: JOINERS.has(c.base) ? "" : normalizeArabicLetter(c.base) });
  }
  return out;
}

export interface ClusterRoleOptions {
  /** The word's own vetted pattern template (`فَاعِل` for كَاتِب), tried first. */
  template?: string;
  /** Other vetted templates to try when the word's own is unknown (e.g. a phrase token). */
  templates?: readonly string[];
}

/** Root-slot indices of a template when it lines up with `stem` letter for letter, else null. */
function templateFit(stem: readonly { key: string }[], template: string, root: readonly string[]): number[] | null {
  const slots = highlightClusters(template);
  if (slots.length !== stem.length) return null;
  const rootIdx: number[] = [];
  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i].key;
    if ((TEMPLATE_ROOT as readonly string[]).includes(slot)) {
      if (stem[i].key !== root[rootIdx.length]) return null;
      rootIdx.push(i);
    } else if (stem[i].key !== slot) {
      return null;
    }
  }
  return rootIdx.length === root.length ? rootIdx : null;
}

/**
 * THE shared highlighting rule: every base-letter cluster of a vetted word with its semantic role. Every
 * root / pattern highlight in the app reads this one function (via `getRootLetterMask`, `letterRoles`,
 * `wordLetterRoles` and `ArabicRoles`).
 *
 * - Clusters, never UTF-16 units: harakat, shadda, sukun, tatweel and joiners stay on their letter.
 * - Letter variants are normalized before matching (`ک` = `ك`).
 * - A leading `ال` is the `prefix` and is never a root letter.
 * - A vetted template whose pattern letters (م, ا, و …) and ف/ع/ل slots both line up with the word decides
 *   the roles exactly, so the مَـ / مِـ prefixes and the ا / و inside the word are `pattern`.
 * - Otherwise the root letters are matched from the end of the word backwards (prefixes such as مَـ come
 *   first, so a root letter repeated in a prefix is never taken).
 * - A word with no root is all `plain`.
 */
export function getWordClusterRoles(
  word: string,
  rootLetters: readonly string[] | null | undefined,
  options: ClusterRoleOptions = {},
): RoleCluster[] {
  const clusters = highlightClusters(word);
  const hasArticle = clusters.length > 2 && clusters[0].key === ALIF && clusters[1].key === LAM;
  const prefixCount = hasArticle ? 2 : 0;
  const stem = clusters.slice(prefixCount);
  const root = (rootLetters ?? []).map(normalizeArabicLetter);
  const roles: LetterRole[] = stem.map(() => (root.length ? "pattern" : "plain"));
  if (root.length) {
    const candidates = [options.template, ...(options.templates ?? [])].filter((t): t is string => Boolean(t));
    let rootIdx: number[] | null = null;
    for (const t of candidates) {
      rootIdx = templateFit(stem, t, root);
      if (rootIdx) break;
    }
    if (!rootIdx) {
      rootIdx = [];
      let next = root.length - 1;
      for (let i = stem.length - 1; i >= 0 && next >= 0; i -= 1) {
        if (stem[i].key === root[next]) {
          rootIdx.push(i);
          next -= 1;
        }
      }
    }
    for (const i of rootIdx) roles[i] = "root";
  }
  return clusters.map((c, index) => ({
    index,
    text: c.text,
    base: c.base,
    role: index < prefixCount ? "prefix" : roles[index - prefixCount],
  }));
}

/** `getWordClusterRoles` with a single template (kept for existing callers). */
export function letterRoles(word: string, rootLetters: readonly string[] | null | undefined, template?: string): RoleCluster[] {
  return getWordClusterRoles(word, rootLetters, { template });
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

/**
 * Letter cluster `index` of a vetted word (a pure split, with its harakat) in its full in-word shape: a ZWJ
 * before it when the letter before it joins forward, and after it when it joins the next letter. A tile
 * shows the shape the learner sees inside the joined word (`مَعْلَم` → `مَ‍` · `‍عْ‍` · `‍لَ‍` · `‍م`).
 */
export function contextualCluster(word: string, index: number): string | undefined {
  const clusters = letterClusters(word);
  const cluster = clusters[index];
  if (!cluster) return undefined;
  const joinsBefore = index > 0 && !NON_CONNECTORS.has(clusters[index - 1].base);
  const joinsAfter = index + 1 < clusters.length && !NON_CONNECTORS.has(cluster.base);
  return `${joinsBefore ? ZWJ : ""}${cluster.text}${joinsAfter ? ZWJ : ""}`;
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
