/**
 * Vetted MVP lexicon — copied verbatim from SPEC.md §7A–§7C (Chapter 3's roots, words and phrases since the
 * 2026-12-13 brief; its drafted phrases await the owner's sign-off, TASKS QA-54). NEVER invent or edit Arabic here.
 * scripts/test-sprint1-engines.ts re-parses SPEC.md and fails on any drift.
 */
import { stripHarakat } from "@/engine/arabicUtils";
import type {
  AcousticDuel,
  AcousticDuelId,
  PatternRole,
  CousinFoilSet,
  EarContrastLetter,
  EarContrastPair,
  GlueId,
  GlueWord,
  PatternId,
  RootEntity,
  RootId,
  WordEntity,
  WordId,
} from "./types";

/* ---------- §7A: 9 Regular Roots (5 in Chapters 1–2, 4 in Chapter 3) ---------- */

export const ROOTS: Readonly<Record<RootId, RootEntity>> = {
  ktb: { id: "ktb", letters: ["ك", "ت", "ب"], core: "Write", archetype: "DPS" },
  fth: { id: "fth", letters: ["ف", "ت", "ح"], core: "Open", archetype: "Breaker" },
  alm: { id: "alm", letters: ["ع", "ل", "م"], core: "Know", archetype: "Support" },
  hfz: { id: "hfz", letters: ["ح", "ف", "ظ"], core: "Guard", archetype: "Tank" },
  nzr: { id: "nzr", letters: ["ن", "ظ", "ر"], core: "Watch", archetype: "Scout" },
  drs: { id: "drs", letters: ["د", "ر", "س"], core: "Study", archetype: "Support" },
  jls: { id: "jls", letters: ["ج", "ل", "س"], core: "Sit", archetype: "Tank" },
  dkhl: { id: "dkhl", letters: ["د", "خ", "ل"], core: "Enter", archetype: "Breaker" },
  khrj: { id: "khrj", letters: ["خ", "ر", "ج"], core: "Leave", archetype: "Scout" },
};

export const ROOT_IDS: readonly RootId[] = ["ktb", "fth", "alm", "hfz", "nzr", "drs", "jls", "dkhl", "khrj"];

/* ---------- Pattern names & UI terms (SPEC §4 terminology table) ---------- */

export const PATTERNS: Readonly<Record<PatternId, string>> = {
  faail: "فَاعِل",
  mifaal: "مِفْعَال",
  mafal: "مَفْعَل",
  mafool: "مَفْعُول",
};

export const PATTERN_FOR_ROLE: Readonly<Record<PatternRole, PatternId>> = {
  unit: "faail",
  tool: "mifaal",
  place: "mafal",
  ward: "mafool",
};

/** Arabic UI terms used by Tier 2 / Tier 3 labels (SPEC §4). */
export const TERMS = {
  root: "الجذر",
  pattern: "الوزن",
  review: "مُرَاجَعَة",
} as const;

type WordInput = Omit<WordEntity, "phraseUnvoweled">;

/** Derives the 3★ phrase from the vetted 1★ phrase; nothing else is computed. */
function defineWord(input: WordInput): WordEntity {
  return { ...input, phraseUnvoweled: stripHarakat(input.phraseVoweled) };
}

/* ---------- §7B: 37 Vetted Core Words (21 in Chapters 1–2, 16 in Chapter 3) ---------- */

