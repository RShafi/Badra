/**
 * Glossary — the single source of truth for every Arabic term the app names in English copy (fatha,
 * kasra, damma, sukun, alif, waw, ya, the taught consonants ba, ta, kaf, mim, fa, ḥa, ʿayn, lam, ẓa, nun, ra and
 * (Chapter 3) dal, sin, tāʼ marbūṭa, jim and kha, root, pattern, and the prefix الـ and the glue words فِي, هٰذَا, وَ, مَعَ
 * and مِنْ (and its variant مِنَ), which are named by their own vetted Arabic). Copy lines name a term with a `{termId}` token
 * (shows `displayName`) or `{termId|label}` (shows `label`, e.g. `{root|roots}`), and the lesson UI
 * renders it as a dotted-underline term that opens this entry (`GlossaryTerm`).
 *
 * `shortDef` is a copy line: plain English, with any Arabic as a copy token (`{start:kaf}`), never a
 * glossary term (a card never opens another card).
 *
 * Every Arabic string here is read from vetted data (the vowel marks, letters, root letters, a word
 * pattern template, vetted words / glue words and pure cluster slices of them); nothing is typed.
 * `audioKey` only names clips that already exist (`scripts/validate-content.ts` checks the manifest).
 */
import { letterClusters, splitArabicTokens } from "@/engine/arabicUtils";
import { ARTICLE_AUDIO_KEY, glueAudioKey, glueVariantAudioKey, letterIdAudioKey, wordAudioKey } from "../audioKeys";
import { LESSONS_BY_ID } from "../mvpCurriculum";
import { DEFINITE_PREFIX, EAR_CONTRASTS, GLUE_WORDS, ROOTS, WORDS } from "../mvpLexicon";
import type { WordId } from "../types";
import { LETTERS, type LetterId } from "./letters";
import { PATTERN_ENTITIES } from "./patterns";
import { MARK_DISPLAY, SHADDA_DISPLAY, SUKUN_DISPLAY, VOWEL_PAIRS, exampleAudioKey, exampleText } from "./vowels";

export const GLOSSARY_IDS = [
  "fatha", "kasra", "damma", "sukun", "shadda", "alif", "waw", "ya", "ba", "ta", "kaf", "mim", "fa", "hha", "ayn", "lam", "dha", "nun", "ra",
  "dal", "sin", "tamarbuta", "jim", "kha",
  "root", "pattern", "al", "fi", "hatha", "wa", "maa", "min", "mina",
] as const;
export type GlossaryId = (typeof GLOSSARY_IDS)[number];

/** A concrete example: vetted Arabic, optionally inside a vetted word, with a transliteration or meaning. */
export interface GlossaryExample {
  /** One or more vetted Arabic strings (a syllable, a word, or a family of words). */
  arabic: readonly string[];
  /** The vetted word the example sits in (e.g. `كْ` in `مَكْتَب`). */
  inWord?: string;
  /** Transliteration or meaning, e.g. `ta`, `mak-tab`, `writer`. */
  caption?: string;
  /** The vetted words the example shows, so the card can color their root / pattern letters. */
  wordIds?: readonly WordId[];
  /**
   * Every vetted word the example's Arabic contains or sits in (`مِنْ مَخْرَج` → `makhraj`), for the spoiler rule only
   * (never rendered): while one of them is a word the step asks for, the card drops the whole example, its caption
   * and its example clip. A test checks this list against the example's own tokens.
   */
  contains?: readonly WordId[];
}

export interface GlossaryEntry {
  id: GlossaryId;
  /**
   * Default inline label (`{fatha}` → `fatha`). English, except for a term that is itself a short Arabic
   * word or prefix (`الـ`, `فِي`): then it is that vetted text, equal to `arabicSymbol`, and `englishName`
   * names it for screen readers.
   */
  displayName: string;
  /** Plain-English name for an Arabic-named term (aria labels), e.g. `al-` for `الـ`. */
  englishName?: string;
  /** The mark, letter, root or pattern itself, shown in Scheherazade New. */
  arabicSymbol?: string;
  /** The plain-English definition (a copy line: Arabic only as `{kind:id}` tokens, no glossary terms). */
  shortDef: string;
  example: GlossaryExample;
  /** An existing clip (tap-to-play only): the example, or the letter itself for a letter entry. */
  audioKey?: string;
  /** What the speaker plays, for its label (default: the example). */
  audioOf?: "example" | "letter";
}

