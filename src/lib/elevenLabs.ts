/**
 * Shared ElevenLabs request (server / Node only). Used by `/api/tts` and `scripts/generate-audio.ts`
 * so both send the vetted text identically. The text is passed through untouched.
 */
export const ELEVENLABS_MODEL_ID = "eleven_multilingual_v2";

/**
 * SPEC §10B: steadier delivery with no style exaggeration, so isolated words end cleanly (no trailing
 * vocal fry on a final voiced stop such as `ب`).
 */
export const ELEVENLABS_VOICE_SETTINGS = { stability: 0.7, similarity_boost: 0.75, style: 0 } as const;

export interface ElevenLabsConfig {
  apiKey: string;
  voiceId: string;
}

export function readElevenLabsConfig(env: Record<string, string | undefined>): ElevenLabsConfig | null {
  const apiKey = env.ELEVENLABS_API_KEY?.trim();
  const voiceId = env.ELEVENLABS_VOICE_ID?.trim();
  return apiKey && voiceId ? { apiKey, voiceId } : null;
}

/** Returns MP3 bytes for `text`, or throws with the API's status. */
export async function synthesizeSpeech(config: ElevenLabsConfig, text: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(config.voiceId)}?output_format=mp3_44100_128`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": config.apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: ELEVENLABS_MODEL_ID,
      voice_settings: ELEVENLABS_VOICE_SETTINGS,
    }),
    signal,
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`ElevenLabs ${response.status}: ${detail.slice(0, 200)}`);
  }
  return response.arrayBuffer();
}
