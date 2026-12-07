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
 * Self-contained, natural sentences (docs/LESSON_QA_RUBRIC.md §1). Three robotic patterns fail:
 * - a one-word status fragment as a sentence ("Built.", "Matched.", "Spotted.", "Done.", "Placed.");
 * - a line that opens on a bare "It" / "It's", with nothing in the line for it to point back to;
 * - meta-filler about later steps ("comes back once more", "see it again", "at the end of the lesson").
 * A named bridge to a later lesson ("In Lesson 2, you'll unlock…") is concrete and passes.
 */
const STATUS_FRAGMENT = /(?:^|[.!?—]\s*)(Built|Matched|Spotted|Done|Placed|Solved|Finished|Forged)[.!](?=\s|$)/g;
const BARE_IT_OPENER = /^\s*(It|It's|It’s)\b/;
const META_FILLER = /\b(comes? back (?:once more|again|later)|once more at the end|(?:see|meet|hear) (?:it|this|that) again|at the end of (?:the|this) lesson|later in (?:the|this) lesson)\b/gi;

export function vagueCopyErrors(line: CopyLine): string[] {
  const text = plainText(line);
  return [
    ...[...text.matchAll(STATUS_FRAGMENT)].map(([, word]) => `status fragment "${word}." (write a whole sentence)`),
    ...(BARE_IT_OPENER.test(text) ? [`opens on a bare "${text.match(BARE_IT_OPENER)![1]}" (name the word, letter or root)`] : []),
    ...[...text.matchAll(META_FILLER)].map(([phrase]) => `meta-filler "${phrase}" (reinforce the word or meaning instead)`),
  ];
}

/**
 * A root named by what it means (“the writing root”, “the opening root”) instead of by its letters:
 * any `<…ing> root(s)`. Name it with a `{root:id}` token.
 */
const GERUND_ROOT = /\b([a-z]+ing)\s+roots?\b/gi;

export function gerundRootErrors(line: CopyLine): string[] {
  return [...plainText(line).matchAll(GERUND_ROOT)].map(([phrase]) => `root named by meaning ("${phrase}"): use a {root:id} token`);
}

/** Marks a glossary term's label in the resolved text (never shown). */
const TERM_MARK = "\u0001";

/** Arabic (and the joiners a cluster token keeps) right before an English parenthetical. */
const ARABIC_THEN_PAREN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿‌‍]\s*\(([^)]*)\)/g;
/** A letter-sound gloss is fine: `(k)`, `(m)`, `(ḥ)`, `('ma-')`, `(“b”)`. */
const SOUND_GLOSS = /^\s*['‘’“”"]?[a-zāīūḥẓʿ]{1,2}-?['‘’“”"]?\s*$/i;

/**
 * An English gloss in brackets right after an Arabic word (`كَاتِب (writer)`): the meaning belongs in a
 * word popover or the word's own tile instead. Letter-sound glosses are exempt, and so is Arabic inside
 * the brackets (`fatha (ـَ)`), and so is an aside that names a glossary term (`نـ / ـنـ (opposite of {ba}, …)`):
 * a word's meaning never names a term.
 */
export function parentheticalGlossErrors(line: CopyLine): string[] {
  let text: string;
  try {
    text = resolveCopy(line)
      .map((p) => (p.lang === "term" ? `${p.text}${TERM_MARK}` : p.text))
      .join("");
  } catch {
    return []; // An unresolvable token is reported by the token checks.
  }
  return [...text.matchAll(ARABIC_THEN_PAREN)]
    .filter(([, inner]) => /^\s*[A-Za-z]/.test(inner) && !SOUND_GLOSS.test(inner) && !inner.includes(TERM_MARK))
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

/* ---------- Transliteration symbols (SPEC §12N) ---------- */

/** Straight and curly quotation marks. */
const QUOTES = `'"‘’“”`;
/** A quotation mark right before or right after `ʿ` / `ḥ` / `ẓ` (`'ʿalima'`, `“ʿ”`, `'ẓ'`). */
const QUOTE_TOUCHING = new RegExp(`[${QUOTES}][ʿḥẓ]|[ʿḥẓ][${QUOTES}]`, "u");
/** A whole quoted word that carries `ʿ` / `ḥ` / `ẓ` (`'fataḥa'`, `'ḥāfiẓ'`): the symbol marks a sound, never a quoted label. */
const QUOTED_SYMBOL_WORD = new RegExp(`[${QUOTES}][^\s${QUOTES}]*[ʿḥẓ][^\s${QUOTES}]*[${QUOTES}]`, "u");
/** A lone `ʿ` in brackets (`(ʿ)`), used as a sound label. */
const BRACKETED_AYN = /[([]\s*ʿ\s*[)\]]/u;
/** A lone `ʿ` with no letters joined to it. */
const LONE_AYN = /(^|[^\p{L}])ʿ(?![\p{L}])/u;

/**
 * Quote-free `ʿ` / `ḥ` / `ẓ` (SPEC §12N, §12P): no quotation mark touches any of them, no quoted word carries one, and a lone
 * `ʿ` is never used as a bracketed sound label. (A bare `ʿ` in running prose that explains the symbol, like the
 * L2-1 kasra footnote's “where ʿ marks…”, is fine.) For any English text: copy lines, entity notes, labels.
 */
export function transliterationQuoteErrors(text: string): string[] {
  const out: string[] = [];
  if (QUOTE_TOUCHING.test(text) || QUOTED_SYMBOL_WORD.test(text)) out.push("quotation marks touch ʿ, ḥ or ẓ (write ʿalima, never 'ʿalima')");
  if (BRACKETED_AYN.test(text)) out.push("a lone ʿ used as a sound label (name the sound in plain English, e.g. deep throat)");
  return out;
}

/**
 * A short label (a card header's sound label, a button caption, a glossary name or caption): on top of the quote
 * rule, a lone `ʿ` is never the label, or part of it, on its own. `ʿ` belongs only inside a whole word (ʿayn, ʿālim)
 * or a one-character RTL letter strip.
 */
export function soundLabelErrors(label: string): string[] {
  const out = transliterationQuoteErrors(label);
  if (LONE_AYN.test(label)) out.push(`a lone ʿ as a label ("${label}"): use a plain-English sound label`);
  return out;
}
