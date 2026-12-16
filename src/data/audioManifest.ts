/**
 * Audio clip manifest (SPEC §8), derived automatically from the entity tables — `letters`, `vowels` and
 * the `lexicon` (words, phrases, glue words, duels, passages). Every clip's text is read from the vetted
 * data; nothing here is typed, computed or re-voweled. Adding a letter, a vowel-card syllable or a word
 * to the tables adds its clip; `scripts/generate-audio.ts` voices whatever is missing.
 *
 * Keys double as file names: `/public/audio/{key}.mp3`.
 *   word      `{wordId}`               → ttsOverride
 *   phrase    `{wordId}_phrase`        → phraseVoweled (1★)
 *   glue      `glue_{glueId}`          → glue word text
 *   glue      `glue_{variantClip}`     → a glue word's vetted in-phrase variant (`glue_mina` → مِنَ before الـ)
 *   article   `al`                     → the article prefix الـ on its own (`DEFINITE_PREFIX.tts`)
 *   duel      `{duelId}_{pair}_{side}` → acoustic-duel syllable
 *   passage   `passage_{lessonId}`     → mini-passage text
 *   sentence  `passage_{lessonId}_s{n}` → one passage sentence (verbatim, with its full stop)
 *   token     `passage_{lessonId}_s{n}_w{m}` → one passage word that has no clip of its own
 *   token     `story_{lessonId}_s{n}_w{m}`   → one story word that no word, glue or passage clip covers
 *   letter    `letter_{letterId}`      → a letter's vetted `tts` syllable (letter + fatha; alif = آ)
 *   syllable  `syl_{name}`             → a vowel-card syllable, sliced from a vetted word
 *   contrast  `contrast_{sideId}`      → an ear-contrast syllable (owner-supplied, `EAR_CONTRASTS`)
 *   token     `wa_{wordId}` / `wa_al_{wordId}` → a phrase's proclitic وَ joined to the next word (`وَالكَاتِب`), one
 *             natural clip for the joined word a phrase card shows (`phraseChunks`); a pure join of vetted tokens
 *
 * Passage words reuse an existing clip when the token (minus its full stop) is exactly a vetted word
 * or glue word; only the `الـ` forms and other unmatched tokens get their own clip.
 */
import { splitDefiniteArticle, stripPunctuation, splitArabicTokens } from "@/engine/arabicUtils";
import { ARTICLE_AUDIO_KEY, contrastAudioKey, duelAudioKey, glueAudioKey, glueVariantAudioKey, phraseAudioKey, syllableAudioKey, wordAudioKey } from "./audioKeys";
import { LETTERS_WITH_CLIPS, letterByGlyph } from "./entities/letters";
import { ACOUSTIC_DUELS, DEFINITE_PREFIX, EAR_CONTRASTS, GLUE_IDS, GLUE_WORDS, PASSAGES, STORIES, WORD_IDS, WORDS, definiteForm } from "./entities/lexicon";
import { DEFINITE_FORM_WORDS } from "./mvpLexicon";
import type { WordId } from "./types";
import { sliceText, vowelSyllables } from "./entities/vowels";

export {
  ARTICLE_AUDIO_KEY,
  AUDIO_KEY_PATTERN,
  contrastAudioKey,
  duelAudioKey,
  glueAudioKey,
  passageAudioKey,
  phraseAudioKey,
  sentenceAudioKey,
  syllableAudioKey,
  wordAudioKey,
} from "./audioKeys";

export type AudioClipKind = "word" | "phrase" | "glue" | "article" | "duel" | "passage" | "sentence" | "token" | "letter" | "syllable" | "contrast";

export interface AudioClip {
  key: string;
  kind: AudioClipKind;
  /** Exact text sent to TTS. */
  text: string;
}

/** The isolated clip for a letter glyph (`ب` → `letter_ba`), if it has one. */
export const letterAudioKey = (glyph: string): string | null => letterByGlyph(glyph)?.audioKey ?? null;

/** A vetted word / glue clip whose text is exactly this passage token (minus its full stop). */
function existingTokenKey(token: string): string | null {
  const bare = stripPunctuation(token);
  const word = WORD_IDS.find((id) => WORDS[id].voweled === bare);
  if (word) return wordAudioKey(word);
  const glue = GLUE_IDS.find((id) => GLUE_WORDS[id].text === bare);
  if (glue) return glueAudioKey(glue);
  for (const id of GLUE_IDS) {
    const i = GLUE_WORDS[id].variants?.indexOf(bare) ?? -1;
    const clip = i >= 0 ? GLUE_WORDS[id].variantClips?.[i] : undefined;
    if (clip) return glueVariantAudioKey(clip);
  }
  return null;
}

/**
 * One clip per distinct unmatched passage word, named after its first appearance. Story words come
 * after every passage word, so a story never renames a passage clip: it reuses one whenever the text
 * matches and only adds a `story_…` clip for a word nothing covers yet.
 */
const PASSAGE_TOKEN_KEYS: ReadonlyMap<string, string> = (() => {
  const keys = new Map<string, string>();
  const collect = (prefix: string, sentences: readonly string[]) =>
    sentences.forEach((sentence, si) =>
      splitArabicTokens(sentence).forEach((token, ti) => {
        const bare = stripPunctuation(token);
        if (!existingTokenKey(token) && !keys.has(bare)) keys.set(bare, `${prefix}_s${si}_w${ti}`);
      }),
    );
  for (const passage of Object.values(PASSAGES)) if (passage) collect(`passage_${passage.lessonId}`, passage.sentences);
  // A definite form a lesson shows on its own (`DEFINITE_FORM_WORDS`) that no passage clip covers gets its own
  // clip, `al_{wordId}` (النَّاظِر → `al_nazir`), so every phrase card with that token plays it too. It comes
  // before the stories, so a story that reads the form (L2-P's النَّاظِر) reuses that clip and never renames it.
  for (const id of DEFINITE_FORM_WORDS) {
    const token = definiteForm(id);
    if (token && !existingTokenKey(token) && !keys.has(token)) keys.set(token, `al_${id}`);
  }
  for (const story of Object.values(STORIES)) if (story) collect(`story_${story.lessonId}`, story.sentences.map((s) => s.text));
  return keys;
})();

