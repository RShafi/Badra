/**
 * Vetted MVP curriculum — SPEC.md §5 & §7D. Words are referenced by ID from mvpLexicon.ts;
 * the only Arabic here is the vetted focus letters and the two mini-passages, copied verbatim.
 */
import type { AcousticDuelId, ExerciseType, GlueId, HarakaFocus, LessonId, PatternId, RootId, WordId } from "./types";

/* ---------- §5: 60s Placement Gate ---------- */

export const PLACEMENT_GATE = {
  durationSeconds: 60,
  /** 5 audio-to-word taps. */
  wordIds: ["bab", "kitab", "maktab", "miftah", "alim"] as const satisfies readonly WordId[],
  passScore: 4,
  /** Lessons marked complete on a pass. */
  completesLessonIds: ["L1-1", "L1-2"] as const satisfies readonly LessonId[],
  /** Lesson opened next on a pass. */
  opensLessonId: "L1-3" as LessonId,
  /** Workbench Charms auto-slotted on a pass: a Place and a Ward (SPEC §10C). */
  autoCharms: ["maktab", "maktub"] as const satisfies readonly WordId[],
  inkReward: 60,
  setsMilestone: 2,
} as const;

/* ---------- §10A: Teach-first letter notes & dot families ---------- */

/**
 * Plain-English Micro-Teach notes for every letter a lesson introduces (SPEC §10A). Keys are the
 * vetted focus / root letters; the notes themselves are English only and use direct teaching terms
 * (letter, dot, connecting / non-connecting letter) — no metaphors.
 */
export interface LetterNote {
  /** Letter name in plain transliteration. */
  name: string;
  /** Short sound label used in prompts, e.g. `b`. */
  latin: string;
  sound: string;
  shape: string;
  /** ASCII audio key for the isolated-letter clip (`letter_{audioId}`). */
  audioId: string;
  /**
   * Vetted text sent to TTS for the isolated-letter clip (verbatim, never computed). The letter with a
   * fatha, so the voice says a clean short “ba”, “ta”… instead of guessing a vowel for a bare letter;
   * alif uses the Duel 2 syllable `آ` (long ā). Signed off 2026-11-29 (TASKS `QA-16`).
   */
  tts?: string;
  /** The letter's shape changes a lot between Start / Middle / End, so its card shows a 3-form strip. */
  formsVary?: boolean;
}

