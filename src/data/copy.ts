/**
 * Copy lines: plain English with `{kind:id}` tokens wherever Arabic appears. Arabic is never typed
 * into an English string — `resolveCopy()` swaps each token for the vetted text from the data files:
 *   {word:bab}     → WORDS.bab.voweled                  (بَاب)
 *   {wordref:bab}  → the same word, rendered as a word popover (meaning, tap-to-play clip, letter strip).
 *                    Opt-in, for supporting / reference words only: never a drill's target (spoiler rule).
 *   {letter:ba}    → LETTERS.ba.glyph                    (ب)
 *   {start:kaf}    → LETTERS.kaf.initial, the joined start shape (ZWJ only, no added letters)
 *   {middle:ayn}   → LETTERS.ayn.medial, the joined middle shape (ZWJ on both sides, no added letters)
 *   {vowel:fatha}  → MARK_DISPLAY.fatha, the mark on its own ({vowel:sukun} → SUKUN_DISPLAY, {vowel:shadda} → SHADDA_DISPLAY)
 *   {long:a}       → LONG_DISPLAY.a, short vowel + long-vowel letter
 *   {glue:fi}      → GLUE_WORDS.fi.text                  (فِي)
 *   {root:ktb}     → the root letters joined with “-”    (ك-ت-ب), rendered as a root popover (letters,
 *                    core meaning, the root's words taught so far)
 *   {article}      → DEFINITE_PREFIX.text                (الـ)
 *   {cluster:maktab:0} → letter cluster 0 of WORDS.maktab, in its joined shape (مَ + ZWJ; a pure split)
 *   {contrast:alam_ayn} → one side of an ear-contrast minimal pair (EAR_CONTRASTS, owner-supplied), e.g. عَلَم next to أَلَم
 *   {definite:nazir} → the word's definite form as vetted text writes it (`definiteForm`, a pure split), النَّاظِر
 *   {definiteref:nazir} → the same definite form, rendered as the word's popover (feedback after Check)
 *   {waref:katib}  → the word joined to its proclitic وَ as a story writes it (`joinedWaForm`, a pure join), وَالكَاتِب,
 *                    rendered as the word's popover (feedback after Check)
 * Glossary terms (`entities/glossary.ts`) are English, not Arabic tokens: `{fatha}` renders the entry's
 * display name and `{root|roots}` a custom label; the UI underlines them and opens the entry. A glossary
 * token has no colon, so `{root}` is the glossary term and `{root:ktb}` the root letters.
 * Templates (`promptTemplates.ts`) also carry `{{param}}` slots, filled by `fillTemplate()` before
 * resolving. `scripts/validate-content.ts` resolves every line and checks its tokens and case.
 */
import { joinedCluster } from "@/engine/arabicUtils";
import { GLOSSARY_TOKEN_SOURCE, glossaryLabel, isGlossaryId, type GlossaryId } from "./entities/glossary";
import { LETTERS, isLetterId } from "./entities/letters";
import { LONG_DISPLAY, MARK_DISPLAY, SHADDA_DISPLAY, SUKUN_DISPLAY } from "./entities/vowels";
import { DEFINITE_PREFIX, EAR_CONTRASTS, GLUE_WORDS, ROOTS, WORDS } from "./mvpLexicon";
import { definiteForm, joinedWaForm } from "./entities/lexicon";
import type { GlueId, RootId, WordId } from "./types";
import type { WordRefForm } from "./entities/wordRef";

/** A copy line: English with `{kind:id}` tokens for any Arabic. */
export type CopyLine = string;

/**
 * English text, vetted Arabic (with `wordRef` for a `{wordref:id}` word popover and `rootRef` for a
 * `{root:id}` root popover; plain renderers just show the Arabic), or a glossary term (its English label + the entry it opens).
 */
export type CopyPart =
  | { text: string; lang: "en" }
  | { text: string; lang: "ar"; wordRef?: WordId; wordForm?: WordRefForm; rootRef?: RootId }
  | { text: string; lang: "term"; termId: GlossaryId };

/**
 * Groups: 1–2 an Arabic token `{kind:id}` · 3 `{article}` · 4–5 a glossary term `{termId}` / `{termId|label}`.
 * The guards keep a template's `{{param}}` slot from matching.
 */
const TOKEN = new RegExp(
  String.raw`(?<!\{)\{(?:(word|wordref|letter|start|middle|vowel|long|glue|root|cluster|contrast|definite|definiteref|waref):([A-Za-z_-]+(?::\d+)?)|(article)|${GLOSSARY_TOKEN_SOURCE})\}(?!\})`,
  "g",
);

