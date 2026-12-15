/**
 * Letters — the single source of truth for every Arabic letter the app teaches or shows (SPEC §10A).
 *
 * Each glyph is a vetted letter that appears in the vetted words, glue words, duels or dot families
 * (`scripts/validate-content.ts` checks this). Nothing here is a word. The four positional forms are
 * built only with the invisible zero-width joiner (`letterForms`), never with tatweel or extra letters.
 * The English notes use direct teaching terms only (letter, dot, connecting / non-connecting letter).
 */
import { NON_CONNECTORS, letterForms } from "@/engine/arabicUtils";
import { letterIdAudioKey } from "../audioKeys";

export type LetterId =
  | "ba" | "alif" | "kaf" | "ta" | "mim" | "waw" | "fa" | "hha" | "ha" | "ayn" | "lam" | "dha" | "nun" | "ra" | "ya"
  // Chapter 3: dāl and sīn (L3-1), tāʼ marbūṭa (L3-2), jīm (L3-3) and khāʼ (L3-4).
  | "dal" | "sin" | "ta_marbuta" | "jim" | "kha"
  // Dot-family siblings, shown on dot cards only (never quizzed as targets, no clip).
  | "tha" | "ghayn";

export type DotPosition = "none" | "above" | "below";

export interface LetterEntity {
  id: LetterId;
  glyph: string;
  /** Letter name in plain transliteration. */
  name: string;
  /**
   * One-symbol sound label for RTL letter strips and transliterations, e.g. `b`, `ḥ`, `ʿ` (SPEC §12N). Shown
   * on its own only where a strip needs one character; a card header uses `letterCardLabel` instead.
   */
  latin: string;
  /**
   * Plain-English sound label for a letter card header when `latin` is a bare transliteration symbol that
   * means nothing on its own (`ʿ` → "deep throat"). Never in quotes, never a lone `ʿ`.
   */
  soundLabel?: string;
  /** Positional forms (ZWJ-built). Non-connecting letters have no separate initial / medial shape. */
  isolated: string;
  initial: string;
  medial: string;
  final: string;
  sound: string;
  dotCount: 0 | 1 | 2 | 3;
  dotPosition: DotPosition;
  /** Joins the letter after it (false for the six non-connecting letters `ا د ذ ر ز و`). */
  connectsLeft: boolean;
  /** Only ever ends a word (ة): its card's joined-shape strip reads "At the end of a word". */
  finalOnly?: boolean;
  /** Its shape changes a lot inside a word, so its card shows a Start / Middle / End strip. */
  isShapeShifter: boolean;
  shapeNote: string;
  /**
   * Vetted text sent to TTS for the isolated-letter clip (verbatim, never computed): the letter with a
   * fatha, so the voice says a clean “ba”, “ta”… instead of guessing a vowel for a bare letter; alif
   * uses the Duel 2 syllable `آ`. Signed off 2026-11-29 (TASKS `QA-16`). `null` = no clip.
   */
  tts: string | null;
  /** `letter_{id}` when the letter has a clip. */
  audioKey: string | null;
}

type LetterInput = Omit<LetterEntity, "isolated" | "initial" | "medial" | "final" | "connectsLeft" | "audioKey">;

function defineLetter(input: LetterInput): LetterEntity {
  const forms = letterForms(input.glyph);
  return {
    ...input,
    isolated: input.glyph,
    initial: forms.start,
    medial: forms.middle,
    final: forms.end,
    connectsLeft: !NON_CONNECTORS.has(input.glyph),
    audioKey: input.tts ? letterIdAudioKey(input.id) : null,
  };
}

