/**
 * Lesson manifests (v0.1.8): every lesson is a pure, typed list of step specs. The compiler in
 * `src/engine/lessonPlan.ts` turns a spec into a renderable step, fills its routine copy from
 * `promptTemplates.ts`, and checks it teach-first. No lesson ID ever appears in component code.
 *
 * IDs only: letters by `LetterId` (`ba`), words by `WordId`, roots, patterns, glue words, duels, cousin
 * sets, vowel pairs. Arabic is never typed here. `note` replaces the routine prompt (graded steps) or
 * the card's body (teach steps); `prompt` replaces the instruction on a step whose `note` is an intro
 * (a shape-shifter spotlight given only a `prompt` shows no separate intro);
 * `hint`, `onCorrect` and `reveal` add feedback after Check. Human-written copy is used verbatim. All of
 * them are copy lines (`{word:bab}` tokens for Arabic), checked by `scripts/validate-content.ts` for
 * resolvable tokens and sentence case.
 */
import type { CopyLine } from "../copy";
import type { LetterId } from "../entities/letters";
import type { LexRef } from "../entities/lexicon";
import type { ShortMarkId, VowelPairId } from "../entities/vowels";
import type { DotFamilyId } from "../mvpCurriculum";
import type { AcousticDuelId, EarContrastLetter, GlueId, LessonId, PatternId, RootId, WordId } from "../types";

/** A letter's shapes, as a teach card shows them: on its own, at the start, in the middle, at the end of a word. */
export type LetterFormId = "alone" | "start" | "middle" | "end";

/** Optional human copy a step can carry. */
export interface StepText {
  /** Replaces the routine prompt (graded) or the default body (teach); a shape-shifter spotlight's intro. */
  note?: CopyLine;
  /** Replaces the routine instruction where `note` is shown as an intro (shape-shifter spotlight). */
  prompt?: CopyLine;
  /** After a wrong answer. */
  hint?: CopyLine;
  /** After a right answer. */
  onCorrect?: CopyLine;
  /** After checking, right or wrong. */
  reveal?: CopyLine;
  /** A short secondary note shown under the step's exercise, before Check (e.g. a shape to watch for next). */
  footnote?: CopyLine;
}

/**
 * An inline vowel note shown under a step's prompt (a listening step, or a spelling step): the first letter
 * of `wordId` that carries `vowel` (a short vowel or the sukun), next to the mark on its own.
 */
export interface VowelCalloutSpec {
  vowel: ShortMarkId | "sukun";
  wordId: WordId;
  text: CopyLine;
}

/** One labeled line on a sound note (`teach_sun_letter` `points`): a short bold label, then the line. */
export interface SoundPoint {
  label: CopyLine;
  text: CopyLine;
}

/** Options shown in the order listed (instead of shuffled) on a fixed-option pick. */
interface FixedOrder {
  fixedOrder?: boolean;
}

/**
 * Sound only on the learner's own tap of a Play / word control: never as the step opens (even with
 * Settings › "Auto-play listening drills" on) and never as a side effect of Check.
 */
interface TapToPlayOnly {
  tapToPlayOnly?: boolean;
}

/** The step's own copy explains its word's pattern (e.g. “ma- in front … you often get a place”), so the step teaches that pattern. */
interface TeachesPattern {
  teachesPattern?: boolean;
}

/** The step's own copy names its word's 3 root letters (e.g. “tap the three root letters”), so the step teaches that root. */
interface TeachesRoot {
  teachesRoot?: boolean;
}

/** Known word(s) with the same pattern, shown above a new word (root letters gold, pattern letters green). */
export type CompareWith = WordId | readonly WordId[];

/** One word family for `family_compare`: a root and some of its words, in row order. */
export interface FamilySpec {
  rootId: RootId;
  wordIds: readonly WordId[];
}


export type { LexRef };

/** Per-side labels for a teach beat's ear-contrast strip (human copy, e.g. `light th` / `heavy th (new)`). */
export interface EarContrastLabels {
  plain: CopyLine;
  hard: CopyLine;
}

/**
 * `family_compare` as a single-root stack instead of the side-by-side grid: the root on top with a muted
 * `subtitle`, then one full-width row per word (its `role` label and `gloss` on the left, the tap-to-hear word
 * on the right), then the Root / Pattern key. Every family word needs a row (human copy).
 */