/** A glossary token's part. Throws on an unknown term or a padded / empty label. */
function termPart(id: string, label: string | undefined): CopyPart {
  if (!isGlossaryId(id)) throw new Error(`copy: unknown glossary term "{${id}}"`);
  if (label !== undefined && (label.trim() !== label || label === "")) throw new Error(`copy: glossary label "${label}" has extra spaces`);
  return { text: glossaryLabel(id, label), lang: "term", termId: id };
}

function letterToken(id: string | undefined) {
  if (!id || !isLetterId(id)) throw new Error(`copy: unknown letter token "${id}"`);
  return LETTERS[id];
}

/** The vetted Arabic a token stands for. Throws on an unknown token so a typo can't ship silently. */
export function resolveToken(kind: string, id: string | undefined): string {
  switch (kind) {
    case "word":
    case "wordref": {
      const word = WORDS[id as WordId];
      if (!word) throw new Error(`copy: unknown word token "${id}"`);
      return word.voweled;
    }
    case "definite":
    case "definiteref": {
      const form = WORDS[id as WordId] ? definiteForm(id as WordId) : null;
      if (!form) throw new Error(`copy: no vetted definite form for "${id}"`);
      return form;
    }
    case "waref": {
      const form = WORDS[id as WordId] ? joinedWaForm(id as WordId) : null;
      if (!form) throw new Error(`copy: no vetted joined وَ form for "${id}"`);
      return form;
    }
    case "letter":
      return letterToken(id).glyph;
    case "start":
      return letterToken(id).initial;
    case "middle":
      return letterToken(id).medial;
    case "contrast": {
      const side = Object.values(EAR_CONTRASTS)
        .flatMap((pair) => [pair.plain, pair.hard])
        .find((s) => s.id === id);
      if (!side) throw new Error(`copy: unknown contrast token "${id}"`);
      return side.text;
    }
    case "vowel": {
      const mark = id === "sukun" ? SUKUN_DISPLAY : id === "shadda" ? SHADDA_DISPLAY : MARK_DISPLAY[id as keyof typeof MARK_DISPLAY];
      if (!mark) throw new Error(`copy: unknown vowel token "${id}"`);
      return mark;
    }
    case "long": {
      const long = LONG_DISPLAY[id as keyof typeof LONG_DISPLAY];
      if (!long) throw new Error(`copy: unknown long-vowel token "${id}"`);
      return long;
    }
    case "glue": {
      // `{glue:min}` is the glue word; `{glue:min:1}` its first vetted in-phrase variant (مِنَ before الـ).
      const [glueId, variant] = (id ?? "").split(":");
      const glue = GLUE_WORDS[glueId as GlueId];
      if (!glue) throw new Error(`copy: unknown glue token "${id}"`);
      if (variant === undefined) return glue.text;
      const text = glue.variants?.[Number(variant) - 1];
      if (!text) throw new Error(`copy: unknown glue variant "${id}"`);
      return text;
    }
    case "root": {
      const root = ROOTS[id as RootId];
      if (!root) throw new Error(`copy: unknown root token "${id}"`);
      return root.letters.join("-");
    }
    case "article":
      return DEFINITE_PREFIX.text;
    case "cluster": {
      const [wordId, index] = (id ?? "").split(":");
      const word = WORDS[wordId as WordId];
      const text = word && index !== undefined ? joinedCluster(word.voweled, Number(index)) : undefined;
      if (!text) throw new Error(`copy: unknown cluster token "${id}"`);
      return text;
    }
  }
  throw new Error(`copy: unknown token kind "${kind}"`);
}

/** Splits a copy line into English runs and vetted Arabic runs, in reading order. */
export function resolveCopy(line: CopyLine): CopyPart[] {
  const parts: CopyPart[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    if (match.index > last) parts.push({ text: line.slice(last, match.index), lang: "en" });
    const [, kind, id, article, termId, label] = match;
    if (kind === "wordref" || kind === "definiteref" || kind === "waref") {
      // A definite / وَ-joined popover keeps the form it shows (its sound, transliteration and meaning).
      const wordForm: WordRefForm = kind === "definiteref" ? "definite" : kind === "waref" ? "wa" : "bare";
      parts.push({ text: resolveToken(kind, id), lang: "ar", wordRef: id as WordId, ...(wordForm !== "bare" ? { wordForm } : {}) });
    }
    else if (kind === "root") parts.push({ text: resolveToken(kind, id), lang: "ar", rootRef: id as RootId });
    else if (kind) parts.push({ text: resolveToken(kind, id), lang: "ar" });
    else if (article) parts.push({ text: resolveToken(article, undefined), lang: "ar" });
    else parts.push(termPart(termId, label));
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last), lang: "en" });
  return parts;
}