/** Letter cluster `i` of a vetted word (a pure split). */
const cluster = (word: string, i: number) => letterClusters(word)[i]?.text ?? "";
const KTB = ROOTS.ktb.letters;
/** Whitespace tokens `from`–`to` (inclusive) of a word's vetted 1★ phrase (a pure split). */
const phraseSlice = (wordId: WordId, from: number, to: number) => splitArabicTokens(WORDS[wordId].phraseVoweled).slice(from, to + 1).join(" ");
/** The same slice with its proclitic وَ written joined to the next word, as a phrase card shows it (وَالكَاتِب). */
const joinedSlice = (wordId: WordId, from: number, to: number) => splitArabicTokens(WORDS[wordId].phraseVoweled).slice(from, to + 1).join("");
/** Whitespace tokens `from`–`to` (inclusive) of sentence `n` of the L1-P story (a pure split of owner-vetted text). */
const storySlice = (n: number, from: number, to: number) => splitArabicTokens(LESSONS_BY_ID["L1-P"].story?.sentences[n]?.text ?? "").slice(from, to + 1).join(" ");

/** مِنْ and its variant مِنَ share one definition. */
const MIN_DEF = "{glue:min} means from. {glue:min} becomes {glue:min:1} when the next word starts with {article}.";
const MINA = GLUE_WORDS.min.variants?.[0] ?? "";