export const LETTER_NOTES: Readonly<Record<string, LetterNote>> = {
  "ب": { tts: "بَ", name: "bāʼ", latin: "b", audioId: "ba", formsVary: true, sound: "b, as in “bed”.", shape: "A wide, shallow base with one dot below. At the start or middle of a word the base shrinks to a short upward stroke." },
  "ا": { tts: "آ", name: "alif", latin: "ā", audioId: "alif", sound: "A long “ā”, as in “father”.", shape: "One tall upright stroke. It is a non-connecting letter: it never joins the letter after it." },
  "ك": { tts: "كَ", name: "kāf", latin: "k", audioId: "kaf", formsVary: true, sound: "k, as in “kite”.", shape: "A tall slanted stroke over a flat base. Its shape changes a lot inside a word, so check all three forms." },
  "ت": { tts: "تَ", name: "tāʼ", latin: "t", audioId: "ta", formsVary: true, sound: "t, as in “ten”.", shape: "The same base shape as ب, with two dots above." },
  "م": { tts: "مَ", name: "mīm", latin: "m", audioId: "mim", formsVary: true, sound: "m, as in “map”.", shape: "A small round loop. At the end of a word it adds a tail that drops below the line." },
  "و": { tts: "وَ", name: "wāw", latin: "w", audioId: "waw", sound: "w, as in “wood” — or a long “ū” after a damma.", shape: "A small loop with a tail. It is a non-connecting letter: it never joins the letter after it." },
  "ف": { tts: "فَ", name: "fāʼ", latin: "f", audioId: "fa", sound: "f, as in “fan”.", shape: "A small loop with one dot above." },
  "ح": { tts: "حَ", name: "ḥāʼ", latin: "ḥ", audioId: "hha", sound: "A breathy “h” from deep in the throat, like fogging a mirror.", shape: "An open curved shape with no dots." },
  "ه": { tts: "هَ", name: "hāʼ", latin: "h", audioId: "ha", formsVary: true, sound: "A light English “h”, as in “hat”.", shape: "A small round shape on its own. Its start, middle and end forms look very different." },
  "ع": { tts: "عَ", name: "ʿayn", latin: "ʿ", audioId: "ayn", formsVary: true, sound: "A deep throat sound with no English match: tighten your throat and say “ah”.", shape: "An open curve with no dots. In the middle of a word it closes into a small loop." },
  "ل": { tts: "لَ", name: "lām", latin: "l", audioId: "lam", sound: "l, as in “lamp”.", shape: "A tall stroke with a curve at the bottom." },
  "ظ": { tts: "ظَ", name: "ẓāʼ", latin: "ẓ", audioId: "dha", sound: "A heavy “th”, as in “this”, said with a full mouth.", shape: "A loop with a tall stroke and one dot above." },
  "ن": { tts: "نَ", name: "nūn", latin: "n", audioId: "nun", formsVary: true, sound: "n, as in “net”.", shape: "A round bowl with one dot above. At the start or middle of a word it shrinks to the same short base as ب, dot above." },
  "ر": { tts: "رَ", name: "rāʼ", latin: "r", audioId: "ra", sound: "A quick tapped “r”.", shape: "A small downward curve. It is a non-connecting letter: it never joins the letter after it." },
  // Dot-family siblings shown on Dot-Placer cards (never quizzed as targets).
  "ث": { name: "thāʼ", latin: "th", audioId: "tha", sound: "th, as in “think”.", shape: "The same base shape as ب, with three dots above." },
  "ج": { name: "jīm", latin: "j", audioId: "jim", sound: "j, as in “jam”.", shape: "The same shape as ح, with one dot below." },
  "خ": { name: "khāʼ", latin: "kh", audioId: "kha", sound: "A rough “kh”, like the end of Scottish “loch”.", shape: "The same shape as ح, with one dot above." },
  "غ": { name: "ghayn", latin: "gh", audioId: "ghayn", sound: "A gargled “gh”, like a French “r”.", shape: "The same shape as ع, with one dot above." },
};

/** Letters taught in Lessons 1–2 that get an isolated-letter clip (focus + root letters, in path order). */
export function taughtLetters(): string[] {
  const seen = new Set<string>();
  for (const lesson of LESSONS) {
    for (const l of lesson.focusLetters ?? []) seen.add(l);
  }
  return [...seen];
}

export type DotZone = "none" | "above" | "below";
export type DotFamilyId = "beh" | "hah" | "ain";

export interface DotConfig {
  zone: DotZone;
  count: 0 | 1 | 2 | 3;
}

export interface DotFamily {
  id: DotFamilyId;
  /** The bare base shape the Dot-Placer renders. */
  base: string;
  members: ReadonlyArray<{ letter: string } & DotConfig>;
}

/**
 * SPEC §5 / §10A Dot-Placer families: one base shape, letters that differ only by their dots.
 * `ب ت ث` (SPEC §5) sit on the dotless base `ٮ`; the `ح` and `ع` families are named in SPEC §10A.
 */
export const DOT_FAMILIES: readonly DotFamily[] = [
  {
    id: "beh",
    base: "ٮ",
    members: [
      { letter: "ب", zone: "below", count: 1 },
      { letter: "ت", zone: "above", count: 2 },
      { letter: "ث", zone: "above", count: 3 },
    ],
  },
  {
    id: "hah",
    base: "ح",
    members: [
      { letter: "ح", zone: "none", count: 0 },
      { letter: "ج", zone: "below", count: 1 },
      { letter: "خ", zone: "above", count: 1 },
    ],
  },
  {
    id: "ain",
    base: "ع",
    members: [
      { letter: "ع", zone: "none", count: 0 },
      { letter: "غ", zone: "above", count: 1 },
    ],
  },
];

