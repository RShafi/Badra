/**
 * Vetted MVP lexicon — copied verbatim from SPEC.md §7A–§7C. NEVER invent or edit Arabic here.
 * scripts/test-sprint1-engines.ts re-parses SPEC.md and fails on any drift.
 */
import { stripHarakat } from "@/engine/arabicUtils";
import type {
  AcousticDuel,
  AcousticDuelId,
  BattleRole,
  CousinFoilSet,
  GlueId,
  GlueWord,
  PatternId,
  RootEntity,
  RootId,
  WordEntity,
  WordId,
} from "./types";

/* ---------- §7A: 5 Regular Roots ---------- */

export const ROOTS: Readonly<Record<RootId, RootEntity>> = {
  ktb: { id: "ktb", letters: ["ك", "ت", "ب"], core: "Write", archetype: "DPS" },
  fth: { id: "fth", letters: ["ف", "ت", "ح"], core: "Open", archetype: "Breaker" },
  alm: { id: "alm", letters: ["ع", "ل", "م"], core: "Know", archetype: "Support" },
  hfz: { id: "hfz", letters: ["ح", "ف", "ظ"], core: "Guard", archetype: "Tank" },
  nzr: { id: "nzr", letters: ["ن", "ظ", "ر"], core: "Watch", archetype: "Scout" },
};

export const ROOT_IDS: readonly RootId[] = ["ktb", "fth", "alm", "hfz", "nzr"];

/* ---------- Pattern names & UI terms (SPEC §4 terminology table) ---------- */

export const PATTERNS: Readonly<Record<PatternId, string>> = {
  faail: "فَاعِل",
  mifaal: "مِفْعَال",
  mafal: "مَفْعَل",
  mafool: "مَفْعُول",
};

