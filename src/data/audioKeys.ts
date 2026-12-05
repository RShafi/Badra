/**
 * Audio clip keys (SPEC §8). Keys double as file names (`/public/audio/{key}.mp3`), so they are ASCII
 * only. Kept dependency-free so the entity tables and the clip manifest can both use them.
 */
import type { AcousticDuelId, GlueId, LessonId, WordId } from "./types";

export const wordAudioKey = (id: WordId) => id;
export const phraseAudioKey = (id: WordId) => `${id}_phrase`;
export const glueAudioKey = (id: GlueId) => `glue_${id}`;
export const duelAudioKey = (duel: AcousticDuelId, pair: number, side: 0 | 1) => `${duel}_${pair}_${side}`;
export const passageAudioKey = (lessonId: LessonId) => `passage_${lessonId}`;
export const sentenceAudioKey = (lessonId: LessonId, sentence: number) => `passage_${lessonId}_s${sentence}`;
/** Isolated-letter clip, by letter entity id (`letter_ba`). */
export const letterIdAudioKey = (letterId: string) => `letter_${letterId}`;
/** The definite-article prefix `الـ` on its own (its vetted spoken form, `DEFINITE_PREFIX.tts`). */
export const ARTICLE_AUDIO_KEY = "al";
/** A vowel-card syllable clip (`syl_taa`). */
export const syllableAudioKey = (name: string) => `syl_${name}`;

/** Keys are file names and URL segments: ASCII letters, digits, `_` and `-` only. */
export const AUDIO_KEY_PATTERN = /^[A-Za-z0-9_-]+$/;
