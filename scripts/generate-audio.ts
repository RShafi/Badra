/**
 * Static MP3 generator (SPEC §8, §10B).
 * Run: npx tsx scripts/generate-audio.ts [--dry-run] [--force] [--keys=bab,kitab,...] [--model=eleven_v4] [--slice] [--no-onset]
 *
 * - `--keys=a,b` limits the run to those manifest keys (unknown keys are an error).
 * - `--force` regenerates the selected clips even if their MP3 already exists. Without `--keys` it
 *   regenerates every clip, so pair it with `--keys` to re-voice specific words.
 * - `--model=` overrides the ElevenLabs model (default `eleven_v4`).
 * - `--slice` (opt-in, needs `--keys`; off by default since the v0.1.8 audio pass): carrier mode for the
 *   `--keys` clips. The word is voiced inside `الكلمة هي {word}، والآن نكمل.` via `/with-timestamps`, its
 *   span is found in the character alignment, and ffmpeg cuts it out (30 ms head pad, 150 ms tail pad
 *   clamped to the source length, 25 ms fade-out). Harakat throw the character alignment off, so slices
 *   can cut mid-syllable: every clip is voiced on its own (context mode) unless you ask for this.
 * - Trim mode (`TRIM_COPIES`): a clip that is a trimmed copy of another clip already on disk with the same
 *   vetted text (`glue_wa` ← `letter_waw`, both `وَ`), cut to its natural decay. No API call.
 * - `--dry-run` lists what would be generated (key, mode and the exact TTS text) without calling the API.
 * - Onset mode (default for the clips in `ONSET_CUTS`; `--no-onset` turns it off): a short clip is cut from the
 *   start of a real word instead of voiced alone. `letter_ayn` is the `عَا` of the owner's carrier `عَامْ.` (55 ms fade-out,
 *   at most 360 ms). The word is voiced via
 *   `/with-timestamps`, and ffmpeg keeps everything before its next consonant, then the usual 100 ms of silence.
 *   Voiced alone, `عَ.` softens into a plain vowel. When a `source` clip is voiced in the same run, the clip is
 *   cut from that very take.
 *
 * TTS text (v7): every isolated noun, adjective, `الـ` form and passage / story word is sent in its pausal
 * form (*waqf*): an explicit sukun on a final bare consonant plus a full stop (`بَابْ.`, `البَابْ.`), so the
 * voice stops cleanly on the consonant instead of adding a formal case vowel (“al-bābi”). Past-tense
 * verbs keep their final fatha (`كَتَبَ.`), and vowel-final words (`فِي.`, `هٰذَا.`) only get the full stop.
 * The pausal marks live here only, in the text sent to ElevenLabs: the vetted data and every displayed
 * string are untouched, and the clip manifest still holds the verbatim `ttsOverride` / glue / token text.
 *
 * Every exported MP3 goes through ffmpeg (`FFMPEG_PATH` → the `ffmpeg-static` devDependency → `PATH`):
 * no silence trimming, and 100 ms of clean trailing silence (`apad`) so desktop browsers and iOS Safari
 * never swallow the last milliseconds of a short clip's final consonant release.
 *
 * Every request sends `language_code: "ar"` and voice settings 0.70 / 0.75 / 0.0. Isolated words and
 * syllables also send `previous_text` / `next_text` from TTS_CONTEXT (context mode). Letter clips send
 * the letter's vetted open syllable (letter + fatha, alif = آ), never a bare consonant or a word.
 * Ear-contrast clips (`contrast_{id}`) are owner-supplied words, sent in their pausal form like any isolated noun
 * (`أَلَمْ.`, `عَلَمْ.`).
 * Imports the vetted data files directly (via the clip manifest); keeps no Arabic of its own. Writes
 * `/public/audio/{key}.mp3` and rewrites `/public/audio/index.json` (the clips on disk).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ARTICLE_AUDIO_KEY, AUDIO_CLIPS, AUDIO_CLIPS_BY_KEY, contrastAudioKey, glueAudioKey, type AudioClip } from "../src/data/audioManifest";
import { LETTERS, LETTERS_WITH_CLIPS } from "../src/data/entities/letters";
import { LESSONS } from "../src/data/mvpCurriculum";
import { DEFINITE_PREFIX, EAR_CONTRASTS, WORD_IDS, WORDS } from "../src/data/mvpLexicon";
import {
  ELEVENLABS_MODEL_ID,
  carrierText,
  contextFor,
  readElevenLabsConfig,
  synthesizeSpeech,
  synthesizeWithTimestamps,
  wordSpan,
  type CharacterAlignment,
  type ElevenLabsConfig,
} from "../src/lib/elevenLabs";

const ROOT = join(__dirname, "..");
const AUDIO_DIR = join(ROOT, "public", "audio");
const INDEX_FILE = join(AUDIO_DIR, "index.json");

/** Slice mode: audio kept before the word's first character. */
const HEAD_PAD_S = 0.03;
/** Slice mode: audio kept past the last character's end timestamp, so a final consonant release survives. */
const TAIL_PAD_S = 0.15;
/** Slice mode: a short fade over the end of the tail pad (no click where the cut lands). */
const FADE_OUT_S = 0.025;
/** Every clip: clean silence appended to the end of the exported MP3. */
const END_SILENCE_S = 0.1;

