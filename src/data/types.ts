/** Shared content schemas for the vetted MVP pack (SPEC.md §7). Type-only: no Arabic lives here. */

export type RootId = "ktb" | "fth" | "alm" | "hfz" | "nzr" | "drs" | "jls" | "dkhl" | "khrj";

export type WordId =
  | "bab" | "kataba" | "kitab" | "katib" | "maktab" | "maktub"
  | "fataha" | "fatih" | "miftah" | "maftuh"
  | "alima" | "alim" | "malam" | "malum"
  | "hafiza" | "hafiz" | "mahfuz"
  | "nazara" | "nazir" | "minzar" | "manzar"
  // Chapter 3 (L3-1 … L3-5).
  | "darasa" | "daris" | "dars" | "madrasa" | "maktaba" | "katiba" | "alima_f"
  | "jalasa" | "jalis" | "majlis" | "dakhala" | "dakhil" | "madkhal" | "kharaja" | "kharij" | "makhraj";

export type LessonId =
  | "L1-1" | "L1-2" | "L1-3" | "L1-P"
  | "L2-1" | "L2-2" | "L2-3" | "L2-4" | "L2-P"
  | "L3-1" | "L3-2" | "L3-3" | "L3-4" | "L3-5" | "L3-P";

export type VaultId = "1-1" | "1-2" | "1-3" | "1-4" | "1-5" | "2-1" | "2-2" | "2-3" | "2-4" | "2-5";

export type FoundationalRole = "verb" | "noun";
/** The 14 derived pattern words: فَاعِل Doer, مِفْعَال Tool, مَفْعَل Place, مَفْعُول State. */
export type PatternRole = "unit" | "tool" | "place" | "ward";
export type WordRole = FoundationalRole | PatternRole;

/** فَاعِل (Doer/Unit), مِفْعَال (Tool), مَفْعَل (Place), مَفْعُول (State/Ward). */
export type PatternId = "faail" | "mifaal" | "mafal" | "mafool";

export type Archetype = "DPS" | "Breaker" | "Support" | "Tank" | "Scout";

export interface RootEntity {
  id: RootId;
  letters: readonly [string, string, string];
  core: string;
  archetype: Archetype;
}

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
  /**
   * Vetted TTS string, sent verbatim (never computed). Since v0.1.7 this is the clean voweled word —
   * no trailing period or added sukun; isolated clips get their prosody from `TTS_CONTEXT` instead.
   */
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
  /** Free Learn node that unlocks this word. */
  lessonId: LessonId;
}

export type GlueId = "fi" | "min" | "ala" | "hatha" | "wa" | "maa";

export interface GlueWord {
  id: GlueId;
  text: string;
  english: string;
  /** Lesson that introduces it (unlocks its Everyday Words chip). */
  lessonId: LessonId;
  /** Vetted in-phrase variants (e.g. مِنْ → مِنَ before الـ). */
  variants?: readonly string[];
  /**
   * File-safe clip ids for the variants, one per variant in the same order (`mina` → `glue_mina`), so a phrase or
   * story word written in a variant form plays its own clip. A variant without one has no clip.
   */
  variantClips?: readonly string[];
  /**
   * The English senses a phrase may use (فِي: in, at). A phrase's lookup shows the first one its English uses as a
   * whole word, else `english`.
   */
  senses?: readonly string[];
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

/** A hard letter that has a one-tap ear contrast (SPEC §12N), by letter id. */
export type EarContrastLetter = "ayn" | "dha" | "kha";

/**
 * One side of an ear contrast: an owner-supplied voweled word (shown and voiced verbatim; TTS adds only the
 * pausal sukun and a full stop), its transliteration and its English meaning (shown under the button).
 */
export interface EarContrastSide {
  /** Clip suffix: the clip is `contrast_{id}`. ASCII, file-safe. */
  id: string;
  /** Owner-supplied voweled word. */
  text: string;
  /** Its transliteration (SPEC §12N symbols: `ʿ` only inside a whole word). */
  translit: string;
  /** Its plain English meaning. */
  meaning: string;
  /**
   * Optional plain-English sound cue shown under the button in place of the meaning (`light th`, `heavy th`),
   * for a pair whose meanings say nothing about the sound. The meaning still goes into the button's label.
   */
  cue?: string;
}

/**
 * A real minimal pair (SPEC §12N): `hard` starts with the hard letter, `plain` is the same word with the plain
 * sound a learner tends to collapse it into. Everything after the first letter is identical.
 */
export interface EarContrastPair {
  letter: EarContrastLetter;
  plain: EarContrastSide;
  hard: EarContrastSide;
}