const WORD_LIST: readonly WordEntity[] = [
  defineWord({
    id: "bab", rootId: null, role: "noun",
    voweled: "بَاب", partial: "باب", unvoweled: "باب", english: "Door",
    ttsOverride: "بَاب",
    phraseVoweled: "هٰذَا بَاب المَكْتَب", phrasePartial: "هذا باب المكتب", phraseTargetIndex: 1,
    phraseEnglish: "This is the office door",
    craftInkCost: null, lessonId: "L1-1",
  }),
  defineWord({
    id: "kataba", rootId: "ktb", role: "verb",
    voweled: "كَتَبَ", partial: "كَتَب", unvoweled: "كتب", english: "He wrote",
    ttsOverride: "كَتَبَ",
    phraseVoweled: "كَتَبَ الكَاتِب الكِتَاب", phrasePartial: "كَتَب الكاتب الكتاب", phraseTargetIndex: 0,
    phraseEnglish: "The writer wrote the book",
    craftInkCost: null, lessonId: "L1-1",
  }),
  defineWord({
    id: "kitab", rootId: "ktb", role: "noun",
    voweled: "كِتَاب", partial: "كِتاب", unvoweled: "كتاب", english: "Book",
    ttsOverride: "كِتَاب",
    phraseVoweled: "الكِتَاب عَلَى المَكْتَب", phrasePartial: "الكِتاب على المكتب", phraseTargetIndex: 0,
    phraseEnglish: "The book is on the desk",
    craftInkCost: null, lessonId: "L1-1",
  }),
  defineWord({
    id: "katib", rootId: "ktb", role: "unit", pattern: "faail",
    voweled: "كَاتِب", partial: "كاتِب", unvoweled: "كاتب", english: "Writer",
    ttsOverride: "كَاتِب",
    phraseVoweled: "الكَاتِب فِي المَكْتَب", phrasePartial: "الكاتِب في المكتب", phraseTargetIndex: 0,
    phraseEnglish: "The writer is in the office",
    craftInkCost: null, lessonId: "L1-2",
  }),
  defineWord({
    id: "maktab", rootId: "ktb", role: "place", pattern: "mafal",
    voweled: "مَكْتَب", partial: "مَكتَب", unvoweled: "مكتب", english: "Desk / Office",
    ttsOverride: "مَكْتَب",
    phraseVoweled: "هٰذَا مَكْتَب الكَاتِب", phrasePartial: "هذا مَكتَب الكاتب", phraseTargetIndex: 1,
    phraseEnglish: "This is the writer's desk",
    craftInkCost: null, lessonId: "L1-2",
  }),
  defineWord({
    id: "maktub", rootId: "ktb", role: "ward", pattern: "mafool",
    voweled: "مَكْتُوب", partial: "مَكتُوب", unvoweled: "مكتوب", english: "Written / Letter",
    ttsOverride: "مَكْتُوب",
    phraseVoweled: "هٰذَا كِتَاب مَكْتُوب", phrasePartial: "هذا كتاب مَكتُوب", phraseTargetIndex: 2,
    phraseEnglish: "This is a written book",
    craftInkCost: 45, lessonId: "L1-2",
  }),
  defineWord({
    id: "fataha", rootId: "fth", role: "verb",
    voweled: "فَتَحَ", partial: "فَتَح", unvoweled: "فتح", english: "He opened",
    ttsOverride: "فَتَحَ",
    phraseVoweled: "فَتَحَ الكَاتِب البَاب", phrasePartial: "فَتَح الكاتب الباب", phraseTargetIndex: 0,
    phraseEnglish: "The writer opened the door",
    craftInkCost: null, lessonId: "L1-3",
  }),
  defineWord({
    id: "fatih", rootId: "fth", role: "unit", pattern: "faail",
    voweled: "فَاتِح", partial: "فاتِح", unvoweled: "فاتح", english: "Opener",
    ttsOverride: "فَاتِح",
    phraseVoweled: "هٰذَا فَاتِح البَاب", phrasePartial: "هذا فاتِح الباب", phraseTargetIndex: 1,
    phraseEnglish: "This is the door opener",
    craftInkCost: null, lessonId: "L1-3",
  }),
  defineWord({
    id: "miftah", rootId: "fth", role: "tool", pattern: "mifaal",
    voweled: "مِفْتَاح", partial: "مِفتاح", unvoweled: "مفتاح", english: "Key",
    ttsOverride: "مِفْتَاح",
    phraseVoweled: "هٰذَا مِفْتَاح البَاب", phrasePartial: "هذا مِفتاح الباب", phraseTargetIndex: 1,
    phraseEnglish: "This is the door key",
    craftInkCost: 55, lessonId: "L1-3",
  }),
  defineWord({
    id: "maftuh", rootId: "fth", role: "ward", pattern: "mafool",
    voweled: "مَفْتُوح", partial: "مَفتُوح", unvoweled: "مفتوح", english: "Open / Unlocked",
    ttsOverride: "مَفْتُوح",
    phraseVoweled: "البَاب مَفْتُوح", phrasePartial: "الباب مَفتُوح", phraseTargetIndex: 1,
    phraseEnglish: "The door is open",
    craftInkCost: 55, lessonId: "L1-3",
  }),
  defineWord({
    id: "alima", rootId: "alm", role: "verb",
    voweled: "عَلِمَ", partial: "عَلِم", unvoweled: "علم", english: "He knew",
    ttsOverride: "عَلِمَ",
    phraseVoweled: "عَلِمَ العَالِم وَ الكَاتِب", phrasePartial: "عَلِم العالم و الكاتب", phraseTargetIndex: 0,
    phraseEnglish: "The scholar and writer knew",
    craftInkCost: null, lessonId: "L2-1",
  }),
  defineWord({
    id: "alim", rootId: "alm", role: "unit", pattern: "faail",
    voweled: "عَالِم", partial: "عالِم", unvoweled: "عالم", english: "Scholar",
    ttsOverride: "عَالِم",
    phraseVoweled: "العَالِم فِي المَكْتَب", phrasePartial: "العالِم في المكتب", phraseTargetIndex: 0,
    phraseEnglish: "The scholar is in the office",
    craftInkCost: null, lessonId: "L2-1",
  }),
  defineWord({
    id: "malam", rootId: "alm", role: "place", pattern: "mafal",
    voweled: "مَعْلَم", partial: "مَعلَم", unvoweled: "معلم", english: "Landmark",
    ttsOverride: "مَعْلَم",
    phraseVoweled: "هٰذَا مَعْلَم مَعْلُوم", phrasePartial: "هذا مَعلَم معلوم", phraseTargetIndex: 1,
    phraseEnglish: "This is a known landmark",
    craftInkCost: 60, lessonId: "L2-2",
  }),
  defineWord({
    id: "malum", rootId: "alm", role: "ward", pattern: "mafool",
    voweled: "مَعْلُوم", partial: "مَعلُوم", unvoweled: "معلوم", english: "Known",
    ttsOverride: "مَعْلُوم",
    phraseVoweled: "هٰذَا الكِتَاب مَعْلُوم", phrasePartial: "هذا الكتاب مَعلُوم", phraseTargetIndex: 2,
    phraseEnglish: "This book is known",
    craftInkCost: 60, lessonId: "L2-2",
  }),
  defineWord({
    id: "hafiza", rootId: "hfz", role: "verb",
    voweled: "حَفِظَ", partial: "حَفِظ", unvoweled: "حفظ", english: "He guarded",
    ttsOverride: "حَفِظَ",
    phraseVoweled: "حَفِظَ الحَافِظ البَاب", phrasePartial: "حَفِظ الحافظ الباب", phraseTargetIndex: 0,
    phraseEnglish: "The guardian guarded the door",
    craftInkCost: null, lessonId: "L2-3",
  }),
  defineWord({
    id: "hafiz", rootId: "hfz", role: "unit", pattern: "faail",
    voweled: "حَافِظ", partial: "حافِظ", unvoweled: "حافظ", english: "Guardian",
    ttsOverride: "حَافِظ",
    phraseVoweled: "الحَافِظ فِي المَعْلَم", phrasePartial: "الحافِظ في المعلم", phraseTargetIndex: 0,
    phraseEnglish: "The guardian is at the landmark",
    craftInkCost: null, lessonId: "L2-3",
  }),
  defineWord({
    id: "mahfuz", rootId: "hfz", role: "ward", pattern: "mafool",
    voweled: "مَحْفُوظ", partial: "مَحفُوظ", unvoweled: "محفوظ", english: "Protected",
    ttsOverride: "مَحْفُوظ",
    phraseVoweled: "الكِتَاب مَحْفُوظ فِي المَكْتَب", phrasePartial: "الكتاب مَحفُوظ في المكتب", phraseTargetIndex: 1,
    phraseEnglish: "The book is protected in the office",
    craftInkCost: null, lessonId: "L2-3",
  }),
  defineWord({
    id: "nazara", rootId: "nzr", role: "verb",
    voweled: "نَظَرَ", partial: "نَظَر", unvoweled: "نظر", english: "He looked",
    ttsOverride: "نَظَرَ",
    phraseVoweled: "نَظَرَ النَّاظِر مِنَ البَاب", phrasePartial: "نَظَر الناظر من الباب", phraseTargetIndex: 0,
    phraseEnglish: "The watcher looked from the door",
    craftInkCost: null, lessonId: "L2-4",
  }),
  defineWord({
    id: "nazir", rootId: "nzr", role: "unit", pattern: "faail",
    voweled: "نَاظِر", partial: "ناظِر", unvoweled: "ناظر", english: "Watcher",
    ttsOverride: "نَاظِر",
    phraseVoweled: "النَّاظِر فِي المَنْظَر", phrasePartial: "الناظِر في المنظر", phraseTargetIndex: 0,
    phraseEnglish: "The watcher is at the lookout",
    craftInkCost: null, lessonId: "L2-4",
  }),
  defineWord({
    id: "minzar", rootId: "nzr", role: "tool", pattern: "mifaal",
    voweled: "مِنْظَار", partial: "مِنظار", unvoweled: "منظار", english: "Lens / Spyglass",
    ttsOverride: "مِنْظَار",
    phraseVoweled: "هٰذَا مِنْظَار النَّاظِر", phrasePartial: "هذا مِنظار الناظر", phraseTargetIndex: 1,
    phraseEnglish: "This is the watcher's spyglass",
    craftInkCost: null, lessonId: "L2-4",
  }),
  defineWord({
    id: "manzar", rootId: "nzr", role: "place", pattern: "mafal",
    voweled: "مَنْظَر", partial: "مَنظَر", unvoweled: "منظر", english: "View",
    ttsOverride: "مَنْظَر",
    phraseVoweled: "هٰذَا مَنْظَر مَعْلُوم", phrasePartial: "هذا مَنظَر معلوم", phraseTargetIndex: 1,
    phraseEnglish: "This is a known view",
    craftInkCost: null, lessonId: "L2-4",
  }),
  /* Chapter 3 (2026-12-13 brief): the words and meanings are the owner's; each context phrase is composed only
   * from vetted words, glue words and الـ forms (drafted for sign-off, TASKS QA-54), and every token plays a clip. */
  defineWord({
    id: "darasa", rootId: "drs", role: "verb",
    voweled: "دَرَسَ", partial: "دَرَس", unvoweled: "درس", english: "He studied",
    ttsOverride: "دَرَسَ",
    phraseVoweled: "دَرَسَ الدَّارِس الكِتَاب", phrasePartial: "دَرَس الدارس الكتاب", phraseTargetIndex: 0,
    phraseEnglish: "The learner studied the book",
    craftInkCost: null, lessonId: "L3-1",
  }),
  defineWord({
    id: "daris", rootId: "drs", role: "unit", pattern: "faail",
    voweled: "دَارِس", partial: "دارِس", unvoweled: "دارس", english: "Learner",
    ttsOverride: "دَارِس",
    phraseVoweled: "الدَّارِس فِي المَكْتَب", phrasePartial: "الدارِس في المكتب", phraseTargetIndex: 0,
    phraseEnglish: "The learner is in the office",
    craftInkCost: null, lessonId: "L3-1",
  }),
  defineWord({
    id: "dars", rootId: "drs", role: "noun",
    voweled: "دَرْس", partial: "دَرس", unvoweled: "درس", english: "Lesson",
    ttsOverride: "دَرْس",
    phraseVoweled: "دَرَسَ الدَّارِس الدَّرْس", phrasePartial: "درس الدارس الدَرس", phraseTargetIndex: 2,
    phraseEnglish: "The learner studied the lesson",
    craftInkCost: null, lessonId: "L3-1",
  }),
  defineWord({
    id: "madrasa", rootId: "drs", role: "place", pattern: "mafal",
    voweled: "مَدْرَسَة", partial: "مَدرَسَة", unvoweled: "مدرسة", english: "School",
    ttsOverride: "مَدْرَسَة",
    phraseVoweled: "الدَّارِس فِي المَدْرَسَة", phrasePartial: "الدارس في المَدرَسَة", phraseTargetIndex: 2,
    phraseEnglish: "The learner is at the school",
    craftInkCost: null, lessonId: "L3-2",
  }),
  defineWord({
    id: "maktaba", rootId: "ktb", role: "place", pattern: "mafal",
    voweled: "مَكْتَبَة", partial: "مَكتَبَة", unvoweled: "مكتبة", english: "Library",
    ttsOverride: "مَكْتَبَة",
    phraseVoweled: "الكِتَاب فِي المَكْتَبَة", phrasePartial: "الكتاب في المَكتَبَة", phraseTargetIndex: 2,
    phraseEnglish: "The book is in the library",
    craftInkCost: null, lessonId: "L3-2",
  }),
  defineWord({
    id: "katiba", rootId: "ktb", role: "unit", pattern: "faail",
    voweled: "كَاتِبَة", partial: "كاتِبَة", unvoweled: "كاتبة", english: "Female writer",
    ttsOverride: "كَاتِبَة",
    phraseVoweled: "العَالِمَة كَاتِبَة", phrasePartial: "العالمة كاتِبَة", phraseTargetIndex: 1,
    phraseEnglish: "The scholar is a writer",
    craftInkCost: null, lessonId: "L3-2",
  }),
  defineWord({
    id: "alima_f", rootId: "alm", role: "unit", pattern: "faail",
    voweled: "عَالِمَة", partial: "عالِمَة", unvoweled: "عالمة", english: "Female scholar",
    ttsOverride: "عَالِمَة",
    phraseVoweled: "العَالِمَة مَعَ الكَاتِب", phrasePartial: "العالِمَة مع الكاتب", phraseTargetIndex: 0,
    phraseEnglish: "The scholar is with the writer",
    craftInkCost: null, lessonId: "L3-2",
  }),
  defineWord({
    id: "jalasa", rootId: "jls", role: "verb",
    voweled: "جَلَسَ", partial: "جَلَس", unvoweled: "جلس", english: "He sat",
    ttsOverride: "جَلَسَ",
    phraseVoweled: "جَلَسَ الدَّارِس وَ دَرَسَ الكِتَاب", phrasePartial: "جَلَس الدارس و درس الكتاب", phraseTargetIndex: 0,
    phraseEnglish: "The learner sat and studied the book",
    craftInkCost: null, lessonId: "L3-3",
  }),
  defineWord({
    id: "jalis", rootId: "jls", role: "unit", pattern: "faail",
    voweled: "جَالِس", partial: "جالِس", unvoweled: "جالس", english: "Someone sitting",
    ttsOverride: "جَالِس",
    phraseVoweled: "الكَاتِب جَالِس فِي المَجْلِس", phrasePartial: "الكاتب جالِس في المجلس", phraseTargetIndex: 1,
    phraseEnglish: "The writer is seated in the lounge",
    craftInkCost: null, lessonId: "L3-3",
  }),
  defineWord({
    id: "majlis", rootId: "jls", role: "place", pattern: "mafal",
    voweled: "مَجْلِس", partial: "مَجلِس", unvoweled: "مجلس", english: "Lounge",
    ttsOverride: "مَجْلِس",
    phraseVoweled: "العَالِمَة فِي المَجْلِس مَعَ الكَاتِب", phrasePartial: "العالمة في المَجلِس مع الكاتب", phraseTargetIndex: 2,
    phraseEnglish: "The scholar is in the lounge with the writer",
    craftInkCost: null, lessonId: "L3-3",
  }),
  defineWord({
    id: "dakhala", rootId: "dkhl", role: "verb",
    voweled: "دَخَلَ", partial: "دَخَل", unvoweled: "دخل", english: "He entered",
    ttsOverride: "دَخَلَ",
    phraseVoweled: "دَخَلَ الدَّارِس المَكْتَبَة", phrasePartial: "دَخَل الدارس المكتبة", phraseTargetIndex: 0,
    phraseEnglish: "The learner entered the library",
    craftInkCost: null, lessonId: "L3-4",
  }),
  defineWord({
    id: "dakhil", rootId: "dkhl", role: "unit", pattern: "faail",
    voweled: "دَاخِل", partial: "داخِل", unvoweled: "داخل", english: "Someone going in / inside",
    ttsOverride: "دَاخِل",
    phraseVoweled: "الكِتَاب دَاخِل المَكْتَب", phrasePartial: "الكتاب داخِل المكتب", phraseTargetIndex: 1,
    phraseEnglish: "The book is inside the office",
    craftInkCost: null, lessonId: "L3-4",
  }),
  defineWord({
    id: "madkhal", rootId: "dkhl", role: "place", pattern: "mafal",
    voweled: "مَدْخَل", partial: "مَدخَل", unvoweled: "مدخل", english: "Entrance",
    ttsOverride: "مَدْخَل",
    phraseVoweled: "الدَّارِس فِي مَدْخَل المَكْتَبَة", phrasePartial: "الدارس في مَدخَل المكتبة", phraseTargetIndex: 2,
    phraseEnglish: "The learner is at the library entrance",
    craftInkCost: null, lessonId: "L3-4",
  }),
  defineWord({
    id: "kharaja", rootId: "khrj", role: "verb",
    voweled: "خَرَجَ", partial: "خَرَج", unvoweled: "خرج", english: "He left",
    ttsOverride: "خَرَجَ",
    phraseVoweled: "خَرَجَ الدَّارِس مِنَ المَكْتَبَة مَعَ العَالِمَة", phrasePartial: "خَرَج الدارس من المكتبة مع العالمة", phraseTargetIndex: 0,
    phraseEnglish: "The learner left the library with the scholar",
    craftInkCost: null, lessonId: "L3-5",
  }),
  defineWord({
    id: "kharij", rootId: "khrj", role: "unit", pattern: "faail",
    voweled: "خَارِج", partial: "خارِج", unvoweled: "خارج", english: "Leaving / outside",
    ttsOverride: "خَارِج",
    phraseVoweled: "الدَّارِس خَارِج المَدْرَسَة", phrasePartial: "الدارس خارِج المدرسة", phraseTargetIndex: 1,
    phraseEnglish: "The learner is outside the school",
    craftInkCost: null, lessonId: "L3-5",
  }),
  defineWord({
    id: "makhraj", rootId: "khrj", role: "place", pattern: "mafal",
    voweled: "مَخْرَج", partial: "مَخرَج", unvoweled: "مخرج", english: "Exit",
    ttsOverride: "مَخْرَج",
    phraseVoweled: "خَرَجَ الدَّارِس مِنْ مَخْرَج المَكْتَبَة", phrasePartial: "خرج الدارس من مَخرَج المكتبة", phraseTargetIndex: 3,
    phraseEnglish: "The learner left by the library exit",
    craftInkCost: null, lessonId: "L3-5",
  }),
];

