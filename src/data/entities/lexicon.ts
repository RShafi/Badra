/**
 * Lexicon — words, glue words, phrases and passages as entities that reference `rootId` and
 * `patternId`. A wrapper over the vetted `mvpLexicon.ts` / `mvpCurriculum.ts` (still the files SPEC
 * §7 is checked against), so existing imports keep working; new code reads from here.
 */
import { splitDefiniteArticle, splitSentences, stripPunctuation } from "@/engine/arabicUtils";
import { glueAudioKey, passageAudioKey, phraseAudioKey, sentenceAudioKey, wordAudioKey } from "../audioKeys";
import { LESSONS } from "../mvpCurriculum";
import { GLUE_WORDS, WORD_IDS, WORDS } from "../mvpLexicon";
import type { GlueId, LessonId, WordId } from "../types";

export {
  ACOUSTIC_DUELS,
  COUSIN_FOIL_SETS,
  DEFINITE_PREFIX,
  EAR_CONTRASTS,
  GLUE_IDS,
  GLUE_WORDS,
  TTS_CONTEXT,
  WORD_IDS,
  WORDS,
} from "../mvpLexicon";

/** A word's vetted context phrase in its three star forms. */
export interface PhraseEntity {
  wordId: WordId;
  voweled: string;
  partial: string;
  unvoweled: string;
  english: string;
  /** Whitespace-token index of the word inside every form. */
  targetIndex: number;
  audioKey: string;
}

export const PHRASES: Readonly<Record<WordId, PhraseEntity>> = Object.fromEntries(
  WORD_IDS.map((id) => {
    const w = WORDS[id];
    return [
      id,
      {
        wordId: id,
        voweled: w.phraseVoweled,
        partial: w.phrasePartial,
        unvoweled: w.phraseUnvoweled,
        english: w.phraseEnglish,
        targetIndex: w.phraseTargetIndex,
        audioKey: phraseAudioKey(id),
      },
    ];
  }),
) as Record<WordId, PhraseEntity>;

/** A lesson's mini-passage, split into sentences (pure split of the vetted text). */
export interface PassageEntity {
  lessonId: LessonId;
  text: string;
  sentences: readonly string[];
  sentenceEnglish: readonly string[];
  sentenceAudioKeys: readonly string[];
  audioKey: string;
  /** Words whose own context phrases are tapped after the reading. */
  phraseTapWordIds: readonly WordId[];
  comprehensionSentence?: number;
}

/** A lesson's read-along story: owner-vetted sentences in reading order, each with its plain English. */
export interface StoryEntity {
  lessonId: LessonId;
  sentences: ReadonlyArray<{ text: string; english: string }>;
}

export const STORIES: Readonly<Partial<Record<LessonId, StoryEntity>>> = Object.fromEntries(
  LESSONS.flatMap((lesson) => (lesson.story ? [[lesson.id, { lessonId: lesson.id, sentences: lesson.story.sentences }]] : [])),
);

export const PASSAGES: Readonly<Partial<Record<LessonId, PassageEntity>>> = Object.fromEntries(
  LESSONS.flatMap((lesson) => {
    const p = lesson.passage;
    if (!p) return [];
    const sentences = splitSentences(p.text);
    return [
      [
        lesson.id,
        {
          lessonId: lesson.id,
          text: p.text,
          sentences,
          sentenceEnglish: p.sentenceEnglish,
          sentenceAudioKeys: sentences.map((_, i) => sentenceAudioKey(lesson.id, i)),
          audioKey: passageAudioKey(lesson.id),
          phraseTapWordIds: p.phraseTapWordIds.slice(0, p.phraseTaps),
          comprehensionSentence: p.comprehensionSentence,
        },
      ],
    ];
  }),
);

/* ---------- Word / glue references (Arabic-only tiles, listening picks) ---------- */

/** A vetted word or glue word, by ID. */
/**
 * The word's definite form as it is written in vetted text: the first `الـ` token in any vetted phrase,
 * passage or story whose stem is the word itself (a sun letter's added shadda aside), e.g. `nazir` →
 * النَّاظِر, `katib` → الكَاتِب. A pure split of vetted text; `null` when no vetted text has one.
 */
export function definiteForm(wordId: WordId): string | null {
  const word = WORDS[wordId];
  const texts = [
    ...WORD_IDS.map((id) => WORDS[id].phraseVoweled ?? ""),
    ...Object.values(PASSAGES).flatMap((p) => (p ? p.sentences : [])),
    ...Object.values(STORIES).flatMap((s) => (s ? s.sentences.map((x) => x.text) : [])),
  ];
  for (const text of texts) {
    for (const raw of text.split(/\s+/)) {
      const token = stripPunctuation(raw);
      const { article, stem } = splitDefiniteArticle(token);
      if (article && stem.replace(/\u0651/gu, "") === word.voweled.replace(/\u0651/gu, "")) return token;
    }
  }
  return null;
}

/**
 * The word joined to a proclitic `وَ` exactly as a story or phrase card shows it: `وَ` + the word's next token
 * in vetted text (its `الـ` form or the word itself) written with no space, e.g. `katib` → وَالكَاتِب. A pure join
 * of vetted tokens (`phraseChunks` draws the same text); `null` when no vetted text puts `وَ` before the word.
 */
export function joinedWaForm(wordId: WordId): string | null {
  const word = WORDS[wordId];
  const bare = (t: string) => t.replace(/ّ/gu, "");
  const texts = [
    ...WORD_IDS.map((id) => WORDS[id].phraseVoweled ?? ""),
    ...Object.values(STORIES).flatMap((s) => (s ? s.sentences.map((x) => x.text) : [])),
  ];
  for (const text of texts) {
    const tokens = text.split(/\s+/).map(stripPunctuation);
    for (let i = 0; i + 1 < tokens.length; i++) {
      if (tokens[i] !== GLUE_WORDS.wa.text) continue;
      const next = tokens[i + 1];
      const { stem } = splitDefiniteArticle(next);
      if (bare(stem) === bare(word.voweled)) return `${tokens[i]}${next}`;
    }
  }
  return null;
}

export type LexRef = { word: WordId; glue?: never } | { glue: GlueId; word?: never };

/** The vetted Arabic of a word or glue word. */
export const lexText = (ref: LexRef): string => (ref.word ? WORDS[ref.word].voweled : GLUE_WORDS[ref.glue!].text);

/** Its plain-English meaning. */
export const lexEnglish = (ref: LexRef): string => (ref.word ? WORDS[ref.word].english : GLUE_WORDS[ref.glue!].english);

/** Its own clip. */
export const lexAudioKey = (ref: LexRef): string => (ref.word ? wordAudioKey(ref.word) : glueAudioKey(ref.glue!));

/** A stable ID (`word:fatih`, `glue:fi`), also the planner concept the learner needs to have met. */
export const lexId = (ref: LexRef): string => (ref.word ? `word:${ref.word}` : `glue:${ref.glue}`);
