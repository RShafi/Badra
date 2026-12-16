/**
 * Shared ElevenLabs request (server / Node only). Used by `/api/tts` and `scripts/generate-audio.ts`
 * so both send the vetted text identically. The text itself is passed through untouched; isolated
 * words and syllables get fixed carrier context (`TTS_CONTEXT`) so they're read as Arabic words with
 * natural, finished prosody instead of a clipped or rising one-word utterance.
 */
import type { AudioClipKind } from "@/data/audioManifest";
import { TTS_CONTEXT } from "@/data/mvpLexicon";

/** v0.1.7: Eleven v4 (verified for the project's Arabic voice). Override per run with `--model=`. */
export const ELEVENLABS_MODEL_ID = "eleven_v4";

/** Force Arabic text normalization / pronunciation. */
export const ELEVENLABS_LANGUAGE_CODE = "ar";

/**
 * SPEC §10B: steadier delivery with no style exaggeration, so isolated words end cleanly (no trailing
 * vocal fry on a final voiced stop such as `ب`).
 */
export const ELEVENLABS_VOICE_SETTINGS = { stability: 0.7, similarity_boost: 0.75, style: 0 } as const;

const OUTPUT_FORMAT = "mp3_44100_128";

export interface ElevenLabsConfig {
  apiKey: string;
  voiceId: string;
}

export function readElevenLabsConfig(env: Record<string, string | undefined>): ElevenLabsConfig | null {
  const apiKey = env.ELEVENLABS_API_KEY?.trim();
  const voiceId = env.ELEVENLABS_VOICE_ID?.trim();
  return apiKey && voiceId ? { apiKey, voiceId } : null;
}

/** Text spoken before / after the clip (conditions prosody; not voiced into the clip). */
export interface SpeechContext {
  previous: string;
  next: string;
}

export interface SpeechOptions {
  modelId?: string;
  context?: SpeechContext;
  signal?: AbortSignal;
}

/** Clips that are one word or syllable on its own (vs. a phrase, sentence or passage). */
export function isIsolatedClip(kind: AudioClipKind): boolean {
  return kind === "word" || kind === "glue" || kind === "article" || kind === "duel" || kind === "letter" || kind === "token" || kind === "syllable" || kind === "contrast";
}

/** The vetted carrier context for an isolated clip; `undefined` for phrases, sentences and passages. */
export function contextFor(kind: AudioClipKind): SpeechContext | undefined {
  return isIsolatedClip(kind) ? { previous: TTS_CONTEXT.previous, next: TTS_CONTEXT.next } : undefined;
}

function requestBody(text: string, { modelId = ELEVENLABS_MODEL_ID, context }: SpeechOptions) {
  return JSON.stringify({
    text,
    model_id: modelId,
    language_code: ELEVENLABS_LANGUAGE_CODE,
    voice_settings: ELEVENLABS_VOICE_SETTINGS,
    ...(context ? { previous_text: context.previous, next_text: context.next } : {}),
  });
}

async function post(config: ElevenLabsConfig, path: string, body: string, accept: string, signal?: AbortSignal): Promise<Response> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(config.voiceId)}${path}?output_format=${OUTPUT_FORMAT}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": config.apiKey, "Content-Type": "application/json", Accept: accept },
    body,
    signal,
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`ElevenLabs ${response.status}: ${detail.slice(0, 200)}`);
  }
  return response;
}

/** Returns MP3 bytes for `text`, or throws with the API's status. */
export async function synthesizeSpeech(config: ElevenLabsConfig, text: string, options: SpeechOptions = {}): Promise<ArrayBuffer> {
  const response = await post(config, "", requestBody(text, options), "audio/mpeg", options.signal);
  return response.arrayBuffer();
}

export interface CharacterAlignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

/** MP3 bytes plus per-character timings (`/with-timestamps`). */
export async function synthesizeWithTimestamps(
  config: ElevenLabsConfig,
  text: string,
  options: SpeechOptions = {},
): Promise<{ audio: Uint8Array; alignment: CharacterAlignment }> {
  const response = await post(config, "/with-timestamps", requestBody(text, options), "application/json", options.signal);
  const json = (await response.json()) as { audio_base64?: string; alignment?: CharacterAlignment | null };
  if (!json.audio_base64 || !json.alignment) throw new Error("ElevenLabs with-timestamps: missing audio or alignment.");
  return { audio: Uint8Array.from(Buffer.from(json.audio_base64, "base64")), alignment: json.alignment };
}

/** The carrier sentence a word is voiced inside for slicing: `الكلمة هي {word}، والآن نكمل.` */
export function carrierText(word: string): string {
  return `${TTS_CONTEXT.carrierBefore}${word}${TTS_CONTEXT.carrierAfter}`;
}

/**
 * Where `word` sits in a carrier sentence's alignment: the start of its first character and the end
 * of its last (harakat included). Searches after the fixed lead-in so a repeat can't match early.
 */
export function wordSpan(alignment: CharacterAlignment, word: string): { start: number; end: number } | null {
  const spoken = alignment.characters.join("");
  const from = spoken.indexOf(TTS_CONTEXT.carrierBefore.trim());
  const at = spoken.indexOf(word, from < 0 ? 0 : from + TTS_CONTEXT.carrierBefore.trim().length);
  if (at < 0) return null;
  // Map string offsets back to alignment indexes (characters are usually single code units).
  let offset = 0;
  let first = -1;
  let last = -1;
  for (const [i, ch] of alignment.characters.entries()) {
    const next = offset + ch.length;
    if (first < 0 && next > at) first = i;
    if (next >= at + word.length) {
      last = i;
      break;
    }
    offset = next;
  }
  if (first < 0 || last < 0) return null;
  return { start: alignment.character_start_times_seconds[first], end: alignment.character_end_times_seconds[last] };
}