const ENTRY_LIST: readonly GlossaryEntry[] = [
  {
    id: "fatha",
    displayName: "fatha",
    arabicSymbol: MARK_DISPLAY.fatha,
    shortDef: "A small dash above a letter that makes a short 'a' sound.",
    example: { arabic: [exampleText(VOWEL_PAIRS.a.shortMark.example)], caption: "ta" },
    audioKey: exampleAudioKey(VOWEL_PAIRS.a.shortMark.example) ?? undefined,
  },
  {
    id: "kasra",
    displayName: "kasra",
    arabicSymbol: MARK_DISPLAY.kasra,
    shortDef: "A small dash underneath a letter that makes a short 'i' sound.",
    example: { arabic: [exampleText(VOWEL_PAIRS.i.shortMark.example)], caption: "ki" },
    audioKey: exampleAudioKey(VOWEL_PAIRS.i.shortMark.example) ?? undefined,
  },
  {
    id: "damma",
    displayName: "damma",
    arabicSymbol: MARK_DISPLAY.damma,
    shortDef: "A small loop above a letter that makes a short 'u' sound.",
    example: { arabic: [exampleText(VOWEL_PAIRS.u.shortMark.example)], caption: "tu" },
    audioKey: exampleAudioKey(VOWEL_PAIRS.u.shortMark.example) ?? undefined,
  },
  {
    id: "sukun",
    displayName: "sukun",
    arabicSymbol: SUKUN_DISPLAY,
    shortDef: "A small circle above a letter meaning no vowel follows it—just stop on the consonant.",
    // كْ is cluster 1 of مَكْتَب.
    example: { arabic: [cluster(WORDS.maktab.voweled, 1)], inWord: WORDS.maktab.voweled, caption: "mak-tab", contains: ["maktab"] },
    audioKey: wordAudioKey("maktab"),
  },
  {
    id: "shadda",
    displayName: "shadda",
    arabicSymbol: SHADDA_DISPLAY,
    shortDef: "A small w-shaped mark above a letter: hold that letter's sound a beat longer.",
    // نَّ is cluster 2 of النَّاظِر, the first word of نَاظِر's vetted phrase (L2-4); its clip is al_nazir.
    example: { arabic: [cluster(phraseSlice("nazir", 0, 0), 2)], inWord: phraseSlice("nazir", 0, 0), caption: "an-nā-ẓir", contains: ["nazir"] },
    audioKey: "al_nazir",
  },
  {
    id: "alif",
    displayName: LETTERS.alif.name,
    arabicSymbol: LETTERS.alif.glyph,
    shortDef: "A straight vertical letter with no consonant sound of its own; after a fatha, it stretches 'a' into a long 'ā'.",
    example: { arabic: [WORDS.bab.voweled], caption: "bāb", contains: ["bab"] },
    audioKey: wordAudioKey("bab"),
  },
  {
    id: "waw",
    displayName: LETTERS.waw.name,
    arabicSymbol: LETTERS.waw.glyph,
    shortDef: "Makes a 'w' sound on its own; after a damma, it stretches 'u' into a long 'ū'.",
    example: { arabic: [WORDS.maktub.voweled], caption: "maktūb", contains: ["maktub"] },
    audioKey: wordAudioKey("maktub"),
  },
  {
    id: "ya",
    displayName: LETTERS.ya.name,
    arabicSymbol: LETTERS.ya.glyph,
    shortDef: "Makes a 'y' sound on its own; after a kasra, it stretches 'i' into a long 'ī'.",
    example: { arabic: [GLUE_WORDS.fi.text], caption: "fī" },
    audioKey: glueAudioKey("fi"),
  },
  {
    id: "ba",
    displayName: LETTERS.ba.name,
    arabicSymbol: LETTERS.ba.glyph,
    shortDef: "Makes a 'b' sound. One dot underneath.",
    example: { arabic: [WORDS.bab.voweled], caption: "bāb", contains: ["bab"] },
    audioKey: letterIdAudioKey("ba"),
    audioOf: "letter",
  },
  {
    id: "ta",
    displayName: LETTERS.ta.name,
    arabicSymbol: LETTERS.ta.glyph,
    shortDef: "Makes a 't' sound. Two dots on top.",
    example: { arabic: [WORDS.kataba.voweled], caption: "kataba", contains: ["kataba"] },
    audioKey: letterIdAudioKey("ta"),
    audioOf: "letter",
  },
  {
    id: "kaf",
    displayName: LETTERS.kaf.name,
    arabicSymbol: LETTERS.kaf.glyph,
    shortDef: "Makes a 'k' sound. Flattens into {start:kaf} when connecting to the next letter.",
    example: { arabic: [WORDS.kitab.voweled], caption: "kitāb", contains: ["kitab"] },
    audioKey: letterIdAudioKey("kaf"),
    audioOf: "letter",
  },
  {
    id: "mim",
    displayName: LETTERS.mim.name,
    arabicSymbol: LETTERS.mim.glyph,
    shortDef: "Makes an 'm' sound. Tucks into a small circle ({start:mim}) at the start or middle of a word.",
    example: { arabic: [WORDS.maktab.voweled], caption: "maktab", contains: ["maktab"] },
    audioKey: letterIdAudioKey("mim"),
    audioOf: "letter",
  },
  {
    id: "fa",
    displayName: LETTERS.fa.name,
    arabicSymbol: LETTERS.fa.glyph,
    shortDef: "Makes an 'f' sound. A small loop with one dot on top.",
    example: { arabic: [WORDS.fataha.voweled], caption: "fataḥa", contains: ["fataha"] },
    audioKey: letterIdAudioKey("fa"),
    audioOf: "letter",
  },
  {
    id: "hha",
    displayName: LETTERS.hha.name,
    arabicSymbol: LETTERS.hha.glyph,
    shortDef: "Makes a crisp, breathy 'h' from deep in your throat. No dots.",
    example: { arabic: [WORDS.fataha.voweled], caption: "fataḥa", contains: ["fataha"] },
    audioKey: letterIdAudioKey("hha"),
    audioOf: "letter",
  },
  {
    id: "ayn",
    displayName: LETTERS.ayn.name,
    arabicSymbol: LETTERS.ayn.glyph,
    shortDef: "Made in the same deep throat spot as {letter:hha}—like saying 'aah' while gently squeezing the back of your throat.",
    // The ear-contrast word عَلَم (flag), never a lesson's quiz word (عَالِم is L2-1's deduction).
    example: { arabic: [EAR_CONTRASTS.ayn.hard.text], caption: `${EAR_CONTRASTS.ayn.hard.translit} (${EAR_CONTRASTS.ayn.hard.meaning})` },
    audioKey: letterIdAudioKey("ayn"),
    audioOf: "letter",
  },
  {
    id: "lam",
    displayName: LETTERS.lam.name,
    arabicSymbol: LETTERS.lam.glyph,
    shortDef: "Makes a clear 'l' sound. Looks tall like {letter:alif}, but connects forward into the next letter with no gap.",
    example: { arabic: [WORDS.alima.voweled], caption: "ʿalima (he knew)", wordIds: ["alima"] },
    audioKey: letterIdAudioKey("lam"),
    audioOf: "letter",
  },
  {
    id: "dha",
    displayName: LETTERS.dha.name,
    arabicSymbol: LETTERS.dha.glyph,
    shortDef: "Start with the th in this. Keep your tongue tip at your teeth and draw the back of your tongue slightly back. Written ẓ in guides.",
    // The ear-contrast word ظَلَّ (stayed), never a lesson's quiz word (حَافِظ / مَحْفُوظ are L2-3's deductions).
    example: { arabic: [EAR_CONTRASTS.dha.hard.text], caption: `${EAR_CONTRASTS.dha.hard.translit} (${EAR_CONTRASTS.dha.hard.meaning})` },
    audioKey: letterIdAudioKey("dha"),
    audioOf: "letter",
  },
  {
    id: "nun",
    displayName: LETTERS.nun.name,
    arabicSymbol: LETTERS.nun.glyph,
    shortDef: "Sounds just like the n in noon. At the start or middle of a word, it shrinks to a small tooth with one dot above: {start:nun} / {middle:nun}.",
    // نَظَرَ (he looked) is spelled in plain view in L2-4 before any drill; نَاظِر / مَنْظَر are its deductions, never examples.
    example: { arabic: [WORDS.nazara.voweled], caption: "naẓara (he looked)", wordIds: ["nazara"] },
    audioKey: letterIdAudioKey("nun"),
    audioOf: "letter",
  },
  {
    id: "ra",
    displayName: LETTERS.ra.name,
    arabicSymbol: LETTERS.ra.glyph,
    shortDef: "A light, quick tap of the tip of your tongue, like the tt in butter. This letter never joins the letter after it.",
    example: { arabic: [WORDS.nazara.voweled], caption: "naẓara (he looked)", wordIds: ["nazara"] },
    audioKey: letterIdAudioKey("ra"),
    audioOf: "letter",
  },
  // Chapter 3 letters. Each example is a word the lesson shows in plain view (never a word it asks the learner to
  // deduce or spell by ear) and uses only letters taught by then.
  {
    id: "dal",
    displayName: LETTERS.dal.name,
    arabicSymbol: LETTERS.dal.glyph,
    shortDef: "Sounds like the d in desk. Like {letter:alif}, it never joins the letter after it.",
    example: { arabic: [WORDS.dars.voweled], caption: "dars (a lesson)", wordIds: ["dars"] },
    audioKey: letterIdAudioKey("dal"),
    audioOf: "letter",
  },
  {
    id: "sin",
    displayName: LETTERS.sin.name,
    arabicSymbol: LETTERS.sin.glyph,
    shortDef: "Sounds like the s in sun: three small teeth on a curved base. It joins the letter after it.",
    example: { arabic: [WORDS.dars.voweled], caption: "dars (a lesson)", wordIds: ["dars"] },
    audioKey: letterIdAudioKey("sin"),
    audioOf: "letter",
  },
  {
    id: "tamarbuta",
    displayName: LETTERS.ta_marbuta.name,
    arabicSymbol: LETTERS.ta_marbuta.glyph,
    shortDef: "A small loop with two dots on top that only ever ends a word. You say it as a soft a.",
    // مَكْتَبَة is L3-2's first deduction, so the example is عَالِمَة, which L3-2 builds in plain view.
    example: { arabic: [WORDS.alima_f.voweled], caption: "ʿālima (a female scholar)", wordIds: ["alima_f"] },
    audioKey: letterIdAudioKey("ta_marbuta"),
    audioOf: "letter",
  },
  {
    id: "jim",
    displayName: LETTERS.jim.name,
    arabicSymbol: LETTERS.jim.glyph,
    shortDef: "Sounds like the j in jam. The same shape as {letter:hha}, with one dot underneath.",
    // جَلَسَ is met and spelled in plain view in L3-3; جَالِس / مَجْلِس are its deductions, never examples.
    example: { arabic: [WORDS.jalasa.voweled], caption: "jalasa (he sat)", wordIds: ["jalasa"] },
    audioKey: letterIdAudioKey("jim"),
    audioOf: "letter",
  },
  {
    id: "kha",
    displayName: LETTERS.kha.name,
    arabicSymbol: LETTERS.kha.glyph,
    // The same cue as its L3-4 teach card, then where its dot goes.
    shortDef: "Start to say k, but leave a tiny gap at the back of your tongue. Breathe out through it. The same shape as {letter:hha}, with one dot above.",
    // The ear-contrast word خَال (uncle), never a lesson's quiz word (دَخَلَ is spelled by ear in L3-4 Beat 5).
    example: { arabic: [EAR_CONTRASTS.kha.hard.text], caption: `${EAR_CONTRASTS.kha.hard.translit} (${EAR_CONTRASTS.kha.hard.meaning})` },
    audioKey: letterIdAudioKey("kha"),
    audioOf: "letter",
  },
  {
    id: "root",
    displayName: "root",
    arabicSymbol: KTB.join(" - "),
    shortDef: "The three core consonants that carry a word family's shared meaning.",
    example: { arabic: [WORDS.kataba.voweled, WORDS.kitab.voweled, WORDS.katib.voweled], wordIds: ["kataba", "kitab", "katib"] },
  },
  {
    id: "pattern",
    displayName: "pattern",
    arabicSymbol: PATTERN_ENTITIES.faail.arabicTemplate,
    shortDef: "The vowels and extra letters wrapped around a root to shape its meaning (like person, place, or result).",
    example: { arabic: [WORDS.katib.voweled], caption: "writer", wordIds: ["katib"] },
    audioKey: wordAudioKey("katib"),
  },
  {
    id: "al",
    displayName: DEFINITE_PREFIX.text,
    englishName: "al-",
    arabicSymbol: DEFINITE_PREFIX.text,
    shortDef: "Attached to the front of a noun to mean 'the'.",
    // البَاب is the first word of مَفْتُوح's vetted phrase.
    example: { arabic: [phraseSlice("maftuh", 0, 0)], caption: "the door", contains: ["bab"] },
    // The prefix on its own (its vetted spoken form, DEFINITE_PREFIX.tts).
    audioKey: ARTICLE_AUDIO_KEY,
    audioOf: "letter",
  },
  {
    id: "fi",
    displayName: GLUE_WORDS.fi.text,
    englishName: "fī",
    arabicSymbol: GLUE_WORDS.fi.text,
    shortDef: "A common glue word meaning 'in' or 'at'.",
    // فِي المَكْتَب is the end of كَاتِب's vetted phrase.
    example: { arabic: [phraseSlice("katib", 1, 2)], caption: "in the office", contains: ["maktab"] },
    audioKey: glueAudioKey("fi"),
    audioOf: "letter",
  },
  {
    id: "hatha",
    displayName: GLUE_WORDS.hatha.text,
    englishName: "hatha",
    arabicSymbol: GLUE_WORDS.hatha.text,
    shortDef: "A common sight word meaning 'this'.",
    // هٰذَا البَاب is the start of the L1-P story's second sentence.
    example: { arabic: [storySlice(1, 0, 1)], caption: "this door", contains: ["bab"] },
    audioKey: glueAudioKey("hatha"),
    audioOf: "letter",
  },
  {
    id: "wa",
    displayName: GLUE_WORDS.wa.text,
    englishName: "wa",
    arabicSymbol: GLUE_WORDS.wa.text,
    shortDef: "A common glue word meaning 'and'.",
    // وَالكَاتِب (written joined, as the lessons teach) is the end of عَلِمَ's vetted phrase.
    example: { arabic: [joinedSlice("alima", 2, 3)], caption: "and the writer", contains: ["katib"] },
    audioKey: glueAudioKey("wa"),
    audioOf: "letter",
  },
  {
    id: "maa",
    displayName: GLUE_WORDS.maa.text,
    englishName: "maʿa",
    arabicSymbol: GLUE_WORDS.maa.text,
    shortDef: "A common glue word meaning 'with'.",
    // مَعَ الكَاتِب is the end of عَالِمَة's vetted phrase.
    example: { arabic: [phraseSlice("alima_f", 1, 2)], caption: "with the writer", contains: ["katib"] },
    audioKey: glueAudioKey("maa"),
    audioOf: "letter",
  },
  {
    id: "min",
    displayName: GLUE_WORDS.min.text,
    englishName: "min",
    arabicSymbol: GLUE_WORDS.min.text,
    shortDef: MIN_DEF,
    // مِنْ مَخْرَج is the middle of مَخْرَج's vetted phrase.
    example: { arabic: [phraseSlice("makhraj", 2, 3)], caption: "from an exit", contains: ["makhraj"] },
    audioKey: glueAudioKey("min"),
    audioOf: "letter",
  },
  {
    // مِنْ's vetted variant before الـ (a phrase tile reading مِنَ, `{mina}` in copy): its own text, name and clip.
    id: "mina",
    displayName: MINA,
    englishName: "mina",
    arabicSymbol: MINA,
    shortDef: MIN_DEF,
    // مِنَ المَكْتَبَة is the middle of خَرَجَ's vetted phrase.
    example: { arabic: [phraseSlice("kharaja", 2, 3)], caption: "from the library", contains: ["maktaba"] },
    audioKey: glueVariantAudioKey(GLUE_WORDS.min.variantClips?.[0] ?? ""),
    audioOf: "letter",
  },
];

