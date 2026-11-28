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
 * vetted focus / root letters; the notes themselves are English only.
 */
export interface LetterNote {
  /** Letter name in plain transliteration. */
  name: string;
  /** Short sound label used in prompts, e.g. `b`. */
  latin: string;
  sound: string;
  shape: string;
}

export const LETTER_NOTES: Readonly<Record<string, LetterNote>> = {
  "ب": { name: "bāʼ", latin: "b", sound: "b, as in “bed”.", shape: "A boat-shaped base with one dot below." },
  "ا": { name: "alif", latin: "ā", sound: "A long “ā”, as in “father”.", shape: "One tall stroke. It never joins the letter after it." },
  "ك": { name: "kāf", latin: "k", sound: "k, as in “kite”.", shape: "A tall slanted stroke. Its shape tightens when it joins, but the tall top stays." },
  "ت": { name: "tāʼ", latin: "t", sound: "t, as in “ten”.", shape: "The same boat-shaped base as ب, with two dots above." },
  "م": { name: "mīm", latin: "m", sound: "m, as in “map”.", shape: "A small round loop." },
  "و": { name: "wāw", latin: "w", sound: "w, as in “wood” — or a long “ū” after a damma.", shape: "A small loop with a tail. It never joins the letter after it." },
  "ف": { name: "fāʼ", latin: "f", sound: "f, as in “fan”.", shape: "A small loop with one dot above." },
  "ح": { name: "ḥāʼ", latin: "ḥ", sound: "A breathy “h” from deep in the throat, like fogging a mirror.", shape: "A cup shape with no dots." },
  "ه": { name: "hāʼ", latin: "h", sound: "A light English “h”, as in “hat”.", shape: "A small rounded shape." },
  "ع": { name: "ʿayn", latin: "ʿ", sound: "A deep throat sound with no English match: tighten your throat and say “ah”.", shape: "A small open hook with no dots." },
  "ل": { name: "lām", latin: "l", sound: "l, as in “lamp”.", shape: "A tall stroke with a curve at the bottom." },
  "ظ": { name: "ẓāʼ", latin: "ẓ", sound: "A heavy “th”, as in “this”, said with a full mouth.", shape: "A loop with a tall stroke and one dot above." },
  "ن": { name: "nūn", latin: "n", sound: "n, as in “net”.", shape: "One dot above. In the middle of a word it shares the boat-shaped base." },
  "ر": { name: "rāʼ", latin: "r", sound: "A quick tapped “r”.", shape: "A small downward curve. It never joins the letter after it." },
  // Dot-family siblings shown on Dot-Placer cards (never quizzed as targets).
  "ث": { name: "thāʼ", latin: "th", sound: "th, as in “think”.", shape: "The boat-shaped base with three dots above." },
  "ج": { name: "jīm", latin: "j", sound: "j, as in “jam”.", shape: "The cup shape with one dot below." },
  "خ": { name: "khāʼ", latin: "kh", sound: "A rough “kh”, like the end of Scottish “loch”.", shape: "The cup shape with one dot above." },
  "غ": { name: "ghayn", latin: "gh", sound: "A gargled “gh”, like a French “r”.", shape: "The ʿayn hook with one dot above." },
};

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

/** M1 guided Vault 1-1 charm (SPEC §4): auto-slotted on first L1-1 completion if no charm is slotted. */
export const GUIDED_FIRST_CHARMS = ["maktab"] as const satisfies readonly WordId[];

/* ---------- §7D: Lesson map ---------- */

export type LessonKind = "onboarding" | "standard" | "passage";

/** `L1-1` paced arc (SPEC §10A): teach letters → touch dots / joins → build words → root → forge. */
export type OnboardingStep =
  | { kind: "build_words"; letters: readonly string[]; wordIds: readonly WordId[] }
  | { kind: "root_reveal"; rootId: RootId; wordIds: readonly WordId[] }
  | { kind: "forge"; wordIds: readonly WordId[] }
  | { kind: "phrase_and_blind_audio"; phraseWordIds: readonly WordId[]; wordIds: readonly WordId[] };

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
    summary: "Meet five friendly letters, build five real words, and reveal your first root.",
    approxMinutes: [5, 8],
    focusLetters: ["ب", "ت", "ك", "م", "ا"], focusHarakat: ["fatha", "kasra"], rootFocus: "ktb",
    wordIds: ["bab", "kataba", "kitab", "katib", "maktab"],
    gluesIntroduced: [],
    exercises: ["sound_dot_match", "join_or_break", "morph_craft", "phrase_fill"],
    onboardingArc: [
      { kind: "build_words", letters: ["ب", "ا"], wordIds: ["bab"] },
      { kind: "build_words", letters: ["ك", "ت"], wordIds: ["kataba", "kitab"] },
      { kind: "root_reveal", rootId: "ktb", wordIds: ["kataba", "kitab"] },
      { kind: "forge", wordIds: ["katib", "maktab"] },
      { kind: "phrase_and_blind_audio", phraseWordIds: ["katib", "kitab"], wordIds: ["bab", "kataba", "kitab", "katib", "maktab"] },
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
    exercises: ["join_or_break", "morph_craft", "acoustic_or_cousin", "phrase_fill"],
    cousinSetIds: ["L1-2-ktb"],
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
    exercises: ["sound_dot_match", "acoustic_or_cousin", "morph_craft", "phrase_fill"],
    acousticDuel: "duel1",
    inkReward: 25,
  },
  {
    id: "L1-4", order: 4, chapter: 1, kind: "standard",
    title: "Tools & Boss Locks",
    summary: "The Tool word shape, and spotting root letters to break a Boss Lock.",
    approxMinutes: [2.5, 3.5],
    focusPatterns: ["mifaal"], rootFocus: "fth",
    wordIds: ["miftah", "maftuh"],
    gluesIntroduced: [],
    exercises: ["morph_craft", "root_spotter", "phrase_fill"],
    rootSpotterPrepForVault: "1-5",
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
    exercises: ["sound_dot_match", "acoustic_or_cousin", "morph_craft", "phrase_fill"],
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
    cousinSetIds: ["L2-2-alm-1", "L2-2-alm-2"],
    rootSpotterPrepForVault: "2-5",
    inkReward: 25,
  },
  {
    id: "L2-3", order: 8, chapter: 2, kind: "standard",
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
