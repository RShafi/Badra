/**
 * Static MP3 generator (SPEC §8, §10B).
 * Run: npx tsx scripts/generate-audio.ts [--dry-run] [--force] [--keys=bab,kitab,...] [--model=eleven_v4] [--slice]
 *
 * - `--keys=a,b` limits the run to those manifest keys (unknown keys are an error).
 * - `--force` regenerates the selected clips even if their MP3 already exists. Without `--keys` it
 *   regenerates every clip, so pair it with `--keys` to re-voice specific words.
 * - `--model=` overrides the ElevenLabs model (default `eleven_v4`).
 * - `--slice` (opt-in, needs `--keys`; off by default since the v0.1.8 audio pass): carrier mode for the
 *   `--keys` clips. The word is voiced inside `الكلمة هي {word}، والآن نكمل.` via `/with-timestamps`, its
 *   span is found in the character alignment, and ffmpeg cuts it out (30 ms head pad, 60 ms tail pad,
 *   20 ms fade-out). Harakat throw the character alignment off, so slices can cut mid-syllable: every
 *   clip is voiced on its own (context mode) unless you ask for this. Without ffmpeg (`FFMPEG_PATH` →
 *   `ffmpeg-static` → `PATH`) those clips fall back to context mode with a warning.
 * - `--dry-run` lists what would be generated without calling the API.
 *
 * Every request sends `language_code: "ar"` and voice settings 0.70 / 0.75 / 0.0. Isolated words and
 * syllables also send `previous_text` / `next_text` from TTS_CONTEXT (context mode). Letter clips send
 * the letter's vetted open syllable (letter + fatha, alif = آ), never a bare consonant or a word.
 * Imports the vetted data files directly (via the clip manifest); keeps no Arabic of its own. Writes
 * `/public/audio/{key}.mp3` and rewrites `/public/audio/index.json` (the clips on disk).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AUDIO_CLIPS, AUDIO_CLIPS_BY_KEY, type AudioClip } from "../src/data/audioManifest";
import { LETTERS_WITH_CLIPS } from "../src/data/entities/letters";
import { LESSONS } from "../src/data/mvpCurriculum";
import { WORD_IDS, WORDS } from "../src/data/mvpLexicon";
import {
  ELEVENLABS_MODEL_ID,
  carrierText,
  contextFor,
  readElevenLabsConfig,
  synthesizeSpeech,
  synthesizeWithTimestamps,
  wordSpan,
  type ElevenLabsConfig,
} from "../src/lib/elevenLabs";

const ROOT = join(__dirname, "..");
const AUDIO_DIR = join(ROOT, "public", "audio");
const INDEX_FILE = join(AUDIO_DIR, "index.json");

const HEAD_PAD_S = 0.03;
const TAIL_PAD_S = 0.06;
const FADE_OUT_S = 0.02;

const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const dryRun = args.includes("--dry-run");
const force = args.includes("--force");
const sliceFlag = args.includes("--slice");
const modelId = flag("model")?.trim() || ELEVENLABS_MODEL_ID;
const onlyKeys = flag("keys")?.split(",").map((k) => k.trim()).filter(Boolean) ?? null;

function loadEnv() {
  const file = join(ROOT, ".env.local");
  if (existsSync(file)) process.loadEnvFile(file);
}

/** Guard: the manifest must still be a verbatim view of the data files. */
function assertVerbatim() {
  for (const id of WORD_IDS) {
    if (AUDIO_CLIPS_BY_KEY.get(id)?.text !== WORDS[id].ttsOverride) throw new Error(`Clip ${id} drifted from ttsOverride.`);
  }
  // Letter clips: one open syllable (letter + fatha; alif = آ). A bare consonant makes the voice guess a
  // vowel, and anything longer is a word, not a letter.
  for (const letter of LETTERS_WITH_CLIPS) {
    const clip = AUDIO_CLIPS_BY_KEY.get(letter.audioKey ?? "");
    const want = letter.id === "alif" ? "آ" : `${letter.glyph}َ`;
    if (!clip || clip.kind !== "letter" || clip.text !== letter.tts || clip.text !== want) throw new Error(`Letter clip ${letter.audioKey} must send "${want}", got "${clip?.text}".`);
  }
  const passages = LESSONS.filter((l) => l.passage).length;
  if (AUDIO_CLIPS.filter((c) => c.kind === "passage").length !== passages) throw new Error("Passage clips are missing.");
}

function writeIndex() {
  const keys = readdirSync(AUDIO_DIR)
    .filter((f) => f.endsWith(".mp3"))
    .map((f) => f.slice(0, -4))
    .filter((k) => AUDIO_CLIPS_BY_KEY.has(k))
    .sort();
  writeFileSync(INDEX_FILE, `${JSON.stringify(keys, null, 2)}\n`);
  return keys.length;
}

/** Whether `bin` runs and can encode MP3 with an `afade` filter. */
function ffmpegWorks(bin: string): boolean {
  const run = spawnSync(bin, ["-hide_banner", "-encoders"], { encoding: "utf8" });
  if (run.error || run.status !== 0 || !/libmp3lame/.test(run.stdout)) return false;
  const filters = spawnSync(bin, ["-hide_banner", "-filters"], { encoding: "utf8" });
  return /\bafade\b/.test(filters.stdout ?? "");
}

/**
 * The first working ffmpeg, in order: `FFMPEG_PATH`, the portable binary from the `ffmpeg-static`
 * devDependency (so slicing works on a fresh clone with no system install), then `ffmpeg` on PATH.
 */
