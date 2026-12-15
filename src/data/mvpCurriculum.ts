/**
 * Vetted MVP curriculum — SPEC.md §5 & §7D. Words are referenced by ID from mvpLexicon.ts;
 * the only Arabic here is the vetted focus letters and the two mini-passages, copied verbatim.
 */
import { LETTER_IDS, LETTERS } from "./entities/letters";
import { MARK_DISPLAY } from "./entities/vowels";
import { wordsOfRoot } from "./mvpLexicon";
import type { AcousticDuelId, ExerciseType, GlueId, HarakaFocus, LessonId, PatternId, RootId, WordEntity, WordId } from "./types";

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
 * Plain-English letter notes keyed by glyph — a compatibility view of `entities/letters.ts`, which is
 * now the single source of truth for every letter (v0.1.8).
 */
export interface LetterNote {
  name: string;
  latin: string;
  sound: string;
  shape: string;
  /** ASCII letter id; the isolated clip is `letter_{audioId}`. */
  audioId: string;
  /** Vetted TTS syllable for the isolated clip (see `LetterEntity.tts`). */
  tts?: string;
  formsVary?: boolean;
}

export const LETTER_NOTES: Readonly<Record<string, LetterNote>> = Object.fromEntries(
  LETTER_IDS.map((id) => {
    const l = LETTERS[id];
    return [l.glyph, { name: l.name, latin: l.latin, sound: l.sound, shape: l.shapeNote, audioId: l.id, tts: l.tts ?? undefined, formsVary: l.isShapeShifter }];
  }),
);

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

/** A short-vowel mark on its own, on a tatweel (display only) — see `entities/vowels.ts`. */
export const VOWEL_MARK_DISPLAY = MARK_DISPLAY;

/** M1 guided Vault 1-1 charm (SPEC §4): auto-slotted on first L1-2 completion if no charm is slotted. */
export const GUIDED_FIRST_CHARMS = ["maktab"] as const satisfies readonly WordId[];

/* ---------- §7D: Lesson map ---------- */

/**
 * The lesson's style, for the Learn path (`guided`: Chapter 1's teach-first lessons · `standard`: the 5-beat
 * loop · `passage`: a mini-passage). Since v0.1.8 every lesson's steps come from its manifest in `src/data/lessons/`.
 */
export type LessonKind = "guided" | "standard" | "passage";

