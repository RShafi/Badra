/**
 * "Hear the whole phrase": each word's own clip, one after another, in logical reading order. A phrase
 * is a vetted string; its words are `splitArabicTokens()` of it, so index 0 is the first word spoken
 * (shown rightmost by `dir="rtl"` — the array is never reversed for layout).
 *
 * `playPhrase` is plain async code with its player, pause and liveness check passed in, so the order it
 * plays in can be unit-tested without a browser. It only ever starts from a tap.
 */
import { passageTokenAudioKey } from "@/data/audioManifest";
import { splitArabicTokens } from "@/engine/arabicUtils";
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

function end(player: PhrasePlayer, how: "done" | "cancelled") {
  player.onWord(null);
  return how;
}