export const PATTERN_FOR_ROLE: Readonly<Record<BattleRole, PatternId>> = {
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

/* ---------- Shared battle stat blocks (SPEC §6) ---------- */

const PLACE_STATS = { kind: "place", frontRowHpBonus: 0.2, backRowAtkBonus: 0.2 } as const;
const SHIELD_WARD = { kind: "ward", triggerTicks: [0, 24], effect: { type: "shield", amount: 22 } } as const;
const EXPOSED_WARD = {
  kind: "ward",
  triggerTicks: [0, 24],
  effect: { type: "exposed", damageTakenBonus: 0.15, durationTicks: 16 },
} as const;

type WordInput = Omit<WordEntity, "phraseUnvoweled">;

/** Derives the 3★ phrase from the vetted 1★ phrase; nothing else is computed. */
function defineWord(input: WordInput): WordEntity {
  return { ...input, phraseUnvoweled: stripHarakat(input.phraseVoweled) };
}

/* ---------- §7B: 21 Vetted Core Words ---------- */

const WORD_LIST: readonly WordEntity[] = [
  defineWord({
    id: "bab", rootId: null, role: "noun",
    voweled: "بَاب", partial: "باب", unvoweled: "باب", english: "Door",
    ttsOverride: "بَابْ",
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
    ttsOverride: "كِتَابْ",
    phraseVoweled: "الكِتَاب عَلَى المَكْتَب", phrasePartial: "الكِتاب على المكتب", phraseTargetIndex: 0,
    phraseEnglish: "The book is on the desk",
    craftInkCost: null, lessonId: "L1-1",
  }),
  defineWord({
    id: "katib", rootId: "ktb", role: "unit", pattern: "faail",
    voweled: "كَاتِب", partial: "كاتِب", unvoweled: "كاتب", english: "Writer",
    ttsOverride: "كَاتِبْ",
    phraseVoweled: "الكَاتِب فِي المَكْتَب", phrasePartial: "الكاتِب في المكتب", phraseTargetIndex: 0,
    phraseEnglish: "The writer is in the office",
    craftInkCost: null, lessonId: "L1-1",
    baseStats: { kind: "unit", hp: 110, atk: 22, ticks: 5, archetype: "DPS" },
  }),
  defineWord({
    id: "maktab", rootId: "ktb", role: "place", pattern: "mafal",
    voweled: "مَكْتَب", partial: "مَكتَب", unvoweled: "مكتب", english: "Desk / Office",
    ttsOverride: "مَكْتَبْ",
    phraseVoweled: "هٰذَا مَكْتَب الكَاتِب", phrasePartial: "هذا مَكتَب الكاتب", phraseTargetIndex: 1,
    phraseEnglish: "This is the writer's desk",
    craftInkCost: null, lessonId: "L1-1",
    baseStats: PLACE_STATS,
  }),
  defineWord({
    id: "maktub", rootId: "ktb", role: "ward", pattern: "mafool",
    voweled: "مَكْتُوب", partial: "مَكتُوب", unvoweled: "مكتوب", english: "Written / Letter",
    ttsOverride: "مَكْتُوبْ",
    phraseVoweled: "هٰذَا كِتَاب مَكْتُوب", phrasePartial: "هذا كتاب مَكتُوب", phraseTargetIndex: 2,
    phraseEnglish: "This is a written book",
    craftInkCost: 45, lessonId: "L1-2",
    baseStats: SHIELD_WARD,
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
    ttsOverride: "فَاتِحْ",
    phraseVoweled: "هٰذَا فَاتِح البَاب", phrasePartial: "هذا فاتِح الباب", phraseTargetIndex: 1,
    phraseEnglish: "This is the door opener",
    craftInkCost: null, lessonId: "L1-3",
    baseStats: { kind: "unit", hp: 115, atk: 20, ticks: 5, archetype: "Breaker" },
  }),
  defineWord({
    id: "miftah", rootId: "fth", role: "tool", pattern: "mifaal",
    voweled: "مِفْتَاح", partial: "مِفتاح", unvoweled: "مفتاح", english: "Key",
    ttsOverride: "مِفْتَاحْ",
    phraseVoweled: "هٰذَا مِفْتَاح البَاب", phrasePartial: "هذا مِفتاح الباب", phraseTargetIndex: 1,
    phraseEnglish: "This is the door key",
    craftInkCost: 55, lessonId: "L1-4",
    baseStats: {
      kind: "tool",
      atkBonus: 0.25,
      perk: { type: "seal_breaker", shattersSealRootId: "fth", bossDamageBonus: 0.35 },
    },
  }),
  defineWord({
    id: "maftuh", rootId: "fth", role: "ward", pattern: "mafool",
    voweled: "مَفْتُوح", partial: "مَفتُوح", unvoweled: "مفتوح", english: "Open / Unlocked",
    ttsOverride: "مَفْتُوحْ",
    phraseVoweled: "البَاب مَفْتُوح", phrasePartial: "الباب مَفتُوح", phraseTargetIndex: 1,
    phraseEnglish: "The door is open",
    craftInkCost: 55, lessonId: "L1-4",
    baseStats: EXPOSED_WARD,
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
    ttsOverride: "عَالِمْ",
    phraseVoweled: "العَالِم فِي المَكْتَب", phrasePartial: "العالِم في المكتب", phraseTargetIndex: 0,
    phraseEnglish: "The scholar is in the office",
    craftInkCost: null, lessonId: "L2-1",
    baseStats: { kind: "unit", hp: 105, atk: 14, ticks: 5, archetype: "Support", heal: 16 },
  }),
  defineWord({
    id: "malam", rootId: "alm", role: "place", pattern: "mafal",
    voweled: "مَعْلَم", partial: "مَعلَم", unvoweled: "معلم", english: "Landmark",
    ttsOverride: "مَعْلَمْ",
    phraseVoweled: "هٰذَا مَعْلَم مَعْلُوم", phrasePartial: "هذا مَعلَم معلوم", phraseTargetIndex: 1,
    phraseEnglish: "This is a known landmark",
    craftInkCost: 60, lessonId: "L2-2",
    baseStats: PLACE_STATS,
  }),
  defineWord({
    id: "malum", rootId: "alm", role: "ward", pattern: "mafool",
    voweled: "مَعْلُوم", partial: "مَعلُوم", unvoweled: "معلوم", english: "Known",
    ttsOverride: "مَعْلُومْ",
    phraseVoweled: "هٰذَا الكِتَاب مَعْلُوم", phrasePartial: "هذا الكتاب مَعلُوم", phraseTargetIndex: 2,
    phraseEnglish: "This book is known",
    craftInkCost: 60, lessonId: "L2-2",
    baseStats: EXPOSED_WARD,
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
    ttsOverride: "حَافِظْ",
    phraseVoweled: "الحَافِظ فِي المَعْلَم", phrasePartial: "الحافِظ في المعلم", phraseTargetIndex: 0,
    phraseEnglish: "The guardian is at the landmark",
    craftInkCost: null, lessonId: "L2-3",
    baseStats: { kind: "unit", hp: 165, atk: 15, ticks: 6, archetype: "Tank" },
  }),
  defineWord({
    id: "mahfuz", rootId: "hfz", role: "ward", pattern: "mafool",
    voweled: "مَحْفُوظ", partial: "مَحفُوظ", unvoweled: "محفوظ", english: "Protected",
    ttsOverride: "مَحْفُوظْ",
    phraseVoweled: "الكِتَاب مَحْفُوظ فِي المَكْتَب", phrasePartial: "الكتاب مَحفُوظ في المكتب", phraseTargetIndex: 1,
    phraseEnglish: "The book is protected in the office",
    craftInkCost: null, lessonId: "L2-3",
    baseStats: SHIELD_WARD,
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
    ttsOverride: "نَاظِرْ",
    phraseVoweled: "النَّاظِر فِي المَنْظَر", phrasePartial: "الناظِر في المنظر", phraseTargetIndex: 0,
    phraseEnglish: "The watcher is at the lookout",
    craftInkCost: null, lessonId: "L2-4",
    baseStats: { kind: "unit", hp: 100, atk: 24, ticks: 4, archetype: "Scout" },
  }),
  defineWord({
    id: "minzar", rootId: "nzr", role: "tool", pattern: "mifaal",
    voweled: "مِنْظَار", partial: "مِنظار", unvoweled: "منظار", english: "Lens / Spyglass",
    ttsOverride: "مِنْظَارْ",
    phraseVoweled: "هٰذَا مِنْظَار النَّاظِر", phrasePartial: "هذا مِنظار الناظر", phraseTargetIndex: 1,
    phraseEnglish: "This is the watcher's spyglass",
    craftInkCost: null, lessonId: "L2-4",
    baseStats: { kind: "tool", atkBonus: 0.25, perk: { type: "crit", critChance: 0.25, critMultiplier: 1.75 } },
  }),
  defineWord({
    id: "manzar", rootId: "nzr", role: "place", pattern: "mafal",
    voweled: "مَنْظَر", partial: "مَنظَر", unvoweled: "منظر", english: "View / Lookout",
    ttsOverride: "مَنْظَرْ",
    phraseVoweled: "هٰذَا مَنْظَر مَعْلُوم", phrasePartial: "هذا مَنظَر معلوم", phraseTargetIndex: 1,
    phraseEnglish: "This is a known view",
    craftInkCost: null, lessonId: "L2-4",
    baseStats: PLACE_STATS,
  }),
];

export const WORD_IDS: readonly WordId[] = WORD_LIST.map((w) => w.id);

export const WORDS: Readonly<Record<WordId, WordEntity>> = Object.fromEntries(
  WORD_LIST.map((w) => [w.id, w]),
) as Record<WordId, WordEntity>;

export function getWord(id: WordId): WordEntity {
  return WORDS[id];
}

export function isBattleRole(role: WordEntity["role"]): role is BattleRole {
  return role === "unit" || role === "tool" || role === "place" || role === "ward";
}

/** The 14 derived pattern words that become Battle Bench tiles. */
export const BATTLE_TILE_IDS: readonly WordId[] = WORD_LIST.filter((w) => isBattleRole(w.role)).map((w) => w.id);

/** The 7 Foundational Words (verb / noun): Root Garden only, never the Bench. */
export const FOUNDATIONAL_IDS: readonly WordId[] = WORD_LIST.filter((w) => !isBattleRole(w.role)).map((w) => w.id);

export function wordsOfRoot(rootId: RootId): readonly WordEntity[] {
  return WORD_LIST.filter((w) => w.rootId === rootId);
}

/* ---------- §7C: Glue Words ---------- */

export const GLUE_WORDS: Readonly<Record<GlueId, GlueWord>> = {
  fi: { id: "fi", text: "فِي", english: "in", lessonId: "L1-2" },
  min: { id: "min", text: "مِنْ", english: "from", lessonId: "L2-4", variants: ["مِنَ"] },
  ala: { id: "ala", text: "عَلَى", english: "on", lessonId: "L1-2" },
  hatha: { id: "hatha", text: "هٰذَا", english: "this", lessonId: "L1-2" },
  wa: { id: "wa", text: "وَ", english: "and", lessonId: "L2-1" },
};

export const GLUE_IDS: readonly GlueId[] = ["fi", "min", "ala", "hatha", "wa"];

/** The definite-article prefix (introduced in L1-2). Not a standalone Everyday Words chip. */
export const DEFINITE_PREFIX = { text: "الـ", english: "the", lessonId: "L1-2" } as const;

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

/* ---------- True Cousin vs. Impostor foil sets ---------- */
/*
 * Composed only from vetted word / glue IDs (signed off in TASKS.md QA-07). The true cousin shares the
 * anchor's root; each impostor is a look-alike that shares letters or a word shape, but not the root.
 */
export const COUSIN_FOIL_SETS: readonly CousinFoilSet[] = [
  {
    id: "L1-2-ktb",
    lessonId: "L1-2",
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