export const WORD_IDS: readonly WordId[] = WORD_LIST.map((w) => w.id);

export const WORDS: Readonly<Record<WordId, WordEntity>> = Object.fromEntries(
  WORD_LIST.map((w) => [w.id, w]),
) as Record<WordId, WordEntity>;

export function getWord(id: WordId): WordEntity {
  return WORDS[id];
}

export function isPatternRole(role: WordEntity["role"]): role is PatternRole {
  return role === "unit" || role === "tool" || role === "place" || role === "ward";
}

/** The derived pattern words (14 in Chapters 1–2, 11 in Chapter 3). The parked Vault's charms stay the 9 in `CHARMS`. */
export const PATTERN_WORD_IDS: readonly WordId[] = WORD_LIST.filter((w) => isPatternRole(w.role)).map((w) => w.id);

/** The Foundational Words (verb / noun): 7 in Chapters 1–2, 5 in Chapter 3. */
export const FOUNDATIONAL_IDS: readonly WordId[] = WORD_LIST.filter((w) => !isPatternRole(w.role)).map((w) => w.id);

export function wordsOfRoot(rootId: RootId): readonly WordEntity[] {
  return WORD_LIST.filter((w) => w.rootId === rootId);
}

/* ---------- §7C: Glue Words ---------- */

