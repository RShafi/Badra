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
import { definiteForm, joinedWaForm } from "./lexicon";
import { wordAudioKey } from "../audioKeys";
import { definiteAudioKey, joinedAudioKey } from "../audioManifest";
import { WORDS } from "../mvpLexicon";
import type { WordId } from "../types";
import { letterByGlyph } from "./letters";
import { PATTERN_ENTITIES, wordLetterRoles } from "./patterns";
import { UI_COPY } from "../uiCopy";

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

/**
 * The letters a definite or وَ-joined form writes in front of the word (a pure split of that vetted form), in
 * neutral ink (`prefix`), so the strip spells what the popover says: ا ل before المَكْتَبَة (al-maktaba), the same
 * ا ل with a silent ل before الدَّارِس (ad-dāris), and و ا ل before الكَاتِب in وَالكَاتِب (wa-l-kātib, a silent ا).
 */
export function prefixLetterStrip(form: string, wordId: WordId): StripLetter[] {
  const clusters = letterClusters(form);
  const head = clusters.slice(0, clusters.length - letterClusters(WORDS[wordId].voweled).length);
  const joinedToWa = head[0]?.base === "و";
  const sun = isSunLetterArticle(clusters.slice(joinedToWa ? 1 : 0).map((c) => c.text).join(""));
  return head.map((c) => {
    const silent = (c.base === "ل" && sun) || (c.base === "ا" && joinedToWa);
    return { glyph: c.base, label: silent ? UI_COPY.common.silentLetter : c.base === "ا" ? "a" : latinOf(c.base), role: "prefix" };
  });
}

/**
 * Which written form a word popover stands for: the bare word (`{wordref:id}`), its definite form (`{definiteref:id}`,
 * الدَّارِس) or its form joined to a proclitic وَ (`{waref:id}`, وَالكَاتِب). The popover keeps that form's sound,
 * transliteration and meaning (`ad-dāris`, "the learner"); its letter strip is the word's own letters, after the
 * letters the form adds in front (`prefixLetterStrip`).
 */
export type WordRefForm = "bare" | "definite" | "wa";

/** An English meaning with its own article dropped (`a learner` → `learner`), lower case. */
const bareMeaning = (meaning: string) => meaning.toLowerCase().replace(/^(?:a|an|the)\s+/, "");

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
  /** A short pattern note that replaces the tag where the tag's label would mislead (دَاخِل is not a person). */
  patternNote?: PatternNote;
}

/**
 * "Uses the same pattern as {word} …": plain English around one or more vetted words (each rendered through
 * `ArabicText`, joined with "and"). A word's `gloss` follows it in brackets, inside the popover only, where a
 * nested word popover can't open.
 */
export interface PatternNote {
  before: string;
  words: ReadonlyArray<{ wordId: WordId; gloss?: string }>;
  after: string;
}

/** Words whose pattern does a different job than its label says: the popover explains it instead of `Pattern: Person`. */
export const WORD_PATTERN_NOTES: Partial<Record<WordId, PatternNote>> = {
  jalis: { before: "Uses the same pattern as", words: [{ wordId: "katib" }], after: "to describe a state: seated." },
  dakhil: { before: "Uses the same pattern as", words: [{ wordId: "jalis" }], after: "to describe where someone is: inside." },
  kharij: { before: "Uses the same pattern as", words: [{ wordId: "jalis", gloss: "seated" }, { wordId: "dakhil", gloss: "inside" }], after: "to describe a state: outside." },
};

/**
 * A popover's default sense where the lexicon's first meaning is not the one the course teaches (the locked
 * teaching glosses): مَكْتَب is taught as a place ("Office"), so its popover never reads "desk"; مَخْرَج reads "an
 * exit" (its definite form still reads "the exit"); a bare نَاظِر is "an observer" (the lexicon's "Watcher" is a game
 * meaning). Read by every teaching surface through `teachingGloss()`.
 */
const POPOVER_SENSE: Partial<Record<WordId, string>> = { maktab: "office", makhraj: "an exit", nazir: "an observer" };

/**
 * A word's standalone teaching gloss, sentence case (`An exit`, `Office`, `Seated`): the sense the course teaches,
 * never a lexicon alternative (`Desk / Office`). Shared by popovers and the lesson completion recap, so what a tile
 * shows and what it announces always agree.
 */
export function teachingGloss(wordId: WordId): string {
  const sense = POPOVER_SENSE[wordId] ?? WORDS[wordId].english.split(" / ")[0];
  return sense.charAt(0).toUpperCase() + sense.slice(1);
}

/**
 * Everything a word popover shows. `form`: a definite or وَ-joined token keeps its own text, sound,
 * transliteration and meaning (`ad-dāris`, "the learner", the `al_daris` clip); a form the vetted text lacks, or
 * one with no clip of its own, falls back to the bare word.
 */
export function wordRefInfo(wordId: WordId, gloss?: string, form: WordRefForm = "bare"): WordRefInfo {
  const word = WORDS[wordId];
  // `gloss`: the sense the step gives the word (a decode step's caption), so popover and card agree.
  const meaning = (gloss ?? POPOVER_SENSE[wordId] ?? word.english.split(" / ")[0]).toLowerCase();
  const base: WordRefInfo = {
    wordId,
    voweled: word.voweled,
    transliteration: wordTransliteration(wordId),
    meaning,
    audioKey: wordAudioKey(wordId),
    letters: wordLetterStrip(wordId),
    ...(WORD_PATTERN_NOTES[wordId]
      ? { patternNote: WORD_PATTERN_NOTES[wordId] }
      : word.pattern
        ? { patternTag: `Pattern: ${PATTERN_ENTITIES[word.pattern].tagLabel}` }
        : {}),
  };
  // Only a definite form with its own clip: sound and text always match (الحَافِظ has none yet, so it stays bare).
  const definite = definiteForm(wordId);
  const definiteKey = definiteAudioKey(wordId);
  const definiteInfo =
    definite && definiteKey
      ? {
          voweled: definite,
          transliteration: definiteTransliteration(wordId) ?? base.transliteration,
          meaning: `the ${bareMeaning(meaning)}`,
          audioKey: definiteKey,
          letters: [...prefixLetterStrip(definite, wordId), ...base.letters],
        }
      : null;
  if (form === "definite") return definiteInfo ? { ...base, ...definiteInfo } : base;
  if (form === "wa") {
    const joined = joinedWaForm(wordId);
    if (!joined) return base;
    // وَ before الـ drops the article's vowel: `al-kātib` → `wa-l-kātib`, `an-nāẓir` → `wa-n-nāẓir`.
    const withArticle = definiteInfo !== null && joined.endsWith(definiteInfo.voweled);
    const inner = withArticle ? definiteInfo : base;
    return {
      ...base,
      voweled: joined,
      transliteration: withArticle ? `wa-${inner.transliteration.slice(1)}` : `wa-${inner.transliteration}`,
      meaning: `and ${inner.meaning}`,
      audioKey: joinedAudioKey(joined) ?? inner.audioKey,
      letters: [...prefixLetterStrip(joined, wordId), ...base.letters],
    };
  }
  return base;
}