/** Every glossary-shaped token in a line (`{x}` / `{x|label}`, not `{article}` or `{kind:id}`), well-formed or not. */
const GLOSSARY_SHAPED = /(?<!\{)\{([a-z]+)(?:\|([^{}]*))?\}(?!\})/g;

/** Every bad glossary token in a line — an unknown term or an empty / padded label — as messages (validator, tests). */
export function glossaryTokenErrors(line: CopyLine): string[] {
  const out: string[] = [];
  for (const [token, id, label] of line.matchAll(GLOSSARY_SHAPED)) {
    if (id === "article" && label === undefined) continue;
    if (!isGlossaryId(id)) out.push(`unknown glossary term ${token}`);
    else if (label !== undefined && (label === "" || label.trim() !== label || label.includes("|"))) out.push(`bad glossary label in ${token}`);
  }
  return out;
}

/** The glossary terms a line names, in order (validator, tests). Throws like `resolveCopy` on a bad token. */
export function glossaryTerms(line: CopyLine): Array<{ termId: GlossaryId; label: string }> {
  return resolveCopy(line).flatMap((p) => (p.lang === "term" ? [{ termId: p.termId, label: p.text }] : []));
}

/** The line as plain text (aria-labels, tests). */
export function copyText(line: CopyLine): string {
  return resolveCopy(line)
    .map((p) => p.text)
    .join("");
}

/** Fills `{{param}}` slots. Throws on a missing param so a template can't ship with a hole. */
export function fillTemplate(template: CopyLine, params: Readonly<Record<string, string>> = {}): CopyLine {
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`copy: template param "${name}" is missing`);
    return value;
  });
}

/** Copy tokens for template params. */
export const tok = {
  word: (id: WordId) => `{word:${id}}`,
  wordref: (id: WordId) => `{wordref:${id}}`,
  letter: (id: string) => `{letter:${id}}`,
  glue: (id: GlueId) => `{glue:${id}}`,
  root: (id: RootId) => `{root:${id}}`,
} as const;

/** An English gloss as it reads mid-sentence: `Desk / Office` → `desk or office` (glosses hold no proper nouns). */
export function glossInline(english: string): string {
  return english.replace(/\s*\/\s*/g, " or ").toLowerCase();
}

/** Every word token in a line (`{word:id}`, `{wordref:id}`, `{definite:id}`, `{definiteref:id}`, `{waref:id}`), in order, with its kind. */
export type WordTokenKind = "word" | "wordref" | "definite" | "definiteref" | "waref";
const WORD_TOKEN = /(?<!\{)\{(word|wordref|definite|definiteref|waref):([A-Za-z_-]+)\}(?!\})/g;
export function wordTokens(line: CopyLine): Array<{ kind: WordTokenKind; wordId: string }> {
  return [...line.matchAll(WORD_TOKEN)].map(([, kind, wordId]) => ({ kind: kind as WordTokenKind, wordId }));
}

/**
 * Problems with a line's word tokens (validator, tests): a `{word:id}` / `{wordref:id}` naming no vetted word,
 * or a word with no clip (a word popover's speaker, and every word a line names, must be playable).
 */
export function wordTokenErrors(line: CopyLine, hasClip: (key: string) => boolean, clipOf: (id: WordId) => string): string[] {
  const out: string[] = [];
  for (const { kind, wordId } of wordTokens(line)) {
    if (!WORDS[wordId as WordId]) out.push(`unknown word in {${kind}:${wordId}}`);
    else if (!hasClip(clipOf(wordId as WordId))) out.push(`{${kind}:${wordId}} has no audio clip`);
  }
  return out;
}

/** The word ids a line shows as word popovers (`{wordref:id}`, `{definiteref:id}`, `{waref:id}`). */
export function wordRefIds(line: CopyLine): string[] {
  return wordTokens(line).flatMap((t) => (t.kind === "wordref" || t.kind === "definiteref" || t.kind === "waref" ? [t.wordId] : []));
}

/** Every `{root:id}` token in a line, in order. */
const ROOT_TOKEN = /(?<!\{)\{root:([A-Za-z_-]+)\}(?!\})/g;
export function rootTokens(line: CopyLine): string[] {
  return [...line.matchAll(ROOT_TOKEN)].map(([, rootId]) => rootId);
}

/** Problems with a line's root tokens (validator, tests): a `{root:id}` naming no vetted root. */
export function rootTokenErrors(line: CopyLine, isRoot: (id: string) => boolean): string[] {
  return rootTokens(line).flatMap((id) => (isRoot(id) ? [] : [`unknown root in {root:${id}}`]));
}