async function findFfmpeg(): Promise<string | null> {
  const ffmpegStatic = await import("ffmpeg-static").then((m) => m.default as unknown as string | null).catch(() => null);
  const candidates = [process.env.FFMPEG_PATH?.trim(), ffmpegStatic ?? undefined, "ffmpeg"].filter((c): c is string => Boolean(c));
  return candidates.find(ffmpegWorks) ?? null;
}

/** Voices the word inside the carrier sentence, then cuts its own span out with ffmpeg. */
async function sliceClip(config: ElevenLabsConfig, clip: AudioClip, ffmpeg: string): Promise<Buffer> {
  const { audio, alignment } = await synthesizeWithTimestamps(config, carrierText(clip.text), { modelId });
  const span = wordSpan(alignment, clip.text);
  if (!span) throw new Error(`could not find "${clip.key}" in the carrier alignment`);
  const start = Math.max(0, span.start - HEAD_PAD_S);
  const duration = span.end + TAIL_PAD_S - start;
  const dir = mkdtempSync(join(tmpdir(), "badra-slice-"));
  try {
    const full = join(dir, "carrier.mp3");
    const out = join(dir, "word.mp3");
    writeFileSync(full, audio);
    const fade = `afade=t=out:st=${(duration - FADE_OUT_S).toFixed(3)}:d=${FADE_OUT_S}`;
    const cut = spawnSync(
      ffmpeg,
      ["-hide_banner", "-loglevel", "error", "-y", "-ss", start.toFixed(3), "-t", duration.toFixed(3), "-i", full, "-af", fade, "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", out],
      { encoding: "utf8" },
    );
    if (cut.status !== 0) throw new Error(`ffmpeg failed: ${(cut.stderr ?? "").trim().slice(0, 200)}`);
    console.log(`    sliced ${clip.key}: ${start.toFixed(3)}s → ${(start + duration).toFixed(3)}s`);
    return readFileSync(out);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  assertVerbatim();
  mkdirSync(AUDIO_DIR, { recursive: true });
  const unknown = (onlyKeys ?? []).filter((k) => !AUDIO_CLIPS_BY_KEY.has(k));
  if (unknown.length > 0) {
    console.error(`Unknown clip keys: ${unknown.join(", ")}`);
    process.exitCode = 1;
    return;
  }
  const selected = onlyKeys ? AUDIO_CLIPS.filter((c) => onlyKeys.includes(c.key)) : AUDIO_CLIPS;
  const onDisk = selected.filter((c) => existsSync(join(AUDIO_DIR, `${c.key}.mp3`)));
  const pending = force ? selected : selected.filter((c) => !onDisk.includes(c));
  if (sliceFlag && !onlyKeys) {
    console.error("--slice needs --keys (slicing is opt-in, per clip).");
    process.exitCode = 1;
    return;
  }
  const sliceKeys = new Set<string>(sliceFlag ? (onlyKeys ?? []) : []);
  const wantSlice = pending.filter((c) => sliceKeys.has(c.key));
  console.log(
    `${AUDIO_CLIPS.length} clips in manifest · ${selected.length} selected · ${onDisk.length} on disk · ${pending.length} to generate${force ? " (--force)" : ""} · model ${modelId} · ${wantSlice.length} to slice`,
  );

  if (dryRun) {
    for (const c of pending) {
      const mode = sliceKeys.has(c.key) ? "slice" : contextFor(c.kind) ? "context" : "plain";
      console.log(`  ${c.kind.padEnd(8)} ${mode.padEnd(7)} ${c.key.padEnd(18)} ${c.text}`);
    }
    console.log(`index.json lists ${writeIndex()} clips.`);
    return;
  }

  loadEnv();
  const config = readElevenLabsConfig(process.env);
  if (!config) {
    console.error("Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env.local (see .env.local.example).");
    process.exitCode = 1;
    return;
  }

  const ffmpeg = wantSlice.length > 0 ? await findFfmpeg() : null;
  if (wantSlice.length > 0 && !ffmpeg) {
    console.warn(`WARNING: ffmpeg not found (install it or set FFMPEG_PATH) — ${wantSlice.length} slice clip(s) fall back to previous_text/next_text context mode.`);
  }

  let failures = 0;
  const report = { sliced: [] as string[], context: [] as string[], plain: [] as string[] };
  for (const clip of pending) {
    try {
      let bytes: Buffer;
      if (ffmpeg && sliceKeys.has(clip.key)) {
        bytes = await sliceClip(config, clip, ffmpeg);
        report.sliced.push(clip.key);
      } else {
        const context = contextFor(clip.kind);
        bytes = Buffer.from(await synthesizeSpeech(config, clip.text, { modelId, context }));
        (context ? report.context : report.plain).push(clip.key);
      }
      writeFileSync(join(AUDIO_DIR, `${clip.key}.mp3`), bytes);
      console.log(`  wrote ${clip.key}.mp3`);
    } catch (error) {
      failures += 1;
      console.error(`  FAILED ${clip.key}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log(`Sliced: ${report.sliced.join(", ") || "none"}`);
  console.log(`Context mode: ${report.context.join(", ") || "none"}`);
  if (report.plain.length > 0) console.log(`Plain: ${report.plain.length} phrase / sentence / passage clips`);
  console.log(`Done · ${failures} failed · index.json lists ${writeIndex()} clips.`);
  if (failures > 0) process.exitCode = 1;
}

void main();
