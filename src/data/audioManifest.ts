/**
 * Audio clip manifest (SPEC §8). Every clip's text is read straight from the vetted data files —
 * nothing here is typed, computed, or re-voweled. Words send their vetted `ttsOverride` verbatim.
 *
 * Keys double as file names: `/public/audio/{key}.mp3`.
 *   word      `{wordId}`              → ttsOverride
 *   phrase    `{wordId}_phrase`       → phraseVoweled (1★)
 *   glue      `glue_{glueId}`         → glue word text
 *   duel      `{duelId}_{pair}_{side}`→ acoustic-duel syllable
 *   passage   `passage_{lessonId}`    → mini-passage text
 */
import { LESSONS } from "./mvpCurriculum";
import { ACOUSTIC_DUELS, GLUE_IDS, GLUE_WORDS, WORD_IDS, WORDS } from "./mvpLexicon";
import type { AcousticDuelId, GlueId, LessonId, WordId } from "./types";

export type AudioClipKind = "word" | "phrase" | "glue" | "duel" | "passage";

export interface AudioClip {
  key: string;
  kind: AudioClipKind;
  /** Exact text sent to TTS. */
  text: string;
}

export const wordAudioKey = (id: WordId) => id;
export const phraseAudioKey = (id: WordId) => `${id}_phrase`;
export const glueAudioKey = (id: GlueId) => `glue_${id}`;
export const duelAudioKey = (duel: AcousticDuelId, pair: number, side: 0 | 1) => `${duel}_${pair}_${side}`;
export const passageAudioKey = (lessonId: LessonId) => `passage_${lessonId}`;

function buildClips(): AudioClip[] {
  const clips: AudioClip[] = [];
  for (const id of WORD_IDS) {
    const w = WORDS[id];
    clips.push({ key: wordAudioKey(id), kind: "word", text: w.ttsOverride });
    clips.push({ key: phraseAudioKey(id), kind: "phrase", text: w.phraseVoweled });
  }
  for (const id of GLUE_IDS) clips.push({ key: glueAudioKey(id), kind: "glue", text: GLUE_WORDS[id].text });
  for (const duel of Object.values(ACOUSTIC_DUELS)) {
    duel.pairs.forEach((pair, i) => {
      clips.push({ key: duelAudioKey(duel.id, i, 0), kind: "duel", text: pair[0] });
      clips.push({ key: duelAudioKey(duel.id, i, 1), kind: "duel", text: pair[1] });
    });
  }
  for (const lesson of LESSONS) {
    if (lesson.passage) clips.push({ key: passageAudioKey(lesson.id), kind: "passage", text: lesson.passage.text });
  }
  return clips;
}

export const AUDIO_CLIPS: readonly AudioClip[] = buildClips();

export const AUDIO_CLIPS_BY_KEY: ReadonlyMap<string, AudioClip> = new Map(AUDIO_CLIPS.map((c) => [c.key, c]));

/** Keys are file names and URL segments: ASCII letters, digits, `_` and `-` only. */
export const AUDIO_KEY_PATTERN = /^[A-Za-z0-9_-]+$/;