export const GLUE_WORDS: Readonly<Record<GlueId, GlueWord>> = {
  fi: { id: "fi", text: "فِي", english: "in", lessonId: "L1-2", senses: ["in", "at"] },
  // Taught in L3-5 (the L2-4 brief dropped it). Before الـ it is written مِنَ, with its own clip (`glue_mina`).
  min: { id: "min", text: "مِنْ", english: "from", lessonId: "L3-5", variants: ["مِنَ"], variantClips: ["mina"] },
  ala: { id: "ala", text: "عَلَى", english: "on", lessonId: "L1-P" },
  hatha: { id: "hatha", text: "هٰذَا", english: "this", lessonId: "L1-P" },
  wa: { id: "wa", text: "وَ", english: "and", lessonId: "L2-1" },
  maa: { id: "maa", text: "مَعَ", english: "with", lessonId: "L3-2" },
};

export const GLUE_IDS: readonly GlueId[] = ["fi", "min", "ala", "hatha", "wa", "maa"];

/** A glue word's English as one phrase uses it: the first of its `senses` the phrase's English has as a whole word. */
export function glueGloss(id: GlueId, phraseEnglish?: string): string {
  const glue = GLUE_WORDS[id];
  const words = new Set((phraseEnglish ?? "").toLowerCase().split(/[^a-z]+/u));
  return glue.senses?.find((s) => words.has(s)) ?? glue.english;
}