export function dotFamilyOf(letter: string): DotFamily | undefined {
  return DOT_FAMILIES.find((f) => f.members.some((m) => m.letter === letter));
}

/**
 * A short-vowel mark shown on its own in teach copy, written on a tatweel exactly as the v0.1.7 brief
 * wrote it (“A little dash on top (ـَ) …”). Display only; never sent to TTS or used for matching.
 */
export const VOWEL_MARK_DISPLAY = { fatha: "ـَ", kasra: "ـِ" } as const satisfies Partial<Record<HarakaFocus, string>>;

/** M1 guided Vault 1-1 charm (SPEC §4): auto-slotted on first L1-2 completion if no charm is slotted. */
export const GUIDED_FIRST_CHARMS = ["maktab"] as const satisfies readonly WordId[];

/* ---------- §7D: Lesson map ---------- */

/**
 * `guided`: Chapter 1's hand-scripted teach-first lessons (`L1-1`–`L1-3`, v0.1.7), whose copy lives in
 * `lessonCopy.ts` · `standard`: the 5-beat loop built by the planner · `passage`: a mini-passage.
 */
export type LessonKind = "guided" | "standard" | "passage";

export interface LessonNode {
  id: LessonId;
  order: number;
  chapter: 1 | 2;
  kind: LessonKind;
  /** Plain-English title (Arabic root letters come from ROOTS via `rootFocus`). */
  title: string;
  /** One-line plain-English summary for the Lesson Preview. */
  summary: string;
  approxMinutes: readonly [number, number];
  focusLetters?: readonly string[];
  focusHarakat?: readonly HarakaFocus[];
  focusPatterns?: readonly PatternId[];
  rootFocus?: RootId;
  wordIds: readonly WordId[];
  gluesIntroduced: readonly GlueId[];
  introducesDefinitePrefix?: boolean;
  exercises: readonly ExerciseType[];
  acousticDuel?: AcousticDuelId;
  /** True Cousin vs. Impostor foil sets used (COUSIN_FOIL_SETS ids). */
  cousinSetIds?: readonly string[];
  /** Root Spotter prep for a boss Vault's Lock-Break. */
  rootSpotterPrepForVault?: "1-5" | "2-5";
  /**
   * Mini-passage. `phraseTapWordIds` names the vetted words whose own context phrases are used for
   * the phrase taps (each of those phrases, or its target word, appears in the passage).
   */
  passage?: {
    text: string;
    phraseTaps: number;
    phraseTapWordIds: readonly WordId[];
    /**
     * Plain-English meaning of each sentence, for the passage's meaning toggle. Built only from the
     * vetted glosses (`english` / `phraseEnglish`); one entry per sentence of `text`.
     */
    sentenceEnglish: readonly string[];
    /** One read-for-meaning check at the end: this sentence, with every sentence's meaning as options. */
    comprehensionSentence?: number;
  };
  /** First-completion Ink (§6 Lesson Ink). */
  inkReward: number;
}

export const LESSON_REPLAY_INK = 10;

/** Finishing this lesson completes the first root family's first five words and reaches Milestone 1 (SPEC §4). */
export const FIRST_ROOT_LESSON_ID: LessonId = "L1-2";

/** Lesson whose completion (with the first Tool, `مِفْتَاح`) reaches Milestone 3 (SPEC §4). */
export const FIRST_TOOL_LESSON_ID: LessonId = "L1-3";

