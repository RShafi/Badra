/** Shared content schemas for the vetted MVP pack (SPEC.md §7). Type-only: no Arabic lives here. */

export type RootId = "ktb" | "fth" | "alm" | "hfz" | "nzr";

export type WordId =
  | "bab" | "kataba" | "kitab" | "katib" | "maktab" | "maktub"
  | "fataha" | "fatih" | "miftah" | "maftuh"
  | "alima" | "alim" | "malam" | "malum"
  | "hafiza" | "hafiz" | "mahfuz"
  | "nazara" | "nazir" | "minzar" | "manzar";

export type LessonId = "L1-1" | "L1-2" | "L1-3" | "L1-4" | "L1-P" | "L2-1" | "L2-2" | "L2-3" | "L2-4" | "L2-P";

export type StageId = "1-1" | "1-2" | "1-3" | "1-4" | "1-5" | "2-1" | "2-2" | "2-3" | "2-4" | "2-5";

export type FoundationalRole = "verb" | "noun";
export type BattleRole = "unit" | "tool" | "place" | "ward";
export type WordRole = FoundationalRole | BattleRole;

/** فَاعِل (Doer/Unit), مِفْعَال (Tool), مَفْعَل (Place), مَفْعُول (State/Ward). */
export type PatternId = "faail" | "mifaal" | "mafal" | "mafool";

export type Archetype = "DPS" | "Breaker" | "Support" | "Tank" | "Scout";

export interface RootEntity {
  id: RootId;
  letters: readonly [string, string, string];
  core: string;
  archetype: Archetype;
}

/* ---------- Battle tile base stats (SPEC §6, §7B) ---------- */

export interface UnitStats {
  kind: "unit";
  hp: number;
  atk: number;
  /** Ticks between actions (250ms per tick). */
  ticks: number;
  archetype: Archetype;
  /** Base heal per action (alim only). */
  heal?: number;
}

export type ToolPerk =
  | { type: "seal_breaker"; shattersSealRootId: RootId; bossDamageBonus: number }
  | { type: "crit"; critChance: number; critMultiplier: number };

export interface ToolStats {
  kind: "tool";
  /** Host unit ATK bonus (+25%). */
  atkBonus: number;
  perk: ToolPerk;
}

export interface PlaceStats {
  kind: "place";
  /** Front Row: +20% Max HP. */
  frontRowHpBonus: number;
  /** Back Row: +20% ATK. */
  backRowAtkBonus: number;
}

export type WardEffect =
  | { type: "shield"; amount: number }
  | { type: "exposed"; damageTakenBonus: number; durationTicks: number };

export interface WardStats {
  kind: "ward";
  triggerTicks: readonly number[];
  effect: WardEffect;
}

export type BattleStats = UnitStats | ToolStats | PlaceStats | WardStats;

export interface WordEntity {
  id: WordId;
  rootId: RootId | null;
  role: WordRole;
  /** Derived words only. */
  pattern?: PatternId;
  /** 1★ form (full harakat). */
  voweled: string;
  /** 2★ form (partial vowels). */
  partial: string;
  /** 3★ form (unvoweled; only ever shown inside a phrase). */
  unvoweled: string;
  english: string;
  /** Vetted TTS string, sent verbatim (never computed). */
  ttsOverride: string;
  /** 1★ context phrase. */
  phraseVoweled: string;
  /** 2★ context phrase, vetted verbatim. */
  phrasePartial: string;
  /** 3★ context phrase = stripHarakat(phraseVoweled), derived at load. */
  phraseUnvoweled: string;
  /** 0-based whitespace-token index of this word in all three phrase forms. */
  phraseTargetIndex: number;
  phraseEnglish: string;
  /** null = not early-craftable. */
  craftInkCost: number | null;
  /** The 14 Battle Tiles only. */
  baseStats?: BattleStats;
  /** Free Learn node that unlocks this word. */
  lessonId: LessonId;
}

export type GlueId = "fi" | "min" | "ala" | "hatha" | "wa";

export interface GlueWord {
  id: GlueId;
  text: string;
  english: string;
  /** Lesson that introduces it (unlocks its Everyday Words chip). */
  lessonId: LessonId;
  /** Vetted in-phrase variants (e.g. مِنْ → مِنَ before الـ). */
  variants?: readonly string[];
}

/**
 * shared_letters: shares letters with the anchor · shared_shape: same word shape (pattern) as the true
 * cousin or anchor · glue_no_root: a glue word with no root · same_role: same kind of word, other root.
 */
export type ImpostorReason = "shared_letters" | "shared_shape" | "glue_no_root" | "same_role";

/** A cousin-check option: a vetted lexicon word or a vetted glue word. */
export type CousinOption = { kind: "word"; id: WordId } | { kind: "glue"; id: GlueId };

/**
 * True Cousin vs. Impostor: given an anchor word, the true cousin shares its root; the impostors are
 * visual / phonetic look-alikes (shared letters or a shared word shape) from another root or none.
 */
export interface CousinFoilSet {
  id: string;
  lessonId: LessonId;
  rootId: RootId;
  anchorId: WordId;
  trueCousinId: WordId;
  impostors: readonly [CousinOption, CousinOption];
  /** Why each impostor looks related; the UI builds the explanation from ROOTS / PATTERNS. */
  impostorReasons: readonly [ImpostorReason, ImpostorReason];
}

export type ExerciseType =
  | "sound_dot_match"
  | "join_or_break"
  | "morph_craft"
  | "root_spotter"
  | "phrase_fill"
  | "acoustic_or_cousin";

export type HarakaFocus = "fatha" | "kasra" | "damma";

export type AcousticDuelId = "duel1" | "duel2";

export interface AcousticDuel {
  id: AcousticDuelId;
  chapter: 1 | 2;
  /** Letters being contrasted, e.g. ح vs ه. */
  contrast: readonly [string, string];
  pairs: ReadonlyArray<readonly [string, string]>;
}
