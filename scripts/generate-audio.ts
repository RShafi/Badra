/**
 * Static MP3 generator (SPEC §8). Run: npx tsx scripts/generate-audio.ts [--dry-run]
 *
 * - Imports the vetted data files directly (via the clip manifest); keeps no Arabic of its own.
 * - Sends each word's `ttsOverride` verbatim, plus every 1★ phrase, glue word, duel syllable and
 *   mini-passage, to ElevenLabs using ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID from `.env.local`.
 * - Writes `/public/audio/{key}.mp3`, skipping files that already exist.
 * - Rewrites `/public/audio/index.json` (the list of clips on disk) so the runtime only requests
 *   files that exist and the fallback chain stays quiet.
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AUDIO_CLIPS, AUDIO_CLIPS_BY_KEY } from "../src/data/audioManifest";
import { LESSONS } from "../src/data/mvpCurriculum";
import { WORD_IDS, WORDS } from "../src/data/mvpLexicon";
import { readElevenLabsConfig, synthesizeSpeech } from "../src/lib/elevenLabs";

const ROOT = join(__dirname, "..");
const AUDIO_DIR = join(ROOT, "public", "audio");
const INDEX_FILE = join(AUDIO_DIR, "index.json");
const dryRun = process.argv.includes("--dry-run");

function loadEnv() {
  const file = join(ROOT, ".env.local");
  if (existsSync(file)) process.loadEnvFile(file);
}

/** Guard: the manifest must still be a verbatim view of the data files. */
function assertVerbatim() {
  for (const id of WORD_IDS) {
    if (AUDIO_CLIPS_BY_KEY.get(id)?.text !== WORDS[id].ttsOverride) throw new Error(`Clip ${id} drifted from ttsOverride.`);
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

async function main() {
  assertVerbatim();
  mkdirSync(AUDIO_DIR, { recursive: true });
  const pending = AUDIO_CLIPS.filter((c) => !existsSync(join(AUDIO_DIR, `${c.key}.mp3`)));
  console.log(`${AUDIO_CLIPS.length} clips in manifest · ${AUDIO_CLIPS.length - pending.length} on disk · ${pending.length} to generate`);

  if (dryRun) {
    for (const c of pending) console.log(`  ${c.kind.padEnd(7)} ${c.key.padEnd(18)} ${c.text}`);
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

  let failures = 0;
  for (const clip of pending) {
    try {
      const audio = await synthesizeSpeech(config, clip.text);
      writeFileSync(join(AUDIO_DIR, `${clip.key}.mp3`), Buffer.from(audio));
      console.log(`  wrote ${clip.key}.mp3`);
    } catch (error) {
      failures += 1;
      console.error(`  FAILED ${clip.key}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log(`Done · ${failures} failed · index.json lists ${writeIndex()} clips.`);
  if (failures > 0) process.exitCode = 1;
}

void main();
