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
  /** Tiles auto-deployed on a pass: Unit, Front Row Place, Ward. */
  autoDeploy: { unitId: "katib", frontTerrainId: "maktab", wardId: "maktub" } as const satisfies Record<string, WordId>,
  inkReward: 60,
  setsMilestone: 2,
} as const;

/**
 * SPEC §5 `sound_dot_match`: letters that share one base shape and differ only by their dots.
 * Copied verbatim from SPEC.md (`ب ت ث`).
 */
export const DOT_FAMILIES: readonly (readonly string[])[] = [["ب", "ت", "ث"]];

/** M1 guided Stage 1-1 squad (SPEC §4): auto-deployed on first L1-1 completion if the board is empty. */
export const GUIDED_FIRST_SQUAD = { unitId: "katib", frontTerrainId: "maktab" } as const satisfies Record<string, WordId>;

/* ---------- §7D: Lesson map ---------- */

export type LessonKind = "onboarding" | "standard" | "passage";

export type OnboardingStep =
  | { kind: "letters_and_first_word"; letters: readonly string[]; wordIds: readonly WordId[] }
  | { kind: "first_words"; wordIds: readonly WordId[] }
  | { kind: "root_reveal"; rootId: RootId }
  | { kind: "forge"; wordIds: readonly WordId[] }
  | { kind: "phrase_and_blind_audio"; wordIds: readonly WordId[] };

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
  /** Root Spotter prep for a Boss Lock-Break stage. */
  rootSpotterPrepForStage?: "1-5" | "2-5";
  onboardingArc?: readonly OnboardingStep[];
  /**
   * Mini-passage. `phraseTapWordIds` names the vetted words whose own context phrases are used for
   * the phrase taps (each of those phrases, or its target word, appears in the passage).
   */
  passage?: { text: string; phraseTaps: number; phraseTapWordIds: readonly WordId[] };
  /** First-completion Ink (§6 Lesson Ink). */
  inkReward: number;
}

export const LESSON_REPLAY_INK = 10;

export const LESSONS: readonly LessonNode[] = [
  {
    id: "L1-1", order: 1, chapter: 1, kind: "onboarding",
    title: "First Words & First Root",
    summary: "Five friendly letters, five real words, and your first root reveal.",
    approxMinutes: [5, 8],
    focusLetters: ["ب", "ت", "ك", "م", "ا"], focusHarakat: ["fatha", "kasra"], rootFocus: "ktb",
    wordIds: ["bab", "kataba", "kitab", "katib", "maktab"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "join_or_break", "morph_craft", "phrase_fill"],
    onboardingArc: [
      { kind: "letters_and_first_word", letters: ["ب", "ت", "ك", "م", "ا"], wordIds: ["bab"] },
      { kind: "first_words", wordIds: ["kataba", "kitab"] },
      { kind: "root_reveal", rootId: "ktb" },
      { kind: "forge", wordIds: ["katib", "maktab"] },
      { kind: "phrase_and_blind_audio", wordIds: ["bab", "kataba", "kitab", "katib", "maktab"] },
    ],
    inkReward: 25,
  },
  {
    id: "L1-2", order: 2, chapter: 1, kind: "standard",
    title: "Wards & Everyday Glue",
    summary: "A long “oo” vowel, the State word shape, and the little words that hold phrases together.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["و"], focusHarakat: ["damma"], focusPatterns: ["mafool"], rootFocus: "ktb",
    wordIds: ["maktub"],
    gluesIntroduced: ["fi", "ala", "hatha"], introducesDefinitePrefix: true,
    exercises: ["morph_craft", "acoustic_or_cousin", "phrase_fill"],
    cousinSetIds: ["L1-2-ktb-mafool"],
    inkReward: 25,
  },
  {
    id: "L1-3", order: 3, chapter: 1, kind: "standard",
    title: "Opening Doors",
    summary: "A new root about opening, and your first listening duel.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["ف", "ح"], rootFocus: "fth",
    wordIds: ["fataha", "fatih"],
    gluesIntroduced: [],
    exercises: ["acoustic_or_cousin", "morph_craft", "phrase_fill"],
    acousticDuel: "duel1",
    inkReward: 25,
  },
  {
    id: "L1-4", order: 4, chapter: 1, kind: "standard",
    title: "Tools & Boss Seals",
    summary: "The Tool word shape, and spotting root letters to break a Boss Seal.",
    approxMinutes: [2.5, 3.5],
    focusPatterns: ["mifaal"], rootFocus: "fth",
    wordIds: ["miftah", "maftuh"],
    gluesIntroduced: [],
    exercises: ["morph_craft", "root_spotter", "phrase_fill"],
    rootSpotterPrepForStage: "1-5",
    inkReward: 25,
  },
  {
    id: "L1-P", order: 5, chapter: 1, kind: "passage",
    title: "Courtyard Reading I",
    summary: "Read your first short passage and echo it aloud.",
    approxMinutes: [2, 3],
    wordIds: [],
    gluesIntroduced: [],
    exercises: ["phrase_fill"],
    passage: { text: "هٰذَا بَاب المَكْتَب. الكَاتِب فِي المَكْتَب. الكِتَاب عَلَى المَكْتَب.", phraseTaps: 2, phraseTapWordIds: ["bab", "katib"] },
    inkReward: 40,
  },
  {
    id: "L2-1", order: 6, chapter: 2, kind: "standard",
    title: "Sound of ʿAyn & Scholars",
    summary: "A deep throat sound, a root about knowing, and the word for “and”.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["ع", "ل"], rootFocus: "alm",
    wordIds: ["alima", "alim"],
    gluesIntroduced: ["wa"],
    exercises: ["acoustic_or_cousin", "morph_craft", "phrase_fill"],
    acousticDuel: "duel2",
    inkReward: 25,
  },
  {
    id: "L2-2", order: 7, chapter: 2, kind: "standard",
    title: "Landmarks & Knowledge",
    summary: "Place and State shapes side by side, and telling true cousins from look-alikes.",
    approxMinutes: [2.5, 3.5],
    focusPatterns: ["mafal", "mafool"], rootFocus: "alm",
    wordIds: ["malam", "malum"],
    gluesIntroduced: [],
    exercises: ["morph_craft", "acoustic_or_cousin", "root_spotter"],
    cousinSetIds: ["L2-2-alm-mafool", "L2-2-alm-mafal"],
    rootSpotterPrepForStage: "2-5",
    inkReward: 25,
  },
  {
    id: "L2-3", order: 8, chapter: 2, kind: "standard",
    title: "Guardians",
    summary: "A root about guarding, and how a Tank and a Shield work together.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["ظ"], rootFocus: "hfz",
    wordIds: ["hafiza", "hafiz", "mahfuz"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "morph_craft", "phrase_fill"],
    inkReward: 25,
  },
  {
    id: "L2-4", order: 9, chapter: 2, kind: "standard",
    title: "The Lookout",
    summary: "A root about watching, a letter that never joins forward, and a second Tool.",
    approxMinutes: [2.5, 3.5],
    focusLetters: ["ن", "ر"], rootFocus: "nzr",
    wordIds: ["nazara", "nazir", "minzar", "manzar"],
    gluesIntroduced: ["min"],
    exercises: ["join_or_break", "morph_craft", "root_spotter", "phrase_fill"],
    inkReward: 25,
  },
  {
    id: "L2-P", order: 10, chapter: 2, kind: "passage",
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
