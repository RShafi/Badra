/**
 * Word popover data (`{wordref:id}` in a copy line): everything is read from the vetted word, its root,
 * its pattern template and the letter table — nothing typed. Pure functions, no React.
 *
 * - `wordTransliteration`: built letter by letter from the vetted harakat and each letter's `latin`
 *   (fatha a, kasra i, damma u, sukun nothing, shadda doubles; ا after a fatha, و after a damma and ي after
 *   a kasra lengthen the vowel to ā / ū / ī).
 * - `wordLetterStrip`: the word's base letters on their own (a pure split), each with a short sound label
 *   and its semantic role from the shared highlighting rule (`wordLetterRoles`).
 */
import { isSunLetterArticle, letterClusters, splitDefiniteArticle, type LetterRole } from "@/engine/arabicUtils";
import { definiteForm } from "./lexicon";
import { wordAudioKey } from "../audioKeys";
import { WORDS } from "../mvpLexicon";
import type { WordId } from "../types";
import { letterByGlyph } from "./letters";
import { PATTERN_ENTITIES, wordLetterRoles } from "./patterns";

const FATHA = "َ";
const DAMMA = "ُ";
const KASRA = "ِ";
const SHADDA = "ّ";

const SHORT: Readonly<Record<string, string>> = { [FATHA]: "a", [KASRA]: "i", [DAMMA]: "u" };
/** The letter that lengthens each short vowel, and the long vowel it makes. */
const LENGTHENS: Readonly<Record<string, { after: string; long: string }>> = {
  "ا": { after: FATHA, long: "ā" },
  "و": { after: DAMMA, long: "ū" },
  "ي": { after: KASRA, long: "ī" },
};

/** True when cluster `i` is a bare long-vowel letter right after its matching short vowel. */
function isLongVowel(clusters: ReturnType<typeof letterClusters>, i: number): string | null {
  const c = clusters[i];
  const rule = LENGTHENS[c.base];
  if (!rule || c.marks.length > 0) return null;
  const prev = clusters[i - 1];
  if (c.base === "ا") return prev ? rule.long : null;
  return prev?.marks.includes(rule.after) ? rule.long : null;
}

function latinOf(base: string): string {
  const letter = letterByGlyph(base);
  if (!letter) throw new Error(`wordRef: no letter entity for "${base}"`);
  return letter.latin;
}

/**
 * The transliteration of the word's definite form (`definiteForm`): `al-kātib`, or for a sun-letter blend the
 * doubled first letter, `an-nāẓir`. Derived from the vetted text, never typed; `null` without a definite form.
 */
export function definiteTransliteration(wordId: WordId): string | null {
  const form = definiteForm(wordId);
  if (!form) return null;
  const word = wordTransliteration(wordId);
  if (!isSunLetterArticle(form)) return `al-${word}`;
  const first = letterClusters(splitDefiniteArticle(form).stem)[0];
  return `a${latinOf(first.base)}-${word}`;
}

/** The word's transliteration from its vetted harakat: `كَاتِب` → `kātib`, `مَفْتُوح` → `maftūḥ`. */
export function wordTransliteration(wordId: WordId): string {
  const clusters = letterClusters(WORDS[wordId].voweled);
  let out = "";
  clusters.forEach((c, i) => {
    const long = isLongVowel(clusters, i);
    if (long) {
      // The short vowel just written becomes the long one (`ka` + ا → `kā`).
      out = out.replace(/[aiu]$/, "") + long;
      return;
    }
    const sound = latinOf(c.base);
    // A word-final ة after a fatha is the quiet ending the fatha already spells (`madrasa`, never `madrasaa`).
    if (c.base === "ة" && out.endsWith(sound)) return;
    out += c.marks.includes(SHADDA) ? sound + sound : sound;
    const vowel = c.marks.find((m) => SHORT[m]);
    if (vowel) out += SHORT[vowel];
  });
  return out;
}

export interface StripLetter {
  /** The base letter on its own (isolated shape), a pure split of the vetted word. */
  glyph: string;
  /** Short sound label: the letter's `latin`, or ā / ū / ī for a long-vowel letter. */
  label: string;
  role: LetterRole;
}

/** The word's letters, in reading order (render right to left), with sound labels and roles. */
export function wordLetterStrip(wordId: WordId): StripLetter[] {
  const clusters = letterClusters(WORDS[wordId].voweled);
  const roles = wordLetterRoles(wordId);
  return clusters.map((c, i) => ({ glyph: c.base, label: isLongVowel(clusters, i) ?? latinOf(c.base), role: roles[i].role }));
}

export interface WordRefInfo {
  wordId: WordId;
  voweled: string;
  transliteration: string;
  /** The first English meaning, lower case as it reads after a dash (`Writer` → `writer`). */
  meaning: string;
  audioKey: string;
  letters: StripLetter[];
  /** `Pattern: Place` for a patterned word; none for a sight word like `bab` or a plain root word. */
  patternTag?: string;
}

/** Everything a word popover shows. */
export function wordRefInfo(wordId: WordId, gloss?: string): WordRefInfo {
  const word = WORDS[wordId];
  return {
    wordId,
    voweled: word.voweled,
    transliteration: wordTransliteration(wordId),
    // `gloss`: the sense the step gives the word (a decode step's caption), so popover and card agree.
    meaning: (gloss ?? word.english.split(" / ")[0]).toLowerCase(),
    audioKey: wordAudioKey(wordId),
    letters: wordLetterStrip(wordId),
    ...(word.pattern ? { patternTag: `Pattern: ${PATTERN_ENTITIES[word.pattern].tagLabel}` } : {}),
  };
}