const LETTER_LIST: readonly LetterEntity[] = [
  defineLetter({
    id: "ba", glyph: "ب", tts: "بَ", name: "bāʼ", latin: "b", isShapeShifter: true, dotCount: 1, dotPosition: "below",
    sound: "b, as in “bed”.",
    shapeNote: "A wide, shallow base with one dot below. At the start or middle of a word the base shrinks to a short upward stroke.",
  }),
  defineLetter({
    id: "alif", glyph: "ا", tts: "آ", name: "alif", latin: "ā", isShapeShifter: false, dotCount: 0, dotPosition: "none",
    sound: "A long “ā”, as in “father”.",
    shapeNote: "One tall upright stroke. It is a non-connecting letter: it never joins the letter after it.",
  }),
  defineLetter({
    id: "kaf", glyph: "ك", tts: "كَ", name: "kāf", latin: "k", isShapeShifter: true, dotCount: 0, dotPosition: "none",
    sound: "k, as in “kite”.",
    shapeNote: "A tall slanted stroke over a flat base. Its shape changes a lot inside a word, so check all three forms.",
  }),
  defineLetter({
    id: "ta", glyph: "ت", tts: "تَ", name: "tāʼ", latin: "t", isShapeShifter: true, dotCount: 2, dotPosition: "above",
    sound: "t, as in “ten”.",
    shapeNote: "The same base shape as ب, with two dots above.",
  }),
  defineLetter({
    id: "mim", glyph: "م", tts: "مَ", name: "mīm", latin: "m", isShapeShifter: true, dotCount: 0, dotPosition: "none",
    sound: "m, as in “map”.",
    shapeNote: "A small round loop. At the end of a word it adds a tail that drops below the line.",
  }),
  defineLetter({
    id: "waw", glyph: "و", tts: "وَ", name: "wāw", latin: "w", isShapeShifter: false, dotCount: 0, dotPosition: "none",
    sound: "w, as in “wood”, or a long “ū” after a damma.",
    shapeNote: "A small loop with a tail. It is a non-connecting letter: it never joins the letter after it.",
  }),
  defineLetter({
    id: "fa", glyph: "ف", tts: "فَ", name: "fāʼ", latin: "f", isShapeShifter: false, dotCount: 1, dotPosition: "above",
    sound: "f, as in “fan”.",
    shapeNote: "A small loop with one dot above.",
  }),
  defineLetter({
    id: "hha", glyph: "ح", tts: "حَ", name: "ḥāʼ", latin: "ḥ", soundLabel: "breathy h", isShapeShifter: false, dotCount: 0, dotPosition: "none",
    sound: "A breathy “h” from deep in the throat, like fogging a mirror.",
    shapeNote: "An open curved shape with no dots.",
  }),
  defineLetter({
    id: "ha", glyph: "ه", tts: "هَ", name: "hāʼ", latin: "h", isShapeShifter: true, dotCount: 0, dotPosition: "none",
    sound: "A light English “h”, as in “hat”.",
    shapeNote: "A small round shape on its own. Its start, middle and end forms look very different.",
  }),
  defineLetter({
    id: "ayn", glyph: "ع", tts: "عَ", name: "ʿayn", latin: "ʿ", soundLabel: "deep throat", isShapeShifter: true, dotCount: 0, dotPosition: "none",
    sound: "A deep throat sound: say “aah” while gently squeezing the back of your throat, the same spot as ḥāʼ. Never a plain “a”.",
    shapeNote: "An open curve with no dots. In the middle of a word it closes into a small loop.",
  }),
  defineLetter({
    id: "lam", glyph: "ل", tts: "لَ", name: "lām", latin: "l", isShapeShifter: false, dotCount: 0, dotPosition: "none",
    sound: "l, as in “lamp”.",
    shapeNote: "A tall stroke with a curve at the bottom. Unlike alif, it connects to the letter after it.",
  }),
  defineLetter({
    id: "dha", glyph: "ظ", tts: "ظَ", name: "ẓāʼ", latin: "ẓ", soundLabel: "heavy th", isShapeShifter: false, dotCount: 1, dotPosition: "above",
    sound: "A heavy “th”, as in “this”, said with a full mouth.",
    shapeNote: "A loop with a tall stroke and one dot above.",
  }),
  defineLetter({
    id: "nun", glyph: "ن", tts: "نَ", name: "nūn", latin: "n", isShapeShifter: true, dotCount: 1, dotPosition: "above",
    sound: "n, as in “net”.",
    shapeNote: "A round bowl with one dot above. At the start or middle of a word it shrinks to the same short base as ب, dot above.",
  }),
  defineLetter({
    id: "ra", glyph: "ر", tts: "رَ", name: "rāʼ", latin: "r", soundLabel: "tapped r", isShapeShifter: false, dotCount: 0, dotPosition: "none",
    sound: "A quick tapped “r”.",
    shapeNote: "A small downward curve. It is a non-connecting letter: it never joins the letter after it.",
  }),
  defineLetter({
    id: "ya", glyph: "ي", tts: "يَ", name: "yāʼ", latin: "y", isShapeShifter: true, dotCount: 2, dotPosition: "below",
    sound: "y, as in “yes”, or a long “ī” after a kasra.",
    shapeNote: "A curved base with two dots below. At the start or middle of a word it shrinks to a short stroke.",
  }),
  defineLetter({
    id: "dal", glyph: "د", tts: "دَ", name: "dāl", latin: "d", isShapeShifter: false, dotCount: 0, dotPosition: "none",
    sound: "d, as in “desk”.",
    shapeNote: "A small bent shape, like an elbow. It is a non-connecting letter: it never joins the letter after it.",
  }),
  defineLetter({
    id: "sin", glyph: "س", tts: "سَ", name: "sīn", latin: "s", isShapeShifter: true, dotCount: 0, dotPosition: "none",
    sound: "s, as in “sun”.",
    shapeNote: "Three small teeth on a wide curved base, with no dots. At the start or middle of a word it keeps its teeth and drops the curved tail.",
  }),
  // Always the last letter of a word (it never starts or sits inside one), so it is never asked to join forward.
  defineLetter({
    id: "ta_marbuta", glyph: "ة", tts: "ةَ", name: "tāʼ marbūṭa", latin: "a", soundLabel: "\"-a\" ending", finalOnly: true, isShapeShifter: false, dotCount: 2, dotPosition: "above",
    sound: "A quiet “a” at the very end of a word.",
    shapeNote: "A small round loop with two dots above. It only ever comes at the very end of a word.",
  }),
  defineLetter({
    id: "tha", glyph: "ث", tts: null, name: "thāʼ", latin: "th", isShapeShifter: false, dotCount: 3, dotPosition: "above",
    sound: "th, as in “think”.",
    shapeNote: "The same base shape as ب, with three dots above.",
  }),
  defineLetter({
    id: "jim", glyph: "ج", tts: "جَ", name: "jīm", latin: "j", isShapeShifter: false, dotCount: 1, dotPosition: "below",
    sound: "j, as in “jam”.",
    shapeNote: "The same shape as ح, with one dot below.",
  }),
  defineLetter({
    id: "kha", glyph: "خ", tts: "خَ", name: "khāʼ", latin: "kh", soundLabel: "rough kh", isShapeShifter: false, dotCount: 1, dotPosition: "above",
    sound: "A raspy “kh” made right where you say “k.” Leave a tiny gap at the back of your tongue and breathe steadily through.",
    shapeNote: "The same shape as ح, with one dot above.",
  }),
  defineLetter({
    id: "ghayn", glyph: "غ", tts: null, name: "ghayn", latin: "gh", isShapeShifter: false, dotCount: 1, dotPosition: "above",
    sound: "A gargled “gh”, like a French “r”.",
    shapeNote: "The same shape as ع, with one dot above.",
  }),
];