export interface LessonNode {
  id: LessonId;
  order: number;
  chapter: 1 | 2 | 3;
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
  /**
   * A short read-along story (owner-vetted, v0.1.9): its sentences in reading order, each with its plain
   * English. Read one sentence at a time by `read_check` steps and all together by `story_read`. Kept
   * apart from `passage`, so the passage's text and clip keys never change. Each word plays its own clip
   * (a vetted word, a glue word, or a passage word with the same text); a word with none gets a
   * `story_{lessonId}_s{n}_w{m}` clip.
   */
  story?: {
    sentences: ReadonlyArray<{ text: string; english: string }>;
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
    story: {
      sentences: [
        { text: "فَتَحَ الكَاتِب البَاب", english: "The writer opened the door." },
        { text: "هٰذَا البَاب مَفْتُوح", english: "This door is open." },
        { text: "الكَاتِب فِي المَكْتَب", english: "The writer is in the office." },
        { text: "الكِتَاب المَكْتُوب فِي المَكْتَب", english: "The written book is in the office." },
      ],
    },
    inkReward: 40,
  },
  {
    id: "L2-1", order: 5, chapter: 2, kind: "guided",
    title: "Sound of ʿAyn & Scholars",
    summary: "A deep throat sound, a root about knowing, and the word for “and”.",
    approxMinutes: [4, 6],
    focusLetters: ["ع", "ل"], rootFocus: "alm",
    wordIds: ["alima", "alim"],
    gluesIntroduced: ["wa"],
    exercises: ["acoustic_or_cousin", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L2-2", order: 6, chapter: 2, kind: "guided",
    title: "Landmarks & Knowledge",
    summary: "ʿAyn in the middle of a word, and the place and already-done word patterns on the root about knowing.",
    approxMinutes: [4, 6],
    focusPatterns: ["mafal", "mafool"], rootFocus: "alm",
    wordIds: ["malam", "malum"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "root_spotter"],
    cousinSetIds: ["L2-2-alm-1", "L2-2-alm-2"],
    rootSpotterPrepForVault: "2-5",
    inkReward: 25,
  },
  {
    id: "L2-3", order: 7, chapter: 2, kind: "guided",
    title: "Guardians",
    summary: "One new letter, ẓāʼ, and a root about guarding: he guarded, a guardian, and protected.",
    approxMinutes: [4, 6],
    focusLetters: ["ظ"], rootFocus: "hfz",
    wordIds: ["hafiza", "hafiz", "mahfuz"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L2-4", order: 8, chapter: 2, kind: "guided",
    title: "The Lookout",
    summary: "Two new letters, nūn and rāʼ, and a root about looking: he looked, an observer, and a view.",
    approxMinutes: [4, 6],
    focusLetters: ["ن", "ر"], rootFocus: "nzr",
    // L2-4 brief (2026-12-06): three words; old L2-4's مِنْظَار and glue مِنْ are dropped (L2-P needs neither).
    wordIds: ["nazara", "nazir", "manzar"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L2-P", order: 9, chapter: 2, kind: "passage",
    title: "Courtyard Reading II",
    summary: "A short three-sentence scene that brings Chapter 2 together.",
    approxMinutes: [3, 4],
    wordIds: [],
    gluesIntroduced: [],
    exercises: ["phrase_fill"],
    // The old passage stays verbatim (SPEC §7C): its clip keys (البَاب, العَالِم, المَعْلَم …) are shared with
    // other lessons' stories and phrases. Since §12R, L2-P reads its story instead.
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
    // §12R: every token is vetted text (a word, a glue word, or a vetted phrase's الـ form: النَّاظِر, المَعْلَم,
    // الكِتَاب, الكَاتِب), and every word already has a clip. وَ is stored as its own token, as in vetted phrases;
    // the reader shows it joined to the next word (وَالكَاتِب, one clip: `wa_al_katib`).
    story: {
      sentences: [
        { text: "النَّاظِر فِي المَعْلَم", english: "The observer is at the landmark." },
        { text: "الكِتَاب مَحْفُوظ فِي المَعْلَم", english: "The book is protected at the landmark." },
        { text: "فَتَحَ النَّاظِر وَ الكَاتِب الكِتَاب", english: "The observer and the writer opened the book." },
      ],
    },
    inkReward: 60,
  },
  /* ---------- Chapter 3 (2026-12-13 brief; lesson copy awaits the owner's review, TASKS QA-55) ---------- */
  {
    id: "L3-1", order: 10, chapter: 3, kind: "guided",
    title: "The Study Root",
    summary: "Two new letters, dāl and sīn, and a root about studying: he studied, a learner, and a lesson.",
    approxMinutes: [4, 6],
    focusLetters: ["د", "س"], rootFocus: "drs",
    wordIds: ["darasa", "daris", "dars"],
    gluesIntroduced: [],
    exercises: ["join_or_break", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L3-2", order: 11, chapter: 3, kind: "guided",
    title: "The Quiet Ending",
    summary: "A soft a ending seen on some place words and words for women, four new words, and the glue word for “with”.",
    approxMinutes: [4, 6],
    focusLetters: ["ة"], focusPatterns: ["mafal", "faail"], rootFocus: "drs",
    wordIds: ["madrasa", "maktaba", "katiba", "alima_f"],
    gluesIntroduced: ["maa"],
    exercises: ["sound_dot_match", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L3-3", order: 12, chapter: 3, kind: "guided",
    title: "The Gathering Hall",
    summary: "One new letter, jīm, and a root about sitting: he sat, someone sitting, and a hall.",
    approxMinutes: [4, 6],
    focusLetters: ["ج"], rootFocus: "jls",
    wordIds: ["jalasa", "jalis", "majlis"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L3-4", order: 13, chapter: 3, kind: "guided",
    title: "Inside the Door",
    summary: "One new letter, khāʼ, and a root about entering: he entered, inside, and an entrance.",
    approxMinutes: [4, 6],
    focusLetters: ["خ"], rootFocus: "dkhl",
    wordIds: ["dakhala", "dakhil", "madkhal"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "root_spotter"],
    inkReward: 25,
  },
  {
    id: "L3-5", order: 14, chapter: 3, kind: "guided",
    title: "Out Through the Exit",
    summary: "No new letters: a root about leaving, and the glue word for “from”. He left, outside, and an exit.",
    approxMinutes: [4, 6],
    rootFocus: "khrj",
    wordIds: ["kharaja", "kharij", "makhraj"],
    gluesIntroduced: ["min"],
    exercises: ["root_spotter", "phrase_fill"],
    inkReward: 25,
  },
  {
    id: "L3-P", order: 15, chapter: 3, kind: "passage",
    title: "Morning at the Library",
    summary: "A short four-sentence scene that brings Chapter 3 together.",
    approxMinutes: [3, 4],
    wordIds: [],
    gluesIntroduced: [],
    exercises: ["phrase_fill"],
    // The owner's four-sentence scene (2026-12-13 brief). Every token is vetted text: a word, a glue word (مَعَ, مِنَ),
    // or a vetted phrase's الـ form (الدَّارِس, المَكْتَبَة, العَالِمَة, المَجْلِس, الكَاتِب, الكِتَاب). وَ is stored as its
    // own token, as in vetted phrases; the reader shows it joined (وَدَرَسَ, one clip: `wa_darasa`).
    story: {
      sentences: [
        { text: "دَخَلَ الدَّارِس المَكْتَبَة", english: "The learner entered the library." },
        { text: "العَالِمَة فِي المَجْلِس مَعَ الكَاتِب", english: "The scholar is in the hall with the writer." },
        { text: "جَلَسَ الدَّارِس وَ دَرَسَ الكِتَاب", english: "The learner sat and studied the book." },
        { text: "خَرَجَ الدَّارِس مِنَ المَكْتَبَة مَعَ العَالِمَة", english: "The learner left the library with the scholar." },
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

/**
 * A root's home family: its words taught in the chapter where the root first grows (`ك-ت-ب` → its five Chapter 1
 * words). A later chapter can add words to an older family (Chapter 3's مَكْتَبَة, كَاتِبَة); those extend it once
 * learned, but never take away a family the learner already completed. Pure.
 */
export function rootHomeWords(rootId: RootId): readonly WordEntity[] {
  const words = wordsOfRoot(rootId);
  const chapterOf = (w: WordEntity) => LESSONS_BY_ID[w.lessonId]?.chapter ?? 1;
  const home = Math.min(...words.map(chapterOf));
  return words.filter((w) => chapterOf(w) === home);
}

/** Display label without the `L` prefix: `L1-2` → `1-2`. */
export function lessonLabel(id: LessonId): string {
  return id.slice(1);
}
