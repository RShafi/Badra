/**
 * Copy guardrails shared by `scripts/validate-content.ts` and the tests. Pure string checks; each
 * returns one message per problem (empty when the line is clean). They guard integrity only: human
 * lesson copy is never rewritten or length-checked.
 */
import { resolveCopy, type CopyLine } from "./copy";

/** Game words left over from the parked Vault game (whole words, any case). */
const GAME_TERM = /\b(gardens?|planted|forge[ds]?|forging|vaults?|ink|glaze[ds]?)\b/gi;

/** Leaked game words in a line of active lesson or template copy. */
export function gameTermErrors(line: CopyLine): string[] {
  return [...line.matchAll(GAME_TERM)].map(([word]) => `game term "${word}"`);
}

/**
 * A root named by what it means (“the writing root”, “the opening root”) instead of by its letters:
 * any `<…ing> root(s)`. Name it with a `{root:id}` token.
 */
const GERUND_ROOT = /\b([a-z]+ing)\s+roots?\b/gi;

export function gerundRootErrors(line: CopyLine): string[] {
  return [...plainText(line).matchAll(GERUND_ROOT)].map(([phrase]) => `root named by meaning ("${phrase}"): use a {root:id} token`);
}

/** Arabic (and the joiners a cluster token keeps) right before an English parenthetical. */
const ARABIC_THEN_PAREN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿‌‍]\s*\(([^)]*)\)/g;
/** A letter-sound gloss is fine: `(k)`, `(m)`, `(ḥ)`, `('ma-')`, `(“b”)`. */
const SOUND_GLOSS = /^\s*['‘’“”"]?[a-zāīūḥẓʿ]{1,2}-?['‘’“”"]?\s*$/i;

/**
 * An English gloss in brackets right after an Arabic word (`كَاتِب (writer)`): the meaning belongs in a
 * word popover or the word's own tile instead. Letter-sound glosses are exempt, and so is Arabic inside
 * the brackets (`fatha (ـَ)`).
 */
export function parentheticalGlossErrors(line: CopyLine): string[] {
  let text: string;
  try {
    text = resolveCopy(line)
      .map((p) => p.text)
      .join("");
  } catch {
    return []; // An unresolvable token is reported by the token checks.
  }
  return [...text.matchAll(ARABIC_THEN_PAREN)]
    .filter(([, inner]) => /^\s*[A-Za-z]/.test(inner) && !SOUND_GLOSS.test(inner))
    .map(([, inner]) => `English gloss "(${inner})" after an Arabic word: use a {wordref:id} popover or drop it`);
}

/** The line with glossary terms as their labels and Arabic tokens dropped (English-only checks). */
function plainText(line: CopyLine): string {
  try {
    return resolveCopy(line)
      .map((p) => (p.lang === "ar" ? " " : p.text))
      .join("");
  } catch {
    return line;
  }
}
