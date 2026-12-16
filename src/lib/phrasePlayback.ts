/**
 * "Hear the whole phrase": each word's own clip, one after another, in logical reading order. A phrase
 * is a vetted string; its words are `splitArabicTokens()` of it, so index 0 is the first word spoken
 * (shown rightmost by `dir="rtl"` — the array is never reversed for layout).
 *
 * `playPhrase` is plain async code with its player, pause and liveness check passed in, so the order it
 * plays in can be unit-tested without a browser. It only ever starts from a tap.
 */
import { joinedAudioKey, passageTokenAudioKey } from "@/data/audioManifest";
import { GLUE_WORDS, WORDS, WORD_IDS } from "@/data/mvpLexicon";
import { splitArabicTokens, splitDefiniteArticle, stripPunctuation } from "@/engine/arabicUtils";
import type { PlayOutcome } from "./audio";

export interface PhraseWord {
  /** 0 = the first word read (rightmost on screen). */
  index: number;
  token: string;
  /** The word's clip, or `null` if it has none (it is then skipped, never guessed). */
  key: string | null;
}

/** The words of a vetted phrase in logical reading order, each with its clip. */
export function phraseWords(phrase: string): PhraseWord[] {
  return splitArabicTokens(phrase).map((token, index) => ({ index, token, key: passageTokenAudioKey(token) }));
}

/** One visual word of a phrase: a word, or a proclitic (`وَ`) written attached to the word after it. */
export interface PhraseChunk {
  /** The words it holds, in reading order (each keeps its own clip). */
  words: readonly PhraseWord[];
  /** What is shown: the words' vetted tokens joined with no space (`وَ` + `الكَاتِب` → `وَالكَاتِب`). */
  text: string;
  /** A joined word's own natural clip (`wa_al_katib`), played instead of its parts one by one; null otherwise. */
  key: string | null;
}

/** Glue words written attached to the next word. */
const ATTACHED_GLUE: ReadonlySet<string> = new Set([GLUE_WORDS.wa.text]);

/** Glue words that lead into the word after them (فِي المَعْلَم, هٰذَا البَاب): a line break never falls between the two. */
const LEADING_GLUE: ReadonlySet<string> = new Set(
  Object.values(GLUE_WORDS)
    .filter((g) => !ATTACHED_GLUE.has(g.text))
    .flatMap((g) => [g.text, ...(g.variants ?? [])]),
);

/**
 * Line-break groups for a sentence's chunks (chunk indices, in reading order): a glue word stays on the same
 * line as the chunk after it (`فِي` + `المَعْلَم`), every other chunk is its own group. Display only: each chunk
 * keeps its own button and clip. `joinedLeads` (phrase cards): a word joined to its `وَ` opens a clause and stays on
 * the same line as the chunk after it too (`وَدَرَسَ` + `الكِتَاب`). `nounPairs` (phrase cards): a bare vetted noun
 * right before a word with `الـ` reads as one unit with it (`مَدْخَل المَكْتَبَة`, the library entrance) and stays with it;
 * a glue word right before such a pair is then its own group, so the pair can wrap together.
 */
export function chunkLineGroups(
  chunks: readonly PhraseChunk[],
  { joinedLeads = false, nounPairs = false }: { joinedLeads?: boolean; nounPairs?: boolean } = {},
): number[][] {
  const groups: number[][] = [];
  let pending: number[] = [];
  chunks.forEach((chunk, i) => {
    pending.push(i);
    const leadsWithWa = joinedLeads && chunk.words.length > 1 && ATTACHED_GLUE.has(chunk.words[0].token);
    const glue = (chunk.words.length === 1 && LEADING_GLUE.has(chunk.words[0].token)) || leadsWithWa;
    const pair = nounPairs && bareNounBeforeDefinite(chunk, chunks[i + 1]);
    // On a phrase card a noun pair outranks the glue rule: فِي ends the first row so مَدْخَل المَكْتَبَة can share
    // the second (two balanced rows on a phone, never المَكْتَبَة alone on a third).
    const beforePair = nounPairs && glue && bareNounBeforeDefinite(chunks[i + 1], chunks[i + 2]);
    if (((glue && !beforePair) || pair) && i < chunks.length - 1) return;
    groups.push(pending);
    pending = [];
  });
  return groups;
}