/**
 * Joined-word clips: in every vetted phrase, a proclitic `وَ` and the word after it (written as one word on a
 * phrase card) get one natural clip, keyed by that word: `wa_{wordId}`, or `wa_al_{wordId}` after `الـ`
 * (`وَالكَاتِب` → `wa_al_katib`). The text is the two vetted tokens joined with no space.
 */
const JOINED_KEYS: ReadonlyMap<string, string> = (() => {
  const keys = new Map<string, string>();
  for (const id of WORD_IDS) {
    const tokens = splitArabicTokens(WORDS[id].phraseVoweled ?? "");
    tokens.forEach((token, i) => {
      const next = tokens[i + 1];
      if (token !== GLUE_WORDS.wa.text || !next) return;
      const bare = stripPunctuation(next);
      const { article, stem } = splitDefiniteArticle(bare);
      const word = WORD_IDS.find((w) => WORDS[w].voweled === stem);
      if (word) keys.set(`${token}${bare}`, article ? `wa_al_${word}` : `wa_${word}`);
    });
  }
  return keys;
})();

/** The single clip for a joined phrase word (`وَالكَاتِب` → `wa_al_katib`), if it has one. */
export function joinedAudioKey(text: string): string | null {
  return JOINED_KEYS.get(text) ?? null;
}

/**
 * Clips in the manifest whose MP3 has not been generated yet (owner-approved): they play through
 * `/api/tts`, then the device voice, until `scripts/generate-audio.ts` voices them. The validator
 * accepts a missing MP3 only for these, and fails once one exists, so the entry is dropped then.
 */
export const CLIPS_AWAITING_VOICE: ReadonlySet<string> = new Set<string>();

/** The clip to play for one tapped passage or phrase word. */
export function passageTokenAudioKey(token: string): string | null {
  return existingTokenKey(token) ?? PASSAGE_TOKEN_KEYS.get(stripPunctuation(token)) ?? null;
}

/** The clip for a word's definite form (`definiteForm`): an existing passage / story clip, or its own `al_{wordId}`. */
export function definiteAudioKey(wordId: WordId): string | null {
  const token = definiteForm(wordId);
  return token ? passageTokenAudioKey(token) : null;
}

function buildClips(): AudioClip[] {
  const clips: AudioClip[] = [];
  // Lexicon: words + their phrases, glue words, duel syllables, passages.
  for (const id of WORD_IDS) {
    const w = WORDS[id];
    clips.push({ key: wordAudioKey(id), kind: "word", text: w.ttsOverride });
    clips.push({ key: phraseAudioKey(id), kind: "phrase", text: w.phraseVoweled });
  }
  for (const id of GLUE_IDS) {
    const g = GLUE_WORDS[id];
    clips.push({ key: glueAudioKey(id), kind: "glue", text: g.text });
    g.variantClips?.forEach((clip, i) => {
      if (g.variants?.[i]) clips.push({ key: glueVariantAudioKey(clip), kind: "glue", text: g.variants[i] });
    });
  }
  clips.push({ key: ARTICLE_AUDIO_KEY, kind: "article", text: DEFINITE_PREFIX.tts });
  for (const duel of Object.values(ACOUSTIC_DUELS)) {
    duel.pairs.forEach((pair, i) => {
      clips.push({ key: duelAudioKey(duel.id, i, 0), kind: "duel", text: pair[0] });
      clips.push({ key: duelAudioKey(duel.id, i, 1), kind: "duel", text: pair[1] });
    });
  }
  for (const passage of Object.values(PASSAGES)) {
    if (!passage) continue;
    clips.push({ key: passage.audioKey, kind: "passage", text: passage.text });
    passage.sentences.forEach((sentence, si) => clips.push({ key: passage.sentenceAudioKeys[si], kind: "sentence", text: sentence }));
  }
  for (const [text, key] of PASSAGE_TOKEN_KEYS) clips.push({ key, kind: "token", text });
  for (const [text, key] of JOINED_KEYS) clips.push({ key, kind: "token", text });
  // Letters: every letter with a vetted tts syllable.
  for (const letter of LETTERS_WITH_CLIPS) clips.push({ key: letter.audioKey!, kind: "letter", text: letter.tts! });
  // Vowels: each vowel-card syllable sliced from a vetted word.
  for (const slice of vowelSyllables()) clips.push({ key: syllableAudioKey(slice.name), kind: "syllable", text: sliceText(slice) });
  // Ear contrasts: each side's owner-supplied syllable (a hard letter vs. the plain sound it is not).
  for (const pair of Object.values(EAR_CONTRASTS)) {
    for (const side of [pair.plain, pair.hard]) clips.push({ key: contrastAudioKey(side.id), kind: "contrast", text: side.text });
  }
  return clips;
}

export const AUDIO_CLIPS: readonly AudioClip[] = buildClips();

export const AUDIO_CLIPS_BY_KEY: ReadonlyMap<string, AudioClip> = new Map(AUDIO_CLIPS.map((c) => [c.key, c]));