const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const dryRun = args.includes("--dry-run");
const force = args.includes("--force");
const sliceFlag = args.includes("--slice");
const onsetFlag = !args.includes("--no-onset");
const modelId = flag("model")?.trim() || ELEVENLABS_MODEL_ID;
const onlyKeys = flag("keys")?.split(",").map((k) => k.trim()).filter(Boolean) ?? null;

function loadEnv() {
  const file = join(ROOT, ".env.local");
  if (existsSync(file)) process.loadEnvFile(file);
}

/* ---------- Pausal TTS text (sent to ElevenLabs only) ---------- */

const SUKUN = "ْ";
const KASRA = "ِ";
const DAMMA = "ُ";
/** Arabic base letters (hamza … yāʼ, alif wasla). */
const BASE_LETTER = /^[ء-يٱ]$/;

/**
 * A word's pausal form: a final bare consonant gets an explicit sukun. A word that already ends in a
 * mark (كَتَبَ, مِنْ, أَلْ) or a long vowel (هٰذَا, عَلَى, فِي after a kasra, و after a damma) is returned as is.
 */
export function pausalForm(text: string): string {
  const chars = [...text];
  const last = chars.at(-1);
  if (!last || !BASE_LETTER.test(last)) return text;
  if (last === "ا" || last === "ى") return text;
  const before = chars.at(-2);
  if ((last === "ي" && before === KASRA) || (last === "و" && before === DAMMA)) return text;
  return `${text}${SUKUN}`;
}

/** Kinds voiced as one stand-alone word in its pausal form (ear-contrast clips are owner-supplied words). */
const PAUSAL_KINDS: ReadonlySet<AudioClip["kind"]> = new Set(["word", "glue", "article", "token", "contrast"]);

/** The exact text sent to ElevenLabs for a clip (without the full stop when it sits inside a carrier). */
export function ttsText(clip: AudioClip, { inCarrier = false }: { inCarrier?: boolean } = {}): string {
  if (PAUSAL_KINDS.has(clip.kind)) return inCarrier ? pausalForm(clip.text) : `${pausalForm(clip.text)}.`;
  // Letters are open syllables: voiced as written, plus a full stop.
  if (clip.kind === "letter") return inCarrier ? clip.text : `${clip.text}.`;
  return clip.text;
}