/**
 * v0.1.7 replaced Chapter 1 (`L1-1a`, `L1-1b`, `L1-1c`, `L1-2`, `L1-3`, `L1-4`, `L1-P`) with `L1-1`,
 * `L1-2`, `L1-3`, `L1-P`. Some IDs were reused with new content, so old saves are mapped by what the
 * learner actually finished — a new node counts as done only if every word it teaches was unlocked:
 *   old `L1-1b`/`L1-1c` (bāb, kataba, kitāb …)  → new `L1-1`
 *   old `L1-2` (… kātib, maktab, maktūb)        → new `L1-1`, `L1-2`
 *   old `L1-4` (… miftāḥ, maftūḥ)               → new `L1-1`, `L1-2`, `L1-3`
 * Old `L1-1a` alone, or old `L1-3` without `L1-4`, maps to nothing new: the learner replays that node,
 * and words they already have run as a Mastery Check. v1 saves (`L1-1` = the whole first arc) map like
 * old `L1-1c`. Chapter 2 IDs are unchanged.
 */
const LEGACY_CHAPTER_1: Readonly<Record<string, readonly LessonId[]>> = {
  "L1-1": ["L1-1"],
  "L1-1a": [],
  "L1-1b": ["L1-1"],
  "L1-1c": ["L1-1"],
  "L1-2": ["L1-1", "L1-2"],
  "L1-3": ["L1-1", "L1-2"],
  "L1-4": ["L1-1", "L1-2", "L1-3"],
};

/** Current lesson-map version, stored in saves as `curriculumVersion` (absent = the pre-v0.1.7 map). */
export const CURRICULUM_VERSION = 2;

/**
 * Maps saved lesson IDs onto the current path. Saves written with the current map (`fromVersion ===
 * CURRICULUM_VERSION`) keep their IDs (unknown ones drop); older saves go through LEGACY_CHAPTER_1.
 * The result follows path order and is idempotent for current saves.
 */
export function normalizeLessonIds(ids: readonly string[], fromVersion: number = CURRICULUM_VERSION): LessonId[] {
  const out = new Set<LessonId>();
  for (const id of ids) {
    const legacy = fromVersion < CURRICULUM_VERSION ? LEGACY_CHAPTER_1[id] : undefined;
    if (legacy) for (const mapped of legacy) out.add(mapped);
    else if (isLessonId(id)) out.add(id);
  }
  return LESSON_IDS.filter((id) => out.has(id));
}

