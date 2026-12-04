/**
 * Lexicon — words, glue words, phrases and passages as entities that reference `rootId` and
 * `patternId`. A wrapper over the vetted `mvpLexicon.ts` / `mvpCurriculum.ts` (still the files SPEC
 * §7 is checked against), so existing imports keep working; new code reads from here.
 */
import { splitSentences } from "@/engine/arabicUtils";
import { passageAudioKey, phraseAudioKey, sentenceAudioKey } from "../audioKeys";
import { LESSONS } from "../mvpCurriculum";
import { WORD_IDS, WORDS } from "../mvpLexicon";
import type { LessonId, WordId } from "../types";

export {
  ACOUSTIC_DUELS,
  COUSIN_FOIL_SETS,
  DEFINITE_PREFIX,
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