export const GLOSSARY: Readonly<Record<GlossaryId, GlossaryEntry>> = Object.fromEntries(ENTRY_LIST.map((e) => [e.id, e])) as Record<GlossaryId, GlossaryEntry>;

export function isGlossaryId(id: string): id is GlossaryId {
  return (GLOSSARY_IDS as readonly string[]).includes(id);
}

/**
 * The glossary terms that name a letter, matched by its glyph (a term id need not equal the letter id:
 * `tamarbuta` names the letter `ta_marbuta`). Used to keep a drill target letter's card closed until Check.
 */
export function letterGlossaryIds(letterId: LetterId): GlossaryId[] {
  const glyph = LETTERS[letterId].glyph;
  return GLOSSARY_IDS.filter((id) => GLOSSARY[id].arabicSymbol === glyph);
}

/**
 * A glossary token: `{termId}` or `{termId|label}`. The `(?<!\{)` / `(?!\})` guards keep template
 * `{{param}}` slots from matching. Copy tokens (`{word:x}`, `{article}`) are matched first in `copy.ts`.
 */
export const GLOSSARY_TOKEN_SOURCE = String.raw`([a-z]+)(?:\|([^{}|]+))?`;

/** Problems with one entry (validator, tests): empty fields, or an `audioKey` with no clip in the manifest. */
export function glossaryEntryErrors(entry: GlossaryEntry, hasClip: (key: string) => boolean): string[] {
  const out: string[] = [];
  if (!entry.displayName.trim()) out.push(`${entry.id}: empty displayName`);
  if (!entry.shortDef.trim()) out.push(`${entry.id}: empty shortDef`);
  if (entry.example.arabic.length === 0 || entry.example.arabic.some((t) => !t)) out.push(`${entry.id}: example has no Arabic`);
  if (entry.audioKey !== undefined && !hasClip(entry.audioKey)) out.push(`${entry.id}: audioKey "${entry.audioKey}" is not in the audio manifest`);
  return out;
}

/** What a glossary token renders: the custom label, else the entry's display name. */
export function glossaryLabel(id: GlossaryId, label?: string): string {
  return label ?? GLOSSARY[id].displayName;
}
