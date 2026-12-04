/**
 * Copy lines: plain English with `{kind:id}` tokens wherever Arabic appears. Arabic is never typed
 * into an English string — `resolveCopy()` swaps each token for the vetted text from the data files:
 *   {word:bab}     → WORDS.bab.voweled                  (بَاب)
 *   {letter:ba}    → LETTERS.ba.glyph                    (ب)
 *   {start:kaf}    → LETTERS.kaf.initial, the joined start shape (ZWJ only, no added letters)
 *   {vowel:fatha}  → MARK_DISPLAY.fatha, the mark on its own
 *   {long:a}       → LONG_DISPLAY.a, short vowel + long-vowel letter
 *   {glue:fi}      → GLUE_WORDS.fi.text                  (فِي)
 *   {root:ktb}     → the root letters joined with “-”    (ك-ت-ب)
 *   {article}      → DEFINITE_PREFIX.text                (الـ)
 *   {cluster:maktab:0} → letter cluster 0 of WORDS.maktab, in its joined shape (مَ + ZWJ; a pure split)
 * Templates (`promptTemplates.ts`) also carry `{{param}}` slots, filled by `fillTemplate()` before
 * resolving. `scripts/validate-content.ts` resolves every line and checks its tokens and case.
 */
import { joinedCluster } from "@/engine/arabicUtils";
import { LETTERS, isLetterId } from "./entities/letters";
import { LONG_DISPLAY, MARK_DISPLAY } from "./entities/vowels";
import { DEFINITE_PREFIX, GLUE_WORDS, ROOTS, WORDS } from "./mvpLexicon";
import type { GlueId, RootId, WordId } from "./types";

/** A copy line: English with `{kind:id}` tokens for any Arabic. */
export type CopyLine = string;

export type CopyPart = { text: string; lang: "en" | "ar" };

const TOKEN = /\{(word|letter|start|vowel|long|glue|root|article|cluster)(?::([A-Za-z_-]+(?::\d+)?))?\}/g;

function letterToken(id: string | undefined) {
  if (!id || !isLetterId(id)) throw new Error(`copy: unknown letter token "${id}"`);
  return LETTERS[id];
}

/** The vetted Arabic a token stands for. Throws on an unknown token so a typo can't ship silently. */
export function resolveToken(kind: string, id: string | undefined): string {
  switch (kind) {
    case "word": {
      const word = WORDS[id as WordId];
      if (!word) throw new Error(`copy: unknown word token "${id}"`);
      return word.voweled;
    }
    case "letter":
      return letterToken(id).glyph;
    case "start":
      return letterToken(id).initial;
    case "vowel": {
      const mark = MARK_DISPLAY[id as keyof typeof MARK_DISPLAY];
      if (!mark) throw new Error(`copy: unknown vowel token "${id}"`);
      return mark;
    }
    case "long": {
      const long = LONG_DISPLAY[id as keyof typeof LONG_DISPLAY];
      if (!long) throw new Error(`copy: unknown long-vowel token "${id}"`);
      return long;
    }
    case "glue": {
      const glue = GLUE_WORDS[id as GlueId];
      if (!glue) throw new Error(`copy: unknown glue token "${id}"`);
      return glue.text;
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
    parts.push({ text: resolveToken(match[1], match[2]), lang: "ar" });
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last), lang: "en" });
  return parts;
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
  letter: (id: string) => `{letter:${id}}`,
  glue: (id: GlueId) => `{glue:${id}}`,
  root: (id: RootId) => `{root:${id}}`,
} as const;

/** An English gloss as it reads mid-sentence: `Desk / Office` → `desk or office` (glosses hold no proper nouns). */
export function glossInline(english: string): string {
  return english.replace(/\s*\/\s*/g, " or ").toLowerCase();
}