/**
 * The definite-article prefix (introduced in L1-2). Not a standalone Everyday Words chip. `tts` is the
 * clean spoken form for its own clip (`al`, owner-supplied with the v7 audio pass); it is sent to TTS
 * only and never displayed (the UI always shows `text`).
 */
export const DEFINITE_PREFIX = { text: "الـ", english: "the", lessonId: "L1-2", tts: "أَلْ" } as const;

/* ---------- §7C: Acoustic Duels ---------- */

export const ACOUSTIC_DUELS: Readonly<Record<AcousticDuelId, AcousticDuel>> = {
  duel1: {
    id: "duel1",
    chapter: 1,
    contrast: ["ح", "ه"],
    pairs: [
      ["حَا", "هَا"],
      ["حِي", "هِي"],
    ],
  },
  duel2: {
    id: "duel2",
    chapter: 2,
    contrast: ["ع", "ا"],
    pairs: [
      ["عَا", "آ"],
      ["عِي", "إِي"],
    ],
  },
};

/* ---------- §12N: Ear-contrast minimal pairs (owner-supplied, L2-1 Beat 2 brief, 2026-12-06) ---------- */

/**
 * One-tap ear contrasts for hard letters (SPEC §12N): a real two-syllable minimal pair that differs only in
 * its first letter, the hard letter against the plain sound a learner tends to collapse it into. Shown as a
 * full-width "Hear the difference" strip under the letter cards (tap-to-play only). The Arabic is
 * owner-supplied verbatim (never computed); `id` doubles as the clip suffix (`contrast_{id}`). A future
 * hard letter (ق, ص, ط) adds one entry here, keyed by its letter id, and its teach beat sets `contrast`.
 */
