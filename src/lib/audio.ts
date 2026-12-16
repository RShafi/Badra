"use client";

/**
 * Global audio mutex (SPEC §8). The ONLY module allowed to create audio elements or touch
 * `speechSynthesis` (enforced by eslint). Fallback chain per clip:
 *   1. `/audio/{key}.mp3`   (only if listed in `/audio/index.json`, so missing files never 404)
 *   2. `POST /api/tts`      (ElevenLabs; a 204 means "not configured" and falls through quietly)
 *   3. `speechSynthesis`    (`ar-SA`)
 * Every new play aborts whatever is playing (singleton AbortController).
 *
 * iOS Safari: static clips play through ONE shared <audio> element. The first tap anywhere (a global
 * capture listener, so `Start Lesson`, `Continue` and `Replay` all count) plays a silent clip on it,
 * which unlocks it for later effect-driven plays. If a play is still refused, the status flips to
 * `blocked` so the Speaker buttons can light up and ask for a tap.
 * Static URLs carry `?v=${AUDIO_VERSION}` so re-voiced MP3s are never served from a stale cache.
 */
import { AUDIO_CLIPS_BY_KEY } from "@/data/audioManifest";

/** Bump when MP3s are re-voiced, so browsers fetch fresh files. */
export const AUDIO_VERSION = 10;

export const staticClipUrl = (key: string) => `/audio/${key}.mp3?v=${AUDIO_VERSION}`;

/* ---------- Status (autoplay blocked / no Arabic voice) ---------- */

export interface AudioStatus {
  /** The browser refused to start a clip without a tap (iOS autoplay policy). */
  blocked: boolean;
  /** A clip fell back to speechSynthesis and the device has no Arabic voice. */
  noArabicVoice: boolean;
}

let status: AudioStatus = { blocked: false, noArabicVoice: false };
const listeners = new Set<() => void>();

function setStatus(patch: Partial<AudioStatus>) {
  const next = { ...status, ...patch };
  if (next.blocked === status.blocked && next.noArabicVoice === status.noArabicVoice) return;
  status = next;
  for (const l of listeners) l();
}

export function getAudioStatus(): AudioStatus {
  return status;
}

export function subscribeAudioStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_STATUS: AudioStatus = { blocked: false, noArabicVoice: false };
export const getServerAudioStatus = () => SERVER_STATUS;

/* ---------- The shared element + gesture unlock ---------- */

/** A zero-length WAV: playing it inside a tap unlocks the element on iOS. */
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
let sharedEl: HTMLAudioElement | null = null;
let unlocked = false;

function element(): HTMLAudioElement {
  sharedEl ??= new Audio();
  sharedEl.preload = "auto";
  return sharedEl;
}

/**
 * Unlocks audio from inside a user gesture. Safe to call from any tap handler; the global listener
 * below already calls it on every tap until it succeeds.
 */
export function primeAudio() {
  if (typeof window === "undefined") return;
  if (status.blocked) setStatus({ blocked: false });
  if (unlocked || active) return;
  const el = element();
  el.src = SILENT_WAV;
  el.play()
    .then(() => {
      unlocked = true;
    })
    .catch(() => {});
  // Wake speechSynthesis inside the gesture as well (iOS keeps it silent otherwise).
  window.speechSynthesis?.resume?.();
}

if (typeof window !== "undefined") {
  const onGesture = () => {
    primeAudio();
    if (unlocked) {
      window.removeEventListener("pointerdown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
    }
  };
  window.addEventListener("pointerdown", onGesture, true);
  window.addEventListener("keydown", onGesture, true);
}

export interface PlayOptions {
  /** Fires when sound actually starts (used to sync the *nuqat* pulse to audio onset). */
  onStart?: () => void;
}

export type PlayOutcome = "ended" | "aborted" | "muted" | "unavailable" | "blocked";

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

/** Plays a URL through the shared audio element; resolves when it ends or the signal aborts. */
function playUrl(url: string, signal: AbortSignal, onStart?: () => void): Promise<PlayOutcome> {
  return new Promise((resolve, reject) => {
    const el = element();
    el.pause();
    el.src = url;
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
    el.onplaying = () => {
      setStatus({ blocked: false });
      onStart?.();
    };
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
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        // Autoplay refused: say so (the Speaker lights up) instead of falling through to the API.
        setStatus({ blocked: true });
        resolve("blocked");
        return;
      }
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
    const voices = synth.getVoices();
    const voice = voices.find((v) => v.lang.toLowerCase() === "ar-sa") ?? voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (voice) utterance.voice = voice;
    // Voices load asynchronously; only report "no Arabic voice" once the list has actually loaded.
    else if (voices.length > 0) setStatus({ noArabicVoice: true });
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
        const outcome = await playUrl(staticClipUrl(key), signal, options.onStart);
        if (outcome === "blocked") return finish("blocked");
        return finish(outcome);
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

/* ---------- Vault cues (SPEC §8, §10C): Boss Lock-Break only, max 1 clip / 2500ms ---------- */

export const VAULT_CUE_COOLDOWN_MS = 2500;
let lastCueAt = Number.NEGATIVE_INFINITY;

/** Plays a Vault cue clip unless one started less than 2500ms ago. Returns whether it played. */
export function playVaultCue(key: string, now: number = performance.now()): boolean {
  if (now - lastCueAt < VAULT_CUE_COOLDOWN_MS) return false;
  lastCueAt = now;
  void playAudio(key);
  return true;
}
