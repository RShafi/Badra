"use client";

/**
 * Global audio mutex (SPEC §8). The ONLY module allowed to create audio elements or touch
 * `speechSynthesis` (enforced by eslint). Fallback chain per clip:
 *   1. `/audio/{key}.mp3`   (only if listed in `/audio/index.json`, so missing files never 404)
 *   2. `POST /api/tts`      (ElevenLabs; a 204 means "not configured" and falls through quietly)
 *   3. `speechSynthesis`    (`ar-SA`)
 * Every new play aborts whatever is playing (singleton AbortController).
 */
import { AUDIO_CLIPS_BY_KEY } from "@/data/audioManifest";

export interface PlayOptions {
  /** Fires when sound actually starts (used to sync the *nuqat* pulse to audio onset). */
  onStart?: () => void;
}

export type PlayOutcome = "ended" | "aborted" | "muted" | "unavailable";

let enabled = true;
let active: AbortController | null = null;
let staticIndex: Promise<ReadonlySet<string>> | null = null;
/** `false` once /api/tts has answered "not configured" or failed, so we stop asking this session. */
let apiAvailable = true;
const apiCache = new Map<string, string>();

export function setAudioEnabled(value: boolean) {
  enabled = value;
  if (!value) stopAudio();
}

export function isAudioEnabled() {
  return enabled;
}

/** Stops any playback in progress. */
export function stopAudio() {
  active?.abort();
  active = null;
}

function loadStaticIndex(): Promise<ReadonlySet<string>> {
  staticIndex ??= fetch("/audio/index.json", { cache: "no-cache" })
    .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
    .then((keys) => new Set(Array.isArray(keys) ? keys : []))
    .catch(() => new Set<string>());
  return staticIndex;
}

/** Plays a URL through one audio element; resolves when it ends or the signal aborts. */
function playUrl(url: string, signal: AbortSignal, onStart?: () => void): Promise<PlayOutcome> {
  return new Promise((resolve, reject) => {
    const el = new Audio(url);
    el.preload = "auto";
    const cleanup = () => {
      el.onended = el.onerror = el.onplaying = null;
      signal.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      el.pause();
      el.removeAttribute("src");
      el.load();
      cleanup();
      resolve("aborted");
    };
    signal.addEventListener("abort", onAbort, { once: true });
    el.onplaying = () => onStart?.();
    el.onended = () => {
      cleanup();
      resolve("ended");
    };
    el.onerror = () => {
      cleanup();
      reject(new Error(`Audio failed: ${url}`));
    };
    el.play().catch((error: unknown) => {
      cleanup();
      reject(error instanceof Error ? error : new Error(String(error)));
    });
  });
}

async function fetchApiClip(key: string, signal: AbortSignal): Promise<string | null> {
  const cached = apiCache.get(key);
  if (cached) return cached;
  if (!apiAvailable) return null;
  const response = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key }),
    signal,
  });
  if (response.status !== 200) {
    apiAvailable = false;
    return null;
  }
  const url = URL.createObjectURL(await response.blob());
  apiCache.set(key, url);
  return url;
}

function speak(text: string, signal: AbortSignal, onStart?: () => void): Promise<PlayOutcome> {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return Promise.resolve("unavailable");
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ar-SA";
    utterance.rate = 0.85;
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (voice) utterance.voice = voice;
    const onAbort = () => {
      synth.cancel();
      resolve("aborted");
    };
    signal.addEventListener("abort", onAbort, { once: true });
    utterance.onstart = () => onStart?.();
    utterance.onend = () => {
      signal.removeEventListener("abort", onAbort);
      resolve("ended");
    };
    utterance.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      resolve("unavailable");
    };
    synth.cancel();
    synth.speak(utterance);
  });
}

/**
 * Plays a manifest clip, cancelling any clip already playing. Never throws: the outcome says what
 * happened, so UI can fall back (e.g. pulse *nuqat* without audio).
 */
export async function playAudio(key: string, options: PlayOptions = {}): Promise<PlayOutcome> {
  const clip = AUDIO_CLIPS_BY_KEY.get(key);
  if (!clip) return "unavailable";
  stopAudio();
  if (!enabled) return "muted";

  const controller = new AbortController();
  active = controller;
  const { signal } = controller;
  const finish = (outcome: PlayOutcome) => {
    if (active === controller) active = null;
    return outcome;
  };

  try {
    const index = await loadStaticIndex();
    if (signal.aborted) return finish("aborted");
    if (index.has(key)) {
      try {
        return finish(await playUrl(`/audio/${key}.mp3`, signal, options.onStart));
      } catch {
        if (signal.aborted) return finish("aborted");
      }
    }

    try {
      const url = await fetchApiClip(key, signal);
      if (signal.aborted) return finish("aborted");
      if (url) return finish(await playUrl(url, signal, options.onStart));
    } catch {
      if (signal.aborted) return finish("aborted");
      apiAvailable = false;
    }

    return finish(await speak(clip.text, signal, options.onStart));
  } catch {
    return finish(signal.aborted ? "aborted" : "unavailable");
  }
}

/* ---------- Battle audio (SPEC §8): Boss Lock-Break + Root Resonance only, max 1 clip / 2500ms ---------- */

export const BATTLE_AUDIO_COOLDOWN_MS = 2500;
let lastBattleClipAt = Number.NEGATIVE_INFINITY;

/** Plays a battle clip unless one started less than 2500ms ago. Returns whether it played. */
export function playBattleAudio(key: string, now: number = performance.now()): boolean {
  if (now - lastBattleClipAt < BATTLE_AUDIO_COOLDOWN_MS) return false;
  lastBattleClipAt = now;
  void playAudio(key);
  return true;
}