export const EAR_CONTRASTS: Readonly<Record<EarContrastLetter, EarContrastPair>> = {
  ayn: {
    letter: "ayn",
    plain: { id: "alam", text: "أَلَم", translit: "alam", meaning: "pain" },
    hard: { id: "alam_ayn", text: "عَلَم", translit: "ʿalam", meaning: "flag" },
  },
  // Owner-supplied, L2-3 Beat 2 brief (2026-12-06): light ذ vs. heavy ظ, shown with their sound cues.
  dha: {
    letter: "dha",
    plain: { id: "dhalla", text: "ذَلَّ", translit: "dhalla", meaning: "yielded", cue: "light th" },
    hard: { id: "zalla", text: "ظَلَّ", translit: "ẓalla", meaning: "stayed", cue: "heavy th" },
  },
  // Owner-supplied, Chapter 3 polish brief (2026-12-13, TASKS QA-56): breathy ح vs. rough خ, the same long ā and ل after.
  kha: {
    letter: "kha",
    plain: { id: "hal", text: "حَال", translit: "ḥāl", meaning: "condition" },
    hard: { id: "khal", text: "خَال", translit: "khāl", meaning: "uncle" },
  },
};

/* ---------- Definite forms shown on their own (L2-4 brief, 2026-12-06) ---------- */

