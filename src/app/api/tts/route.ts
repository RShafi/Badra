/**
 * ElevenLabs fallback (SPEC §8): `/audio/{key}.mp3` → **`/api/tts`** → `speechSynthesis`.
 * Accepts only a manifest key, never free text, so the route can only ever voice vetted Arabic
 * and can't be used to spend the API key on arbitrary input. Same request as the static clips: Eleven v4,
 * `language_code: "ar"`, and carrier context for isolated words / syllables.
 *
 * Responses: 200 audio/mpeg · 204 TTS not configured (client falls through quietly) ·
 * 400 bad body · 404 unknown key · 502 upstream failure.
 */
import { AUDIO_CLIPS_BY_KEY, AUDIO_KEY_PATTERN } from "@/data/audioManifest";
import { contextFor, readElevenLabsConfig, synthesizeSpeech } from "@/lib/elevenLabs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { key?: unknown } | null;
  const key = typeof body?.key === "string" ? body.key : null;
  if (!key || !AUDIO_KEY_PATTERN.test(key)) return Response.json({ error: "Expected { key }." }, { status: 400 });

  const clip = AUDIO_CLIPS_BY_KEY.get(key);
  if (!clip) return Response.json({ error: "Unknown audio key." }, { status: 404 });

  const config = readElevenLabsConfig(process.env);
  if (!config) return new Response(null, { status: 204 });

  try {
    const audio = await synthesizeSpeech(config, clip.text, { context: contextFor(clip.kind), signal: request.signal });
    return new Response(audio, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" },
    });
  } catch (error) {
    console.error("[api/tts]", error instanceof Error ? error.message : error);
    return Response.json({ error: "TTS failed." }, { status: 502 });
  }
}