export interface FamilyStack {
  /** One family's muted line under its root; with several families, one line per root (`{ alm: …, hfz: … }`). */
  subtitle: CopyLine | Partial<Record<RootId, CopyLine>>;
  /** `definite`: the row shows and plays the word's definite form (النَّاظِر, `definiteForm`) instead of the bare word. */
  rows: Partial<Record<WordId, { role: CopyLine; gloss: CopyLine; definite?: boolean }>>;
}

/**
 * A light story check under one sentence beat (`sentence_read`): one plain-English question about what just
 * happened, English choices (the first one right), a wrong-answer hint that points back to the Arabic (and the
 * Root Lens) and a right-answer why. Shown with its sentence; no English translation before Check.
 */
export interface StoryCheckSpec {
  prompt: CopyLine;
  choices: readonly CopyLine[];
  hint: CopyLine;
  onCorrect: CopyLine;
}

/** Tiles under a `family_compare` grid or stack, in this order: words outside any root family, `الـ`, glue words. */
export interface FamilyExtras {
  words?: readonly WordId[];
  glue?: readonly GlueId[];
  /** Adds the `الـ` prefix as a tap-to-hear tile (its own clip, `al`). */
  article?: boolean;
}

export type StepSpec = StepText &
  (
    /* ---------- Teach (ungraded) ---------- */
    /**
     * One sentence naming what the lesson builds: its words, or its root. `introducesRoot`: the words preview's
     * own copy names a brand-new root (a `{root:id}` popover with its letters), so the step teaches that root.
     */
    /** `allNew`: every tile reads "New word" (no meaning), not only the words a later step deduces. */
    /** `mystery`: a hidden word's tile shows a small centered `?` badge instead of the "New word" caption (opt-in). */
    | { kind: "preview"; words: readonly WordId[]; introducesRoot?: RootId; allNew?: true; mystery?: true }
    | { kind: "preview"; rootId: RootId }
    /** A calm opener naming several root families (letters in neutral ink, each its own root popover); teaches nothing. */
    | { kind: "preview"; rootIds: readonly RootId[] }
    /** Tap-to-hear letter cards; `dots` adds the shared base shape; `wordId` adds the letters marked in that word. */
    /**
     * `contrast`: a hard letter (one of `letters`) gets a one-tap "Hear the difference" strip, full width
     * under the letter cards: a real minimal pair that differs only in that letter (`EAR_CONTRASTS`).
     * `cards`: human copy for a letter's card body (replaces its default sound and shape notes); with it,
     * `note` is the beat's one-line intro (shown as its title) and must not repeat the cards.
     * `isolatedOnly`: each card shows only the isolated letter (no Start / Middle / End strip).
     * `contrastNote`: a muted one-line subline under the strip's header (ear-only framing, human copy).
     * `contrastLabels`: each side's label, shown as `translit · label` (default: `translit (cue or meaning)`).
     * `forms`: a letter's card shows a labeled strip of just these shapes (e.g. `hha: ["start", "middle"]`),
     * even with `isolatedOnly` (which then applies to the other cards).
     * `joins`: non-connecting letters whose card copy states their joining rule (connects on the right, a clean
     * break after it); the beat then teaches that rule as well as the letter.
     */
    | {
        kind: "teach_letter";
        letters: readonly LetterId[];
        wordId?: WordId;
        dots?: DotFamilyId;
        contrast?: EarContrastLetter;
        contrastNote?: CopyLine;
        contrastLabels?: EarContrastLabels;
        forms?: Partial<Record<LetterId, readonly LetterFormId[]>>;
        cards?: Partial<Record<LetterId, CopyLine>>;
        joins?: readonly LetterId[];
        isolatedOnly?: boolean;
        /** With `dots`: the whole dot family side by side (each member with where its dots go) instead of the bare base shape. */
        familyRow?: boolean;
      }
    /** A letter that changes shape when it joins: its own shape next to its start shape, then tap it in the word. */
    /**
     * `lookAlike`: instead of the letter's two shapes, show a look-alike letter leaving a gap after itself
     * (its pair in `lookAlike.wordId`) next to this letter joining the letter after it (its pair in `wordId`).
     */
    | { kind: "teach_shape_shifter"; letter: LetterId; wordId: WordId; lookAlike?: { letter: LetterId; wordId: WordId } }
    /**
     * A letter's shapes side by side in neutral ink (`forms`, right to left: on its own, start, middle, end;
     * ZWJ-built, no added letters), the letter tap-to-hear, then "Hear it in" `wordId`. `note` is the title.
     */
    | { kind: "teach_letter_forms"; letter: LetterId; forms: readonly LetterFormId[]; wordId: WordId }
    /** The 3-part vowel card: short mark · long-vowel letter alone · combined long vowel. */
    | { kind: "teach_vowel_pair"; pair: VowelPairId }
    /** Short-vowel marks shown letter by letter in a word. */
    | { kind: "teach_vowels"; marks: readonly (ShortMarkId | "sukun")[]; wordId: WordId }
    /** One non-connecting letter: a joined pair next to the gapped pair it makes in a real word. */
    | { kind: "teach_join"; letter: LetterId; wordId: WordId }
    /** The general joining rule card, with the new non-connecting letters marked. */
    | { kind: "teach_joins"; letters: readonly LetterId[]; wordId: WordId }
    | { kind: "teach_dots"; family: DotFamilyId; wordId: WordId }
    | { kind: "teach_glue"; glue: readonly GlueId[] }
    /** `الـ` on its own, then inside the first `الـ` word of `wordId`'s phrase. */
    | { kind: "teach_article"; wordId: WordId }
    | { kind: "teach_sounds"; duel: AcousticDuelId }
    | { kind: "teach_cousins"; rootId: RootId; wordIds: readonly WordId[]; lookAlikeId?: WordId }
    /**
     * The sun-letter `الـ` blend (an-nāẓir): `wordId`'s definite form. `contrastWith` adds a full-width strip of two
     * tap-to-hear definite forms in neutral ink, the clear-l word on the right, each labeled `translit · label`
     * (`contrastLabels`: plain = the clear word, hard = the blended one). `footnote` sits under the card.
     */
    /**
     * The card's own `eyebrow` / `title` replace the shared template's; `fromBare` puts the bare word and its
     * definite form side by side at the top (دَارِس → الدَّارِس), each tap-to-hear with its transliteration and
     * meaning; `points` are short labeled lines under it (e.g. "Silent ل", "Shadda").
     */
    | {
        kind: "teach_sun_letter";
        wordId: WordId;
        contrastWith?: WordId;
        contrastLabels?: EarContrastLabels;
        eyebrow?: string;
        title?: CopyLine;
        fromBare?: true;
        points?: readonly SoundPoint[];
      }
    /**
     * A word pattern: its template, example words with the root marked, the plain rule + English bridge.
     * `compare` (a pattern note): no template plate and no "The … pattern" heading; the words sit side by side as
     * tap-to-hear cards, root letters gold and pattern letters green, with the key, and the `note` is the heading.
     * `eyebrow` replaces "Word pattern" (e.g. "Pattern note"). `compareGloss` picks one of a card's own vetted
     * meanings for its caption and its popovers on this step (`Desk / Office` → `Office`).
     */
    | { kind: "pattern_intro"; pattern: PatternId; wordIds: readonly WordId[]; compare?: true; eyebrow?: string; compareGloss?: Partial<Record<WordId, string>> }
    /** Words side by side with the 3 root letters highlighted (`tone: "gold"` for the gold highlight). */
    | { kind: "root_reveal"; rootId: RootId; wordIds: readonly WordId[]; tone?: "gold" }
    /**
     * A vetted phrase to read aloud; tap any word. `introduces` glue words / الـ met here for the first time.
     * `wholeClip`: "Hear phrase" plays the phrase's own connected recording (`{wordId}_phrase`, e.g. so مِنَ is heard
     * linking into المَكْتَبَة) instead of each word's clip in turn; every word tile still plays its own clip.
     * `choices` (opt-in, with `answer`, `hint` and `onCorrect`): an active comprehension check. Before Check the tiles
     * show no English (no word glosses, no lookups, no Show English) but still play their clips, and full-width English
     * choices sit under the card; after Check the word glosses and lookups come back and the feedback shows. Ungraded
     * like `read_check`. Without `choices` the step is the passive phrase card, unchanged.
     * `lockedWordIndices` (with `choices`): the phrase words the check tests (0-based whitespace tokens, as in
     * `phraseTargetIndex`). Before Check those tiles only play; every other tile is a peek tile that plays and opens
     * its word (or glue-word) popover, so an older word never blocks the check. Without it every tile only plays.
     * `blankTemplate` (with `choices`): an English sentence with `_____` blanks shown between the card and the
     * choices; each choice fills the blanks in order, its parts joined by ` · ` (`left · exit`).
     */
    | ({
        kind: "phrase_read";
        wordId: WordId;
        introduces?: { glue?: readonly GlueId[]; article?: boolean };
        wholeClip?: true;
        choices?: readonly CopyLine[];
        answer?: CopyLine;
        lockedWordIndices?: readonly number[];
        blankTemplate?: CopyLine;
      } & FixedOrder)
    /** The lesson's mini-passage, one sentence at a time. */
    | { kind: "passage_read" }
    /**
     * Word families side by side (one column per root, words in matching rows), every word a tap-to-hear
     * tile with its root letters gold and its pattern letters green, so the shared patterns line up.
     */
    | { kind: "family_compare"; families: readonly FamilySpec[]; extras?: FamilyExtras; stack?: FamilyStack }
    /**
     * The lesson's whole read-along story (`LessonNode.story`): every sentence in reading order, each with
     * its own "Hear sentence n" (word by word), every word tap-to-hear, and one Show / Hide English toggle.
     * `fullPassage`: one "Hear the whole story" button (every sentence in order) instead of one per sentence.
     * `rootLens`: the Root Lens pill (off at first); while on, root letters are gold, pattern letters green, the
     * “● Root ● Pattern” key shows, and a tapped word shows its root's letters and core idea (never its English).
     */
    | { kind: "story_read"; fullPassage?: boolean; rootLens?: boolean }
    /**
     * One beat of a progressive story (SPEC §12T): sentence `sentence` (0-based) active, every earlier sentence
     * dimmed above it as context, every word tap-to-hear (a proclitic وَ joined to the next word), "Hear the
     * sentence" in reading order and the Root Lens (off at first). Never any English. `note` is the reading
     * prompt; `check`: one light story question under the sentence (ungraded, like `read_check`).
     */
    | { kind: "sentence_read"; sentence: number; check?: StoryCheckSpec }

    /* ---------- Graded ---------- */
    | { kind: "dot_place"; wordId: WordId; letter: LetterId }
    /** Does the letter at `position` connect to the next one? (base-letter index, right to left) */
    | { kind: "connect_break"; wordId: WordId; position: number }
    /** `joinedTiles`: each tile shows its letter in the shape it has inside the joined word (e.g. the middle ـعـ). */
    | { kind: "letter_spot"; wordId: WordId; letters: readonly LetterId[]; joinedTiles?: boolean }
    /**
     * Hear one vetted word or glue word, pick it from Arabic-only tiles (glue words welcome, unlike
     * `audio_pick`). `introduces`: glue words this step teaches on sight; the first one sits on a
     * tap-to-hear card above the check (the step's `note` is its copy).
     */
    | ({ kind: "listen_pick"; target: LexRef; options: readonly LexRef[]; introduces?: readonly GlueId[] } & FixedOrder)
    /**
     * Read, then pick the English meaning from `choices` (copy lines, the first one right). Ungraded like
     * `guess`: feedback after Check, never re-queued or scheduled. `pair`: two words side by side, root
     * letters gold, pattern letters green, tap to hear, with the micro-key. `sentence`: one sentence of the
     * lesson's story (0-based), every word tap-to-hear plus "Hear the whole sentence" in reading order.
     */
    | ({ kind: "read_check"; show: { pair: readonly [WordId, WordId]; sentence?: never } | { sentence: number; pair?: never }; choices: readonly CopyLine[] } & FixedOrder)
    /** Hear a word, pick it. Without `options`, foils are drawn from words the learner has met. */
    | ({ kind: "audio_pick"; wordId: WordId; options?: readonly WordId[]; callout?: VowelCalloutSpec } & FixedOrder)
    /**
     * Two (or more) look-alike words: hear one, pick it. `sameLetters`: the two options share their bare letters on
     * purpose (دَرَسَ vs. دَرْس) and differ only in their vowels; options are always shown fully voweled, so the step
     * contrasts those vowels by ear. Exactly two options; everywhere else options must differ without harakat.
     */
    | ({ kind: "vowel_contrast"; wordId: WordId; options: readonly WordId[]; callout?: VowelCalloutSpec; sameLetters?: true } & FixedOrder & TapToPlayOnly)
    /**
     * Hear one word, bare or with a sun-letter `الـ` blended on (نَاظِر vs. النَّاظِر), and pick which one played.
     * `target`: the form that plays (default `definite`). Options are the two forms, Arabic only until Check.
     */
    | ({ kind: "article_contrast"; wordId: WordId; target?: "bare" | "definite" } & FixedOrder & TapToPlayOnly)
    /**
     * Spell a word from its letters (foundational), or forge it from its root (pattern words).
     * `tiles: "letters"` spells any word, pattern words included, from its bare letters (no vowel marks), right to left.
     * `hideTarget`: spell it from its sound and meaning only; the spelled word shows after the last tile.
     * `meaning`: human copy for the meaning a `hideTarget` build shows (default: the word's first vetted meaning).
     */
    | ({ kind: "word_build"; wordId: WordId; tiles?: "letters"; hideTarget?: boolean; meaning?: string; callout?: VowelCalloutSpec } & TeachesPattern & TeachesRoot)
    /** Turn `from` into `wordId` by placing one letter (`insert`) in the right gap. */
    | ({ kind: "analogy_mirror"; from: WordId; wordId: WordId; insert: LetterId } & TeachesPattern & TapToPlayOnly)
    /** `definite`: the target is the word's definite form (النَّاظِر), so the `الـ` letters sit in front as plain ink. */
    | ({ kind: "root_spot"; wordId: WordId; definite?: boolean } & TeachesPattern)
    /**
     * Hear a new word from a known root + pattern; pick its meaning before being told. Options are word
     * meanings, or `choices`: English answers, the first one right. `compareWith` shows one or more known words with
     * the same pattern above it (root letters gold, pattern letters green). `plainUntilCheck`: the new word
     * stays plain ink until Check, then shows its root and pattern colors. `compareGloss`: which of a compared
     * word's vetted meanings its caption shows (`maktab: "Office"`; default: its first meaning). `answer`: the
     * right one of `choices` (default: the first), so a `fixedOrder` list can place it anywhere.
     */
    | ({ kind: "decode_word"; wordId: WordId; compareWith?: CompareWith; plainUntilCheck?: boolean; compareGloss?: Partial<Record<WordId, string>> } & ({ options: readonly WordId[]; choices?: never; answer?: never } | { choices: readonly CopyLine[]; answer?: CopyLine; options?: never }) & FixedOrder)
    /** Root + word-pattern clues → meaning (foils from the same root). */
    | { kind: "deduce_word"; wordId: WordId }
    /**
     * An ungraded, 1-tap guess by ear (never re-queued, never scheduled). Options are word meanings, or
     * `choices`: English answers, the first one right. `compareWith` shows one or more known words above it, all with
     * their pattern letters marked; `newRoot` when the copy introduces a root not taught yet.
     */
    | ({ kind: "guess"; wordId: WordId; compareWith?: CompareWith; newRoot?: true } & ({ options: readonly WordId[]; choices?: never } | { choices: readonly CopyLine[]; options?: never }) & FixedOrder)
    | ({ kind: "meaning_pick"; wordId: WordId; options: readonly WordId[] } & FixedOrder)
    /** The word's 1★ phrase with it blanked out; `currentStar` uses the learner's star form (passages). */
    | { kind: "phrase_fill"; wordId: WordId; currentStar?: boolean }
    | { kind: "sound_duel"; duel: AcousticDuelId }
    | { kind: "cousin_check"; setId: string }
    | { kind: "comprehension"; sentence: number }
    /**
     * Every listed word once, no hints (defaults to the lesson's words). `inOrder` plays the rounds in the listed
     * order; `foils` adds known words as extra Arabic-only tiles in every round (never graded), a real ear check.
     */
    /**
     * `definite`: words heard and shown in their definite form (النَّاظِر) in every round; still graded as the word.
     * `roundHints`: a round's own wrong-answer hint, the cue of the word that round plays (replaces `hint` there).
     */
    | { kind: "payoff"; words?: readonly WordId[]; inOrder?: boolean; foils?: readonly WordId[]; definite?: readonly WordId[]; roundHints?: Partial<Record<WordId, CopyLine>> } & TapToPlayOnly
  );

export type StepSpecKind = StepSpec["kind"];

export interface LessonManifest {
  id: LessonId;
  steps: readonly StepSpec[];
  /** Shown on the lesson's completion screen. */
  wrapUp?: CopyLine;
}