/**
 * Words whose definite form (`الـ` + the word, e.g. النَّاظِر) a lesson shows and plays on its own: a blend
 * contrast tile, a listening option, a Root Spotter target or a family row. The Arabic is never typed: it is
 * the word's own token in a vetted phrase (`definiteForm()`, a pure split). A form that no passage or story
 * clip already covers gets one clip, `al_{wordId}` (`definiteAudioKey()`).
 */
export const DEFINITE_FORM_WORDS: readonly WordId[] = ["nazir", "daris", "dars", "madrasa", "maktaba", "alima_f", "majlis"];

/* ---------- §8: TTS prosody context (sent to ElevenLabs only; never shown) ---------- */

/**
 * Vetted carrier text for isolated-word clips (v0.1.7 brief, signed off by the product owner). A lone
 * word sent to TTS tends to drop or drag its final consonant; framing it with a natural sentence gives
 * it finished prosody. `scripts/generate-audio.ts` sends every isolated noun in its pausal form (a final
 * sukun plus a full stop), so `next` starts a new sentence after it and never pulls a case ending
 * (“al-bābi”) onto the word. Never displayed, never combined with other Arabic.
 *  - `previous` / `next`: ElevenLabs `previous_text` / `next_text` (prosody only, not voiced).
 *  - `carrierBefore` + word + `carrierAfter`: the voiced carrier sentence for `--slice` mode; the word
 *    is then cut out of the audio by its character timestamps.
 */
