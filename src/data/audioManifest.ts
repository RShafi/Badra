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
 *   sentence  `passage_{lessonId}_s{n}` → one passage sentence (verbatim, with its full stop)
 *   token     `passage_{lessonId}_s{n}_w{m}` → one passage word that has no clip of its own
 *   letter    `letter_{audioId}`      → an isolated letter taught in Lessons 1–2 (its vetted `tts` syllable)
 *
 * Passage words reuse an existing clip when the token (minus its full stop) is exactly a vetted word
 * or glue word; only the `الـ` forms and other unmatched tokens get their own clip.
 */
import { stripPunctuation, splitArabicTokens, splitSentences } from "@/engine/arabicUtils";
import { LESSONS, LETTER_NOTES, taughtLetters } from "./mvpCurriculum";
import { ACOUSTIC_DUELS, GLUE_IDS, GLUE_WORDS, WORD_IDS, WORDS } from "./mvpLexicon";
import type { AcousticDuelId, GlueId, LessonId, WordId } from "./types";

export type AudioClipKind = "word" | "phrase" | "glue" | "duel" | "passage" | "sentence" | "token" | "letter";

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
export const sentenceAudioKey = (lessonId: LessonId, sentence: number) => `passage_${lessonId}_s${sentence}`;
export const letterAudioKey = (letter: string) => (LETTER_NOTES[letter] ? `letter_${LETTER_NOTES[letter].audioId}` : null);

/** Letters with an isolated clip: every focus letter on the path, plus the duel letter `ه`. */
export function lettersWithClips(): string[] {
  const letters = new Set(taughtLetters());
  for (const duel of Object.values(ACOUSTIC_DUELS)) for (const l of duel.contrast) letters.add(l);
  return [...letters].filter((l) => LETTER_NOTES[l]);
}

/** A vetted word / glue clip whose text is exactly this passage token (minus its full stop). */
function existingTokenKey(token: string): string | null {
  const bare = stripPunctuation(token);
  const word = WORD_IDS.find((id) => WORDS[id].voweled === bare);
  if (word) return wordAudioKey(word);
  const glue = GLUE_IDS.find((id) => GLUE_WORDS[id].text === bare);
  return glue ? glueAudioKey(glue) : null;
}

/** One clip per distinct unmatched passage word, named after its first appearance. */
const PASSAGE_TOKEN_KEYS: ReadonlyMap<string, string> = (() => {
  const keys = new Map<string, string>();
  for (const lesson of LESSONS) {
    if (!lesson.passage) continue;
    splitSentences(lesson.passage.text).forEach((sentence, si) =>
      splitArabicTokens(sentence).forEach((token, ti) => {
        const bare = stripPunctuation(token);
        if (!existingTokenKey(token) && !keys.has(bare)) keys.set(bare, `passage_${lesson.id}_s${si}_w${ti}`);
      }),
    );
  }
  return keys;
})();

/** The clip to play for one tapped passage word. */
export function passageTokenAudioKey(token: string): string | null {
  return existingTokenKey(token) ?? PASSAGE_TOKEN_KEYS.get(stripPunctuation(token)) ?? null;
}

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
    if (!lesson.passage) continue;
    clips.push({ key: passageAudioKey(lesson.id), kind: "passage", text: lesson.passage.text });
    splitSentences(lesson.passage.text).forEach((sentence, si) => {
      clips.push({ key: sentenceAudioKey(lesson.id, si), kind: "sentence", text: sentence });
    });
  }
  for (const [text, key] of PASSAGE_TOKEN_KEYS) clips.push({ key, kind: "token", text });
  for (const letter of lettersWithClips()) {
    const tts = LETTER_NOTES[letter].tts;
    if (!tts) throw new Error(`Letter ${letter} has a clip but no vetted tts text.`);
    clips.push({ key: letterAudioKey(letter)!, kind: "letter", text: tts });
  }
  return clips;
}

export const AUDIO_CLIPS: readonly AudioClip[] = buildClips();

export const AUDIO_CLIPS_BY_KEY: ReadonlyMap<string, AudioClip> = new Map(AUDIO_CLIPS.map((c) => [c.key, c]));

/** Keys are file names and URL segments: ASCII letters, digits, `_` and `-` only. */
export const AUDIO_KEY_PATTERN = /^[A-Za-z0-9_-]+$/;