export const LESSONS: readonly LessonNode[] = [
  {
    id: "L1-1", order: 1, chapter: 1, kind: "guided",
    title: "Your First Three Words",
    summary: "Four letters, their dots, two short vowels, and three real words: door, he wrote, and book.",
    approxMinutes: [4, 6],
    focusLetters: ["ب", "ت", "ا", "ك"], focusHarakat: ["fatha", "kasra"],
    wordIds: ["bab", "kataba", "kitab"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "join_or_break", "morph_craft"],
    inkReward: 25,
  },
  {
    id: "L1-2", order: 2, chapter: 1, kind: "guided",
    title: "One New Letter, Three New Words",
    summary: "Add the letter m and three word patterns to turn K-T-B into writer, desk and written.",
    approxMinutes: [4, 6],
    focusLetters: ["م", "و"], focusHarakat: ["damma"], focusPatterns: ["faail", "mafal", "mafool"], rootFocus: "ktb",
    wordIds: ["katib", "maktab", "maktub"],
    gluesIntroduced: ["fi"], introducesDefinitePrefix: true,
    exercises: ["acoustic_or_cousin", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L1-3", order: 3, chapter: 1, kind: "guided",
    title: "Opening Doors",
    summary: "Two new letters and a new root about opening. Figure out four words from patterns you already know.",
    approxMinutes: [4, 6],
    focusLetters: ["ف", "ح"], focusPatterns: ["mifaal"], rootFocus: "fth",
    wordIds: ["fataha", "fatih", "maftuh", "miftah"],
    gluesIntroduced: [],
    exercises: ["root_spotter", "acoustic_or_cousin", "phrase_fill"],
    cousinSetIds: ["L1-3-ktb"],
    inkReward: 25,
  },
  {
    id: "L1-P", order: 4, chapter: 1, kind: "passage",
    title: "Chapter 1 Reading",
    summary: "No new letters. Read a few short lines using the words from Chapter 1.",
    approxMinutes: [2, 3],
    wordIds: [],
    gluesIntroduced: ["hatha", "ala"],
    exercises: ["phrase_fill"],
    passage: {
      text: "هٰذَا بَاب المَكْتَب. الكَاتِب فِي المَكْتَب. الكِتَاب عَلَى المَكْتَب.",
      phraseTaps: 0,
      phraseTapWordIds: [],
      sentenceEnglish: ["This is the office door.", "The writer is in the office.", "The book is on the desk."],
      comprehensionSentence: 2,
    },
    inkReward: 40,
  },
  {
    id: "L2-1", order: 5, chapter: 2, kind: "standard",
    title: "Sound of ʿAyn & Scholars",
    summary: "A deep throat sound, a root about knowing, and the word for “and”.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["ع", "ل"], rootFocus: "alm",
    wordIds: ["alima", "alim"],
    gluesIntroduced: ["wa"],
    exercises: ["sound_dot_match", "acoustic_or_cousin", "morph_craft", "phrase_fill"],
    acousticDuel: "duel2",
    inkReward: 25,
  },
  {
    id: "L2-2", order: 6, chapter: 2, kind: "standard",
    title: "Landmarks & Knowledge",
    summary: "Place and State word patterns side by side, and telling true cousins from look-alikes.",
    approxMinutes: [2.5, 3.5],
    focusPatterns: ["mafal", "mafool"], rootFocus: "alm",
    wordIds: ["malam", "malum"],
    gluesIntroduced: [],
    exercises: ["morph_craft", "acoustic_or_cousin", "root_spotter"],
    cousinSetIds: ["L2-2-alm-1", "L2-2-alm-2"],
    rootSpotterPrepForVault: "2-5",
    inkReward: 25,
  },
  {
    id: "L2-3", order: 7, chapter: 2, kind: "standard",
    title: "Guardians",
    summary: "A root about guarding, and a Ward that protects your Glaze Streak.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["ظ"], rootFocus: "hfz",
    wordIds: ["hafiza", "hafiz", "mahfuz"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "morph_craft", "phrase_fill"],
    inkReward: 25,
  },
  {
    id: "L2-4", order: 8, chapter: 2, kind: "standard",
    title: "The Lookout",
    summary: "A root about watching, a non-connecting letter, and a second Tool.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["ن", "ر"], rootFocus: "nzr",
    wordIds: ["nazara", "nazir", "minzar", "manzar"],
    gluesIntroduced: ["min"],
    exercises: ["join_or_break", "morph_craft", "root_spotter", "phrase_fill"],
    inkReward: 25,
  },
  {
    id: "L2-P", order: 9, chapter: 2, kind: "passage",
    title: "Courtyard Reading II",
    summary: "A longer passage that brings Chapter 2 together.",
    approxMinutes: [3, 4],
    wordIds: [],
    gluesIntroduced: [],
    exercises: ["phrase_fill"],
    passage: {
      text: "هٰذَا مِفْتَاح البَاب. فَتَحَ الفَاتِح البَاب وَ الكِتَاب مَفْتُوح. العَالِم فِي المَعْلَم وَ الكِتَاب مَحْفُوظ.",
      phraseTaps: 3,
      phraseTapWordIds: ["miftah", "maftuh", "mahfuz"],
      sentenceEnglish: [
        "This is the door key.",
        "The opener opened the door, and the book is open.",
        "The scholar is at the landmark, and the book is protected.",
      ],
    },
    inkReward: 60,
  },
];

export const LESSON_IDS: readonly LessonId[] = LESSONS.map((l) => l.id);

export const LESSONS_BY_ID: Readonly<Record<LessonId, LessonNode>> = Object.fromEntries(
  LESSONS.map((l) => [l.id, l]),
) as Record<LessonId, LessonNode>;

export function isLessonId(value: string): value is LessonId {
  return (LESSON_IDS as readonly string[]).includes(value);
}

/** Display label without the `L` prefix: `L1-2` → `1-2`. */
export function lessonLabel(id: LessonId): string {
  return id.slice(1);
}