/** A one-word chunk that is a vetted noun without `الـ` (never a verb), followed by a one-word chunk with `الـ`. */
function bareNounBeforeDefinite(chunk: PhraseChunk, next: PhraseChunk | undefined): boolean {
  if (!next || chunk.words.length !== 1 || next.words.length !== 1) return false;
  const token = stripPunctuation(chunk.words[0].token);
  if (splitDefiniteArticle(token).article) return false;
  const word = WORD_IDS.map((id) => WORDS[id]).find((w) => w.voweled === token);
  return Boolean(word && word.role !== "verb" && splitDefiniteArticle(stripPunctuation(next.words[0].token)).article);
}

/**
 * Display grouping for a phrase plate: a proclitic `وَ` is written joined to the word after it (one visual word,
 * so it is never stranded on its own line), while playback keeps every word's own clip in reading order. A pure
 * join of vetted tokens; nothing is added or re-voweled.
 */
export function phraseChunks(words: readonly PhraseWord[]): PhraseChunk[] {
  const chunks: PhraseWord[][] = [];
  let pending: PhraseWord[] = [];
  for (const word of words) {
    pending.push(word);
    if (ATTACHED_GLUE.has(word.token) && word !== words.at(-1)) continue;
    chunks.push(pending);
    pending = [];
  }
  return chunks.map((group) => {
    const text = group.map((w) => w.token).join("");
    return { words: group, text, key: group.length > 1 ? joinedAudioKey(text) : null };
  });
}

/**
 * What "Hear the whole phrase" plays on a phrase card, in reading order: one entry per chunk, a joined word as
 * its own clip (marked by its first word's index), other words as their own clips.
 */
export function chunkPlayback(chunks: readonly PhraseChunk[]): PhraseWord[] {
  return chunks.flatMap((c) => (c.key ? [{ index: c.words[0].index, token: c.text, key: c.key }] : c.words));
}

/** Silence between two words of a phrase. */
export const PHRASE_GAP_MS = 250;

export interface PhrasePlayer {
  play: (key: string) => Promise<PlayOutcome>;
  pause: (ms: number) => Promise<void>;
  /** False once the learner tapped something else, stepped back, or the step unmounted. */
  alive: () => boolean;
  /** The word now playing (its index), then `null` when the run ends or is cancelled. */
  onWord: (index: number | null) => void;
}

/**
 * Plays `words[0]` → `words[length - 1]`, marking each as it plays. Stops at once (and clears the mark)
 * when `alive()` turns false or a clip is cut off (another sound took over, sound is off, or the browser
 * blocked it). A clip that is only unavailable (no file, no API, no device voice) is skipped, so one
 * missing word never silences the rest of the sentence. Returns how it ended.
 */
export async function playPhrase(words: readonly PhraseWord[], player: PhrasePlayer): Promise<"done" | "cancelled"> {
  let first = true;
  for (const word of words) {
    if (!word.key) continue;
    if (!first) await player.pause(PHRASE_GAP_MS);
    first = false;
    if (!player.alive()) return end(player, "cancelled");
    player.onWord(word.index);
    const outcome = await player.play(word.key);
    if (!player.alive() || (outcome !== "ended" && outcome !== "unavailable")) return end(player, "cancelled");
  }
  return end(player, "done");
}

/** Silence between two sentences of a passage played straight through. */
export const SENTENCE_GAP_MS = 600;

/** A passage player marks the word playing by its sentence and its index in that sentence. */
export interface PassagePlayer extends Omit<PhrasePlayer, "onWord"> {
  onWord: (mark: { sentence: number; index: number } | null) => void;
}

/**
 * "Hear the full passage": sentence 0 → last, each one word 0 → last (`playPhrase`), with a short pause
 * between sentences. Stops at once on the same conditions as `playPhrase`, clearing the mark.
 */
export async function playPassage(sentences: ReadonlyArray<readonly PhraseWord[]>, player: PassagePlayer): Promise<"done" | "cancelled"> {
  let how: "done" | "cancelled" = "done";
  for (const [s, words] of sentences.entries()) {
    if (s > 0) await player.pause(SENTENCE_GAP_MS);
    how = player.alive() ? await playPhrase(words, { ...player, onWord: (i) => (i === null ? undefined : player.onWord({ sentence: s, index: i })) }) : "cancelled";
    if (how === "cancelled") break;
  }
  player.onWord(null);
  return how;
}

function end(player: PhrasePlayer, how: "done" | "cancelled") {
  player.onWord(null);
  return how;
}