export const LETTER_IDS: readonly LetterId[] = LETTER_LIST.map((l) => l.id);

export const LETTERS: Readonly<Record<LetterId, LetterEntity>> = Object.fromEntries(LETTER_LIST.map((l) => [l.id, l])) as Record<LetterId, LetterEntity>;

const BY_GLYPH: ReadonlyMap<string, LetterEntity> = new Map(LETTER_LIST.map((l) => [l.glyph, l]));

/** The letter entity for a glyph (`ب` → bāʼ), if the app knows it. */
export function letterByGlyph(glyph: string): LetterEntity | undefined {
  return BY_GLYPH.get(glyph);
}

export function isLetterId(value: string): value is LetterId {
  return (LETTER_IDS as readonly string[]).includes(value);
}

/**
 * A letter card's sound label, after its name (`ʿayn · deep throat`, `lām · l`): the plain-English
 * `soundLabel` when the letter has one, otherwise its `latin` symbol. Never wrapped in quotes.
 */
export function letterCardLabel(letter: Pick<LetterEntity, "latin" | "soundLabel">): string {
  return letter.soundLabel ?? letter.latin;
}

/** Letters that have an isolated clip (a vetted `tts` syllable). */
export const LETTERS_WITH_CLIPS: readonly LetterEntity[] = LETTER_LIST.filter((l) => l.tts !== null);