export const TTS_CONTEXT = {
  previous: "الكلمة هي ",
  next: " وهي كلمة عربية.",
  carrierBefore: "الكلمة هي ",
  carrierAfter: "، والآن نكمل.",
} as const;

/* ---------- True Cousin vs. Impostor foil sets ---------- */
/*
 * Composed only from vetted word / glue IDs (signed off in TASKS.md QA-07). The true cousin shares the
 * anchor's root; each impostor is a look-alike that shares letters or a word shape, but not the root.
 */
export const COUSIN_FOIL_SETS: readonly CousinFoilSet[] = [
  {
    id: "L1-3-ktb",
    lessonId: "L1-3",
    rootId: "ktb",
    anchorId: "katib",
    trueCousinId: "maktub",
    impostors: [
      { kind: "word", id: "maftuh" },
      { kind: "word", id: "fatih" },
    ],
    impostorReasons: ["shared_letters", "shared_shape"],
  },
  {
    id: "L2-2-alm-1",
    lessonId: "L2-2",
    rootId: "alm",
    anchorId: "alim",
    trueCousinId: "malam",
    impostors: [
      { kind: "word", id: "maktab" },
      { kind: "word", id: "mahfuz" },
    ],
    impostorReasons: ["shared_shape", "shared_letters"],
  },
  {
    id: "L2-2-alm-2",
    lessonId: "L2-2",
    rootId: "alm",
    anchorId: "alima",
    trueCousinId: "malum",
    impostors: [
      { kind: "glue", id: "ala" },
      { kind: "word", id: "nazara" },
    ],
    impostorReasons: ["glue_no_root", "same_role"],
  },
];