/** Guard: the manifest must still be a verbatim view of the data files, and TTS text only adds marks. */
function assertVerbatim() {
  for (const id of WORD_IDS) {
    if (AUDIO_CLIPS_BY_KEY.get(id)?.text !== WORDS[id].ttsOverride) throw new Error(`Clip ${id} drifted from ttsOverride.`);
    // Verbs keep their final fatha: the pausal rule must never touch them.
    if (WORDS[id].role === "verb" && pausalForm(WORDS[id].ttsOverride) !== WORDS[id].ttsOverride) throw new Error(`Verb ${id} must keep its final vowel.`);
  }
  if (AUDIO_CLIPS_BY_KEY.get(ARTICLE_AUDIO_KEY)?.text !== DEFINITE_PREFIX.tts) throw new Error(`Clip ${ARTICLE_AUDIO_KEY} drifted from DEFINITE_PREFIX.tts.`);
  // Letter clips: one open syllable (letter + fatha; alif = آ). A bare consonant makes the voice guess a
  // vowel, and anything longer is a word, not a letter.
  for (const letter of LETTERS_WITH_CLIPS) {
    const clip = AUDIO_CLIPS_BY_KEY.get(letter.audioKey ?? "");
    const want = letter.id === "alif" ? "آ" : `${letter.glyph}َ`;
    if (!clip || clip.kind !== "letter" || clip.text !== letter.tts || clip.text !== want) throw new Error(`Letter clip ${letter.audioKey} must send "${want}", got "${clip?.text}".`);
  }
  // Ear-contrast clips voice each side's owner-supplied word verbatim.
  for (const pair of Object.values(EAR_CONTRASTS)) {
    for (const side of [pair.plain, pair.hard]) {
      const clip = AUDIO_CLIPS_BY_KEY.get(contrastAudioKey(side.id));
      if (!clip || clip.kind !== "contrast" || clip.text !== side.text) throw new Error(`Contrast clip ${contrastAudioKey(side.id)} must send "${side.text}".`);
    }
  }
  // The TTS text is the vetted text plus, at most, a final sukun and a full stop.
  for (const clip of AUDIO_CLIPS) {
    const sent = ttsText(clip);
    const extra = sent.slice(clip.text.length);
    if (!sent.startsWith(clip.text) || !/^ْ?\.?$/.test(extra)) throw new Error(`TTS text for ${clip.key} changes the vetted text: "${sent}".`);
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

/* ---------- ffmpeg ---------- */

/** Whether `bin` runs and can encode MP3 with the `afade` and `apad` filters. */
function ffmpegWorks(bin: string): boolean {
  const run = spawnSync(bin, ["-hide_banner", "-encoders"], { encoding: "utf8" });
  if (run.error || run.status !== 0 || !/libmp3lame/.test(run.stdout)) return false;
  const filters = spawnSync(bin, ["-hide_banner", "-filters"], { encoding: "utf8" });
  return /\bafade\b/.test(filters.stdout ?? "") && /\bapad\b/.test(filters.stdout ?? "");
}

/**
 * The first working ffmpeg, in order: `FFMPEG_PATH`, the portable binary from the `ffmpeg-static`
 * devDependency (so a fresh clone needs no system install), then `ffmpeg` on PATH.
 */
async function findFfmpeg(): Promise<string | null> {
  const ffmpegStatic = await import("ffmpeg-static").then((m) => m.default as unknown as string | null).catch(() => null);
  const candidates = [process.env.FFMPEG_PATH?.trim(), ffmpegStatic ?? undefined, "ffmpeg"].filter((c): c is string => Boolean(c));
  return candidates.find(ffmpegWorks) ?? null;
}

/** A file's duration in seconds, read from ffmpeg's own banner (`Duration: 00:00:01.23`). */
function probeDuration(ffmpeg: string, file: string): number | null {
  const run = spawnSync(ffmpeg, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(run.stderr ?? "");
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

interface Cut {
  start: number;
  duration: number;
  /** Fade over the end of the cut (default 25 ms). */
  fadeOut?: number;
}

/**
 * Re-encodes MP3 bytes through ffmpeg: an optional cut (with a fade over its tail), then 100 ms of
 * trailing silence. Nothing is trimmed. Returns the new bytes and their duration.
 */
function finishClip(ffmpeg: string, input: Uint8Array, cut?: Cut): { bytes: Buffer; seconds: number | null; source: number | null } {
  const dir = mkdtempSync(join(tmpdir(), "badra-clip-"));
  try {
    const src = join(dir, "source.mp3");
    const out = join(dir, "clip.mp3");
    writeFileSync(src, input);
    const source = probeDuration(ffmpeg, src);
    let seek: string[] = [];
    const filters: string[] = [];
    if (cut) {
      const start = Math.max(0, cut.start);
      const end = source === null ? cut.start + cut.duration : Math.min(source, cut.start + cut.duration);
      const fade = cut.fadeOut ?? FADE_OUT_S;
      const duration = Math.max(fade * 2, end - start);
      seek = ["-ss", start.toFixed(3), "-t", duration.toFixed(3)];
      filters.push(`afade=t=out:st=${(duration - fade).toFixed(3)}:d=${fade}`);
    }
    filters.push(`apad=pad_dur=${END_SILENCE_S}`);
    const run = spawnSync(
      ffmpeg,
      ["-hide_banner", "-loglevel", "error", "-y", ...seek, "-i", src, "-af", filters.join(","), "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", out],
      { encoding: "utf8" },
    );
    if (run.status !== 0) throw new Error(`ffmpeg failed: ${(run.stderr ?? "").trim().slice(0, 200)}`);
    const bytes = readFileSync(out);
    if (bytes.length === 0) throw new Error("ffmpeg wrote an empty file");
    return { bytes, seconds: probeDuration(ffmpeg, out), source };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Voices the word inside the carrier sentence, then cuts its own span out (head pad, tail pad, fade). */
async function sliceClip(config: ElevenLabsConfig, clip: AudioClip, ffmpeg: string) {
  const word = ttsText(clip, { inCarrier: true });
  const { audio, alignment } = await synthesizeWithTimestamps(config, carrierText(word), { modelId });
  const span = wordSpan(alignment, word);
  if (!span) throw new Error(`could not find "${clip.key}" in the carrier alignment`);
  const start = Math.max(0, span.start - HEAD_PAD_S);
  return finishClip(ffmpeg, audio, { start, duration: span.end + TAIL_PAD_S - start });
}

/* ---------- Onset mode (a short clip cut from the start of a real word) ---------- */

/**
 * Clips voiced as the opening syllable of a real word instead of on their own: a lone `عَ.` softens into a plain
 * vowel and a lone `وَ.` stretches out, while inside a word both come out crisp.
 *  - `source`: a manifest clip whose take is cut (voiced with timestamps; reused when generated in the same run),
 *    or `carrier`: owner-supplied TTS-only text, sent in pausal form like a token (never shown, never lesson data).
 *  - The cut ends where the next consonant starts (`onsetEnd`), capped at `maxAudible` after the first character.
 *    The cap is the real limit when ElevenLabs' character timing runs late (it placed the `ل` of `وَالكَاتِب` past
 *    0.28 s, while the take's loudness shows the `ل` from about 0.2 s).
 *  - `fadeOut`: the fade over the end of the cut (then the usual 100 ms of silence).
 * `letter_ayn` opens the owner's carrier `عَامْ.` (`ʿā`, a long open vowel; capped at 360 ms, where the take fades into `م`; 2026-12-06 audio brief);
 * `glue_wa` is no longer an onset clip: the `ل` of `وَالكَاتِب` follows the `وَ` too closely for a clean cut (owner
 * ear check 2026-12-06), so it is a `TRIM_COPIES` entry.
 */
export const ONSET_CUTS: ReadonlyMap<string, { source?: string; carrier?: string; fadeOut: number; maxAudible: number }> = new Map([
  [LETTERS.ayn.audioKey!, { carrier: "عَامْ", fadeOut: 0.055, maxAudible: 0.36 }],
]);

/**
 * Clips that are a trimmed copy of another clip on disk with the same vetted text: `glue_wa` (`وَ`) is `letter_waw`
 * (`وَ`) cut at 0.42 s with a 60 ms fade, because a lone `وَ.` voiced as a glue word stretches out to over a second,
 * while the letter take peaks at about 0.16 s and has decayed to about -45 dB by 0.36 s (a stray blip at 0.6 s is
 * dropped). Re-voice the source clip first, then re-run these keys.
 */
export const TRIM_COPIES: ReadonlyMap<string, { from: string; end: number; fadeOut: number }> = new Map([
  [glueAudioKey("wa"), { from: LETTERS.waw.audioKey!, end: 0.42, fadeOut: 0.06 }],
]);

/**
 * What an onset clip is cut from (`letter_ayn` → a carrier-only clip, or a manifest `source` clip), or null
 * (not an onset clip, or `--no-onset`).
 */
export function onsetSource(clip: AudioClip, enabled = onsetFlag): AudioClip | null {
  const cut = enabled ? ONSET_CUTS.get(clip.key) : undefined;
  if (!cut) return null;
  if (cut.carrier) return { key: `${clip.key}__carrier`, kind: "token", text: cut.carrier };
  return cut.source ? (AUDIO_CLIPS_BY_KEY.get(cut.source) ?? null) : null;
}

/** Long-vowel / silent letters an onset runs through (`عَا`, the wasla alif of `وَال`). */
const ONSET_VOWEL_LETTERS = new Set(["ا", "ى"]);

/**
 * Where an onset ends: the start time of the first consonant after the first letter (skipping `ا` / `ى`), capped
 * at `maxAudible` seconds after the first character starts.
 */
export function onsetEnd(alignment: CharacterAlignment, maxAudible = Infinity): number | null {
  let seen = 0;
  for (const [i, ch] of alignment.characters.entries()) {
    if (!BASE_LETTER.test(ch)) continue;
    seen += 1;
    if (seen === 1 || ONSET_VOWEL_LETTERS.has(ch)) continue;
    const at = alignment.character_start_times_seconds[i];
    if (at === undefined) return null;
    return Math.min(at, (alignment.character_start_times_seconds[0] ?? 0) + maxAudible);
  }
  return null;
}

type Voiced = { audio: Uint8Array; alignment: CharacterAlignment };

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
  const pending = [...(force ? selected : selected.filter((c) => !onDisk.includes(c)))];
  if (sliceFlag && !onlyKeys) {
    console.error("--slice needs --keys (slicing is opt-in, per clip).");
    process.exitCode = 1;
    return;
  }
  const sliceKeys = new Set<string>(sliceFlag ? (onlyKeys ?? []) : []);
  // Onset source words first, so an onset clip in the same run is cut from the very same take.
  const sources = new Set([...ONSET_CUTS.values()].flatMap((c) => (c.source ? [c.source] : [])));
  pending.sort((a, b) => Number(!sources.has(a.key)) - Number(!sources.has(b.key)));
  const wantSlice = pending.filter((c) => sliceKeys.has(c.key));
  console.log(
    `${AUDIO_CLIPS.length} clips in manifest · ${selected.length} selected · ${onDisk.length} on disk · ${pending.length} to generate${force ? " (--force)" : ""} · model ${modelId} · ${wantSlice.length} to slice`,
  );

  if (dryRun) {
    for (const c of pending) {
      const source = onsetSource(c);
      const trim = TRIM_COPIES.get(c.key);
      const mode = sliceKeys.has(c.key) ? "slice" : trim ? "trim" : source ? "onset" : contextFor(c.kind) ? "context" : "plain";
      const sent = trim ? `first ${trim.end}s of ${trim.from}.mp3 (no API call)` : source ? `${ttsText(source)} (first letter + vowel of ${source.key})` : ttsText(c, { inCarrier: mode === "slice" });
      console.log(`  ${c.kind.padEnd(8)} ${mode.padEnd(7)} ${c.key.padEnd(18)} ${sent}`);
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
  const ffmpeg = pending.length > 0 ? await findFfmpeg() : null;
  if (pending.length > 0 && !ffmpeg) {
    console.error("ffmpeg not found (run npm install for ffmpeg-static, or set FFMPEG_PATH): every clip needs its trailing silence.");
    process.exitCode = 1;
    return;
  }

  let failures = 0;
  const report = { sliced: [] as string[], context: [] as string[], plain: [] as string[], onset: [] as string[], trimmed: [] as string[] };
  /** Takes voiced with timestamps in this run (contrast words), by clip key. */
  const takes = new Map<string, Voiced>();
  const needsTake = new Set(pending.map((c) => onsetSource(c)?.key).filter((k): k is string => Boolean(k)));
  for (const clip of pending) {
    try {
      let done: ReturnType<typeof finishClip>;
      const source = onsetSource(clip);
      const trim = TRIM_COPIES.get(clip.key);
      if (trim) {
        const from = join(AUDIO_DIR, `${trim.from}.mp3`);
        if (!existsSync(from)) throw new Error(`${trim.from}.mp3 is missing: voice it first`);
        done = finishClip(ffmpeg!, readFileSync(from), { start: 0, duration: trim.end, fadeOut: trim.fadeOut });
        report.trimmed.push(`${clip.key} ← first ${trim.end.toFixed(3)}s of ${trim.from}`);
      } else if (sliceKeys.has(clip.key)) {
        done = await sliceClip(config, clip, ffmpeg!);
        report.sliced.push(clip.key);
      } else if (source) {
        const take = takes.get(source.key) ?? (await synthesizeWithTimestamps(config, ttsText(source), { modelId, context: contextFor(source.kind) }));
        const spec = ONSET_CUTS.get(clip.key)!;
        const end = onsetEnd(take.alignment, spec.maxAudible);
        if (end === null || end <= spec.fadeOut * 2) throw new Error(`no consonant after the first letter in the ${source.key} alignment`);
        done = finishClip(ffmpeg!, take.audio, { start: 0, duration: end, fadeOut: spec.fadeOut });
        report.onset.push(`${clip.key} ← first ${end.toFixed(3)}s of ${source.key}${takes.has(source.key) ? " (same take)" : ""}`);
      } else if (needsTake.has(clip.key)) {
        // A contrast word a hard letter is cut from: voiced once with timestamps, kept whole here.
        const take = await synthesizeWithTimestamps(config, ttsText(clip), { modelId, context: contextFor(clip.kind) });
        takes.set(clip.key, take);
        done = finishClip(ffmpeg!, take.audio);
        report.context.push(clip.key);
      } else {
        const context = contextFor(clip.kind);
        done = finishClip(ffmpeg!, new Uint8Array(await synthesizeSpeech(config, ttsText(clip), { modelId, context })));
        (context ? report.context : report.plain).push(clip.key);
      }
      writeFileSync(join(AUDIO_DIR, `${clip.key}.mp3`), done.bytes);
      const secs = (n: number | null) => (n === null ? "?" : `${n.toFixed(3)}s`);
      console.log(`  wrote ${clip.key}.mp3 · ${ttsText(clip)} · ${done.bytes.length} bytes · ${secs(done.source)} → ${secs(done.seconds)}`);
    } catch (error) {
      failures += 1;
      console.error(`  FAILED ${clip.key}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log(`Sliced: ${report.sliced.join(", ") || "none"}`);
  if (report.onset.length > 0) console.log(`Onset: ${report.onset.join("; ")}`);
  if (report.trimmed.length > 0) console.log(`Trimmed: ${report.trimmed.join("; ")}`);
  console.log(`Context mode: ${report.context.join(", ") || "none"}`);
  if (report.plain.length > 0) console.log(`Plain: ${report.plain.length} phrase / sentence / passage clips`);
  console.log(`Done · ${failures} failed · index.json lists ${writeIndex()} clips.`);
  if (failures > 0) process.exitCode = 1;
}

// Run only as a script (the tests import `pausalForm` / `ttsText`).
if (process.argv[1] && resolve(process.argv[1]) === resolve(__filename)) void main();
