/**
 * Content validator (v0.1.8, SPEC §12). Run: `npx tsx scripts/validate-content.ts` (also `npm run validate`,
 * and called by `test-sprint2-lessons.ts`). Exits non-zero on any error; prints warnings separately and
 * fails on them too unless `--allow-warnings` is passed.
 *
 * Checks:
 *  - Entities: letters (glyph is vetted, forms built with ZWJ only, tts is the letter + fatha or `آ`), ear
 *    contrasts (the hard side is the letter's own syllable, each side one voweled syllable with its clip),
 *    roots, word patterns, vowel pairs (every syllable is a real cluster slice of its vetted source).
 *  - Audio: every clip key is well-formed and has an MP3 in `public/audio/` (and in its index).
 *  - Manifests: one per lesson; every referenced ID exists; every lesson compiles with zero auto-inserted
 *    teach cards; step IDs are unique; the pacing cap holds; choice / dot / connect / spot / phrase steps
 *    have valid, unambiguous options and a real answer that matches the entity data.
 *  - Glossary: every entry has a name, a definition (sentence case) and Arabic in its example, and its
 *    optional `audioKey` is in the audio manifest.
 *  - Copy: every English line (templates, entity notes, manifest notes, compiled steps) resolves its
 *    tokens (every `{termId}` / `{termId|label}` names a glossary entry; a term counts as its label for
 *    the case checks), has no typed Arabic or unfilled `{{param}}`, is in sentence case (Title Case only for proper
 *    nouns) and avoids the banned metaphors. Every `{root:id}` names a vetted root (it reads as its letters
 *    for the case checks). There is no length / sentence cap and no style word list: human-written lesson
 *    copy is used verbatim, so the validator only guards integrity and case.
 *  - Guardrails (`src/data/copyLint.ts`): self-contained sentences (no status fragments like "Built.", no
 *    line opening on a bare "It", no "comes back once more" filler: `vagueCopyErrors`), no leaked game terms (garden, planted, forge, vault, ink, glaze) in
 *    active lesson manifests, prompt / teach templates or lesson UI lines; no root named by its meaning
 *    (“the writing root”: use `{root:id}`); and no English gloss in brackets right after an Arabic word in
 *    manifest copy (`كَاتِب (writer)`: use a `{wordref:id}` popover; letter-sound glosses like `(k)` or
 *    `('ma-')` are fine).
 *  - Transliteration (SPEC §12N): no quotation mark touches ʿ, ḥ or ẓ in any copy line, entity note or label (`transliterationQuoteErrors`), no lone ʿ as a sound label (card headers, glossary names / captions, ear-contrast captions: `soundLabelErrors`), and no component wraps a `latin` symbol in quotes.
 *  - Journey labels (`src/data/journeyLabels.ts`): every lesson has a star label and every chapter a name; no
 *    Arabic, quotes or stray spaces; no two stars of one chapter share a label.
 *  - Code: no lesson ID literal in LessonRunner or the lesson step components / compiler.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AUDIO_CLIPS, AUDIO_CLIPS_BY_KEY, AUDIO_KEY_PATTERN, CLIPS_AWAITING_VOICE, contrastAudioKey, passageTokenAudioKey, phraseAudioKey, wordAudioKey } from "../src/data/audioManifest";
import { copyText, glossaryTerms, glossaryTokenErrors, resolveCopy, rootTokenErrors, wordRefIds, wordTokenErrors, type CopyLine } from "../src/data/copy";
import {
  bareArabicWordErrors,
  gameTermErrors,
  gerundRootErrors,
  parentheticalGlossErrors,
  soundLabelErrors,
  transliterationQuoteErrors,
  uiColorNarrationErrors,
  vagueCopyErrors,
} from "../src/data/copyLint";
import { GLOSSARY, GLOSSARY_IDS, glossaryEntryErrors } from "../src/data/entities/glossary";
import { LETTERS, LETTER_IDS, letterByGlyph, letterCardLabel } from "../src/data/entities/letters";
import { PATTERN_ENTITIES, PATTERN_IDS } from "../src/data/entities/patterns";
import { ROOT_ENTITIES, ROOT_ENTITY_IDS } from "../src/data/entities/roots";
import { STORIES, lexAudioKey, lexId, lexText } from "../src/data/entities/lexicon";
import { VOWEL_PAIRS, VOWEL_PAIR_IDS, VOWEL_SIGN_NOTES, exampleAudioKey, sliceText, vowelPairExamples } from "../src/data/entities/vowels";
import { CHAPTER_TITLES, NODE_LABELS } from "../src/data/journeyLabels";
import { LESSON_MANIFESTS, type StepSpec } from "../src/data/lessons";
import { DOT_FAMILIES, LESSON_IDS, LESSONS_BY_ID } from "../src/data/mvpCurriculum";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, DEFINITE_PREFIX, EAR_CONTRASTS, GLUE_IDS, GLUE_WORDS, ROOTS, WORD_IDS, WORDS } from "../src/data/mvpLexicon";
import { CODEX_UI, LESSON_UI, MASTERY_UI, PROMPT_TEMPLATES, TEACH_TEMPLATES, WORKSPACE_UI } from "../src/data/promptTemplates";
import { UI_COPY } from "../src/data/uiCopy";
import type { WordId } from "../src/data/types";
import { NON_CONNECTORS, letterClusters, matchesUnvoweled, splitArabicTokens, splitDefiniteArticle, stripHarakat, stripPunctuation } from "../src/engine/arabicUtils";
import { DOT_OPTIONS, MAX_SAME_MECHANIC_RUN, blankFills, blankTemplateParts, compileLesson, isGradedStep, sameDots, stepSpoilerWords, storySentences, type LessonStep } from "../src/engine/lessonPlan";
import { phraseChunks, phraseWords } from "../src/lib/phrasePlayback";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors: string[] = [];
const warnings: string[] = [];
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);
const warn = (where: string, msg: string) => warnings.push(`${where}: ${msg}`);
const check = (cond: unknown, where: string, msg: string) => {
  if (!cond) fail(where, msg);
};

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const ZWJ = "‍";
const FATHA = "َ";

/* ---------- Entities ---------- */

/** Every Arabic string the app may show, vetted: words (all star forms), phrases, glue words, duels, dot families. */
const VETTED_TEXT = [
  ...WORD_IDS.flatMap((id) => [WORDS[id].voweled, WORDS[id].partial, WORDS[id].phraseVoweled, WORDS[id].phrasePartial]),
  ...GLUE_IDS.flatMap((id) => [GLUE_WORDS[id].text, ...(GLUE_WORDS[id].variants ?? [])]),
  ...Object.values(ACOUSTIC_DUELS).flatMap((d) => [...d.contrast, ...d.pairs.flat()]),
  ...DOT_FAMILIES.flatMap((f) => [f.base, ...f.members.map((m) => m.letter)]),
  ...LESSON_IDS.map((id) => LESSONS_BY_ID[id].passage?.text ?? ""),
].join(" ");

for (const id of LETTER_IDS) {
  const l = LETTERS[id];
  const where = `letter ${id}`;
  check(l.id === id, where, "id mismatch");
  check(l.glyph.length === 1 && ARABIC.test(l.glyph), where, "glyph must be one Arabic letter");
  check(VETTED_TEXT.includes(l.glyph), where, `glyph ${l.glyph} appears in no vetted text`);
  check(letterByGlyph(l.glyph) === l, where, "glyph lookup does not round-trip");
  for (const form of [l.initial, l.medial, l.final]) {
    check([...form].every((ch) => ch === l.glyph || ch === ZWJ), where, `form "${form}" may only use the letter and ZWJ`);
  }
  if (l.tts !== null) {
    check(l.tts === l.glyph + FATHA || (l.id === "alif" && l.tts === "آ"), where, `tts "${l.tts}" must be the letter + fatha (alif: آ)`);
    check(l.audioKey === `letter_${id}` && AUDIO_CLIPS_BY_KEY.get(l.audioKey)?.text === l.tts, where, "audio clip missing or not voicing the tts");
  } else {
    check(l.audioKey === null, where, "a letter without tts must have no audio key");
  }
  check(l.connectsLeft === !NON_CONNECTORS.has(l.glyph), where, "connectsLeft disagrees with the non-connecting set");
  check([0, 1, 2, 3].includes(l.dotCount) && (l.dotCount === 0) === (l.dotPosition === "none"), where, "dot count and position disagree");
}

for (const family of DOT_FAMILIES) {
  for (const m of family.members) {
    const l = letterByGlyph(m.letter);
    check(l, `dot family ${family.id}`, `member ${m.letter} has no letter entity`);
    if (l) check(l.dotCount === m.count && (m.count === 0 ? l.dotPosition === "none" : l.dotPosition === m.zone), `dot family ${family.id}`, `${l.id} dots disagree with the family table`);
  }
}

for (const id of ROOT_ENTITY_IDS) {
  const r = ROOT_ENTITIES[id];
  check(r.letters.every((g, i) => g === ROOTS[id].letters[i] && letterByGlyph(g)), `root ${id}`, "letters must match the vetted root and be known letters");
  check(/^[A-ZĀĪŪḤẒʿ]+(-[A-ZĀĪŪḤẒʿ]+){2}$/u.test(r.latin), `root ${id}`, `latin "${r.latin}" should look like K-T-B`);
}

for (const id of PATTERN_IDS) {
  const p = PATTERN_ENTITIES[id];
  check(p.exampleWordIds.length > 0, `pattern ${id}`, "has no example words");
  check(p.exampleWordIds.every((w) => WORDS[w].pattern === id), `pattern ${id}`, "an example word is not in this pattern");
}

for (const id of VOWEL_PAIR_IDS) {
  const pair = VOWEL_PAIRS[id];
  check(pair.id === id, `vowel pair ${id}`, "id mismatch");
  check(LETTERS[pair.letterAlone.letterId], `vowel pair ${id}`, "unknown letter");
  check(pair.letterAlone.glyph === LETTERS[pair.letterAlone.letterId].glyph, `vowel pair ${id}`, "letter glyph mismatch");
  for (const ex of vowelPairExamples(pair)) {
    const key = exampleAudioKey(ex);
    check(key && AUDIO_CLIPS_BY_KEY.has(key), `vowel pair ${id}`, `example ${JSON.stringify(ex)} has no audio clip`);
    if (ex.kind === "syllable") {
      const source = ex.slice.source.kind === "word" ? WORDS[ex.slice.source.id].voweled : GLUE_WORDS[ex.slice.source.id].text;
      const n = letterClusters(source).length;
      check(ex.slice.start >= 0 && ex.slice.end <= n && ex.slice.start < ex.slice.end, `vowel pair ${id}`, `syllable ${ex.slice.name} is outside its source`);
      check(source.includes(sliceText(ex.slice)), `vowel pair ${id}`, `syllable ${ex.slice.name} is not a slice of its source`);
      check(/^[a-z]+$/.test(ex.slice.name), `vowel pair ${id}`, `syllable name ${ex.slice.name} must be lowercase ASCII`);
    }
  }
}

/* Ear contrasts (owner-supplied minimal pairs, SPEC §12N): the hard side starts with the letter, the plain side
 * never contains it, and everything after the first letter is identical (a real minimal pair). Each side is a
 * voweled word with a file-safe clip id, a quote-free transliteration and a plain-English meaning, and a clip. */
for (const [id, pair] of Object.entries(EAR_CONTRASTS)) {
  const where = `ear contrast ${id}`;
  check(pair.letter === id && LETTERS[pair.letter], where, "keyed by an unknown letter");
  const glyph = LETTERS[pair.letter].glyph;
  const hard = letterClusters(pair.hard.text);
  const plain = letterClusters(pair.plain.text);
  check(hard[0]?.base === glyph, where, `the hard side "${pair.hard.text}" must start with ${glyph}`);
  check(!pair.plain.text.includes(glyph), where, `the plain side "${pair.plain.text}" must not contain ${glyph}`);
  check(
    hard.length >= 2 && hard.length === plain.length && hard.slice(1).every((c, i) => c.text === plain[i + 1].text),
    where,
    "the two sides must be a minimal pair: the same word after the first letter",
  );
  check(pair.plain.id !== pair.hard.id, where, "the two sides need different clips");
  for (const side of [pair.plain, pair.hard]) {
    check(/^[a-z_]+$/.test(side.id), where, `side id "${side.id}" must be lowercase ASCII`);
    check(side.text !== stripHarakat(side.text), where, `"${side.text}" must carry its harakat`);
    check(side.translit.trim() && !ARABIC.test(side.translit), where, `transliteration "${side.translit}" must be Latin script`);
    check(/^[a-z][a-z ,/-]*$/.test(side.meaning), where, `meaning "${side.meaning}" must be short lowercase English`);
    if (side.cue !== undefined) check(/^[a-z][a-z ]*$/.test(side.cue), where, `sound cue "${side.cue}" must be short lowercase English`);
    for (const msg of [...soundLabelErrors(side.translit), ...soundLabelErrors(side.meaning), ...soundLabelErrors(side.cue ?? "")]) fail(where, msg);
    check(AUDIO_CLIPS_BY_KEY.get(contrastAudioKey(side.id))?.text === side.text, where, `clip ${contrastAudioKey(side.id)} is missing or voices other text`);
  }
}

/* ---------- Audio ---------- */

const audioDir = path.join(ROOT_DIR, "public", "audio");
const indexKeys = new Set<string>((() => {
  try {
    const raw = JSON.parse(readFileSync(path.join(audioDir, "index.json"), "utf8")) as unknown;
    if (Array.isArray(raw)) return raw.map((x) => (typeof x === "string" ? x : (x as { key: string }).key));
    if (raw && typeof raw === "object") {
      const obj = raw as Record<string, unknown>;
      if (Array.isArray(obj.clips)) return (obj.clips as Array<{ key: string }>).map((c) => c.key);
      return Object.keys(obj);
    }
  } catch {
    /* reported below */
  }
  return [];
})());
check(indexKeys.size > 0, "audio", "public/audio/index.json is missing or unreadable");
const seenKeys = new Set<string>();
for (const clip of AUDIO_CLIPS) {
  check(!seenKeys.has(clip.key), "audio", `duplicate clip key ${clip.key}`);
  seenKeys.add(clip.key);
  check(AUDIO_KEY_PATTERN.test(clip.key), "audio", `malformed key ${clip.key}`);
  if (CLIPS_AWAITING_VOICE.has(clip.key)) {
    // Owner-approved: plays through /api/tts until generate-audio voices it; then drop it from the list.
    check(!existsSync(path.join(audioDir, `${clip.key}.mp3`)) && !indexKeys.has(clip.key), "audio", `${clip.key} is voiced now: remove it from CLIPS_AWAITING_VOICE`);
    continue;
  }
  check(existsSync(path.join(audioDir, `${clip.key}.mp3`)), "audio", `missing public/audio/${clip.key}.mp3`);
  check(indexKeys.has(clip.key), "audio", `${clip.key} is not listed in public/audio/index.json`);
}
for (const key of CLIPS_AWAITING_VOICE) check(AUDIO_CLIPS_BY_KEY.has(key), "audio", `CLIPS_AWAITING_VOICE lists ${key}, which is not in the audio manifest`);

/* ---------- Copy rules ---------- */

/** Capitalized words allowed mid-sentence (proper nouns, product terms, keys). */
const PROPER = new Set([
  "Arabic", "English", "French", "Scottish", "I", "Chapter", "Chapters", "Lesson", "Lessons", "Ink", "Vault", "Vaults", "Root", "Garden", "Learn", "Roots",
  "Space", "Enter", "Settings", "Quick", "Review", "Boss", "Practice", "Mastery", "Check", "Everyday", "Words", "Badra",
  // Daily Warm-Up (SPEC §13) is a product name, like Quick Review; Home is the tab.
  "Warm-Up", "Boost", "Home",
  // The Root Codex is the `/roots` screen's product name (it was the Root Garden).
  "Codex",
]);
const METAPHORS = /\b(boat|hinge|stopper|mold|bridge|wall)s?\b/i;

interface LineOptions {
  /** Skip the capital-first-letter rule (e.g. letter sound labels like `b, as in “bed”.`). */
  lowerStartOk?: boolean;
  /** UI labels (eyebrows, titles, card headings). */
  label?: boolean;
}

const checkedLines = new Set<string>();
function checkLine(where: string, line: CopyLine | undefined, opts: LineOptions = {}) {
  if (line === undefined) return;
  const key = `${line}\u0000${JSON.stringify(opts)}`;
  if (checkedLines.has(key)) return;
  checkedLines.add(key);
  if (ARABIC.test(line)) fail(where, `typed Arabic in an English line (use a {kind:id} token): "${line}"`);
  if (line.includes("{{") || line.includes("}}")) fail(where, `unfilled template param: "${line}"`);
  // Every glossary token names a real entry (`{fatha}`, `{root|roots}`); reported one by one.
  const termErrors = glossaryTokenErrors(line);
  for (const msg of termErrors) fail(where, `${msg}: "${line}"`);
  if (termErrors.length > 0) return;
  // Every {word:id} / {wordref:id} names a vetted word that has a clip.
  const wordErrors = wordTokenErrors(line, (key) => AUDIO_CLIPS_BY_KEY.has(key), wordAudioKey);
  for (const msg of wordErrors) fail(where, `${msg}: "${line}"`);
  if (wordErrors.length > 0) return;
  // Every {root:id} names a vetted root (a root popover reads its letters, meaning and words from it).
  const rootErrors = rootTokenErrors(line, (id) => id in ROOT_ENTITIES);
  for (const msg of rootErrors) fail(where, `${msg}: "${line}"`);
  if (rootErrors.length > 0) return;
  let text: string;
  try {
    // Glossary terms count as their rendered label (English), so `{fatha|Fatha}` is checked as "Fatha";
    // every Arabic token, a {wordref:id} popover included, counts as its rendered Arabic.
    text = resolveCopy(line)
      .map((p) => (p.lang === "ar" ? "ARABIC" : p.text))
      .join("");
    copyText(line);
  } catch (e) {
    fail(where, (e as Error).message);
    return;
  }
  if (text.trim() !== text) fail(where, `leading or trailing space: "${line}"`);
  if (METAPHORS.test(text)) fail(where, `banned metaphor: "${line}"`);
  // Quote-free ʿ / ḥ (SPEC §12N), on the line as rendered (glossary terms as their labels).
  for (const msg of transliterationQuoteErrors(text)) fail(where, `${msg}: "${line}"`);
  // Sentence case: the first letter is a capital (unless the line opens with Arabic or a quote / digit).
  const first = text.replace(/^[“"(‘'0-9\s]+/, "")[0];
  if (!opts.lowerStartOk && first && /[a-z]/.test(first) && !text.startsWith("ARABIC")) fail(where, `should start with a capital: "${line}"`);
  // No Title Case: after a sentence's first word, a capitalized word must be a proper noun or a K-T-B spelling.
  // A ` · ` joins short labels (`Guarding · Keeping safe`), so each side starts fresh.
  // A closing quote after the stop still ends the sentence (say “k.” Leave …).
  const sentences = text.split(/(?<=[.!?]|[.!?][”"’])\s+|\s+·\s+/);
  for (const sentence of sentences) {
    // Dashes split words too, so “{word:x}—a key” reads as Arabic, then “a”.
    const words = sentence.replace(/[“”"‘’()[\],;:!?.—–]/g, " ").split(/\s+/).filter(Boolean);
    for (const w of words.slice(1)) {
      if (w === "ARABIC" || !/^[A-Z]/.test(w)) continue;
      if (PROPER.has(w) || /^[A-ZĀĪŪḤẒʿ]+(-[A-ZĀĪŪḤẒʿ]+)+$/u.test(w) || /^[A-Z]$/.test(w)) continue;
      fail(where, `Title Case word "${w}" (use sentence case): "${line}"`);
    }
  }
}

/**
 * The copy guardrails for active lesson copy: leaked game terms and roots named by meaning everywhere;
 * English glosses after Arabic words in manifest (human-written) copy, where `glosses` is set.
 */
function lintLine(where: string, line: CopyLine | undefined, opts: { glosses?: boolean; postCheck?: boolean } = {}) {
  if (line === undefined) return;
  for (const msg of gameTermErrors(line)) fail(where, `${msg}: "${line}"`);
  for (const msg of gerundRootErrors(line)) fail(where, `${msg}: "${line}"`);
  for (const msg of vagueCopyErrors(line)) fail(where, `${msg}: "${line}"`);
  // Answer boxes: known words as popovers (bare typed words anywhere; plain word tokens after Check),
  // no narrated UI colour, and no `Arabic (English)` gloss in feedback (templates' pre-check prompts excepted).
  for (const msg of bareArabicWordErrors(line, { postCheck: opts.postCheck })) fail(where, `${msg}: "${line}"`);
  if (opts.postCheck) for (const msg of uiColorNarrationErrors(line)) fail(where, `${msg}: "${line}"`);
  if (opts.glosses || opts.postCheck) for (const msg of parentheticalGlossErrors(line)) fail(where, `${msg}: "${line}"`);
}

/** Copy slots shown only after Check (the answer box): right-answer feedback, the wrong-answer hint, the reveal. */
export const POST_CHECK_KEYS: ReadonlySet<string> = new Set(["onCorrect", "hint", "wrongHint", "reveal"]);

/** Template copy: check with every `{{param}}` swapped for a neutral stand-in. */
function checkTemplate(where: string, template: CopyLine | undefined) {
  if (template === undefined) return;
  checkLine(where, template.replace(/\{\{\w+\}\}/g, "{article}"));
}

for (const [k, t] of Object.entries(PROMPT_TEMPLATES)) {
  checkTemplate(`template ${k}`, t);
  lintLine(`template ${k}`, t);
}
for (const [k, t] of Object.entries(TEACH_TEMPLATES)) {
  const tpl = t as { eyebrow: string; title?: string; body?: string };
  checkLine(`teach ${k} eyebrow`, tpl.eyebrow, { label: true });
  checkTemplate(`teach ${k} title`, tpl.title);
  checkTemplate(`teach ${k} body`, tpl.body);
  for (const part of [tpl.eyebrow, tpl.title, tpl.body]) lintLine(`teach ${k}`, part);
}
for (const [k, t] of Object.entries(LESSON_UI)) {
  checkLine(`ui ${k}`, t, { label: !/[.!?]$/.test(t) });
  lintLine(`ui ${k}`, t);
}
// Lesson component chrome (`src/data/uiCopy.ts`): plain labels and lines, lower-case captions allowed. Lines that name
// the parked game layer (Vaults, Ink, charms, the Forge) skip the game-term check; nothing else does.
const GAME_LAYER_UI = new Set(["runner.inkEarned", "runner.vaultHand", "runner.vaultsUnlocked", "runner.firstVault", "placement.ink", "placement.charms", "legacy.forgeEyebrow", "legacy.forgeTitle"]);
for (const [group, lines] of Object.entries(UI_COPY)) {
  for (const [k, t] of Object.entries(lines as Record<string, string>)) {
    const where = `uiCopy ${group}.${k}`;
    // A slot reads as a plain word; a keyboard key (Esc) is a name, like a proper noun.
    checkLine(where, t.replace(/\{\{\w+\}\}/g, "word").replace(/\(Esc\)/g, "(esc)"), { lowerStartOk: true, label: !/[.!?]$/.test(t) });
    if (!GAME_LAYER_UI.has(`${group}.${k}`)) lintLine(where, t);
  }
}
// Daily Warm-Up, the boost and the Root Mastery panel (SPEC §13): the miss lines are answer boxes.
for (const [k, t] of Object.entries(MASTERY_UI)) {
  checkTemplate(`mastery ${k}`, t);
  lintLine(`mastery ${k}`, t, { postCheck: k.startsWith("miss") });
}
// The Journey workspace and the Root Codex: labels and sentences in the same everyday English.
for (const [k, t] of [...Object.entries(WORKSPACE_UI), ...Object.entries(CODEX_UI)]) {
  checkTemplate(`workspace ${k}`, t);
  lintLine(`workspace ${k}`, t);
}
// The Journey's star labels and chapter names (`src/data/journeyLabels.ts`): names like lesson titles (so Title
// Case is fine), but plain English, quote-free, trimmed, and distinct between the stars of one chapter.
{
  const label = (where: string, text: string | undefined) => {
    if (!text) return fail(where, "missing label");
    check(!ARABIC.test(text), where, `no Arabic in a Journey label: "${text}"`);
    check(text.trim() === text && !/\s{2,}/.test(text), where, `stray spaces: "${text}"`);
    check(!/[“”"‘’'{}]/.test(text), where, `no quotes or tokens in a Journey label: "${text}"`);
    for (const msg of [...transliterationQuoteErrors(text), ...gameTermErrors(text)]) fail(where, `${msg}: "${text}"`);
  };
  const chapters = [...new Set(LESSON_IDS.map((id) => LESSONS_BY_ID[id].chapter))];
  for (const ch of chapters) {
    label(`journey chapter ${ch} title`, CHAPTER_TITLES[ch]);
    const names = LESSON_IDS.filter((id) => LESSONS_BY_ID[id].chapter === ch).map((id) => NODE_LABELS[id]);
    check(new Set(names).size === names.length, `journey chapter ${ch}`, `two stars share a label: ${names.join(", ")}`);
  }
  for (const id of LESSON_IDS) label(`journey ${id} label`, NODE_LABELS[id]);
  for (const id of Object.keys(NODE_LABELS)) check((LESSON_IDS as readonly string[]).includes(id), `journey ${id}`, "a label for an unknown lesson");
  for (const ch of Object.keys(CHAPTER_TITLES)) check((chapters as readonly number[]).includes(Number(ch)), `journey chapter ${ch}`, "a title for an unknown chapter");
}
for (const id of LETTER_IDS) {
  // A card header reads "name · sound label" (`ʿayn · deep throat`): quote-free, never a lone ʿ.
  for (const msg of [...soundLabelErrors(LETTERS[id].name), ...soundLabelErrors(letterCardLabel(LETTERS[id]))]) fail(`letter ${id} card label`, msg);
  checkLine(`letter ${id} sound`, LETTERS[id].sound, { lowerStartOk: true });
  checkLine(`letter ${id} shape`, LETTERS[id].shapeNote.replace(/[؀-ۿ]/g, "").replace(/\s+/g, " ").trim());
}
for (const id of PATTERN_IDS) {
  checkLine(`pattern ${id} rule`, PATTERN_ENTITIES[id].plainRule);
  checkLine(`pattern ${id} bridge`, PATTERN_ENTITIES[id].englishBridge);
  checkLine(`pattern ${id} rule + bridge`, `${PATTERN_ENTITIES[id].plainRule} ${PATTERN_ENTITIES[id].englishBridge}`);
  checkLine(`pattern ${id} row cue`, PATTERN_ENTITIES[id].rowCue, { label: true });
  lintLine(`pattern ${id} row cue`, PATTERN_ENTITIES[id].rowCue);
}
for (const id of VOWEL_PAIR_IDS) {
  const p = VOWEL_PAIRS[id];
  checkLine(`vowel pair ${id} title`, p.title, { label: true });
  for (const part of [p.shortMark, p.letterAlone, p.combinedLong]) {
    checkLine(`vowel pair ${id} ${part.name}`, part.explanation);
    checkLine(`vowel pair ${id} ${part.name} label`, part.label, { label: true });
  }
}
for (const [k, v] of Object.entries(VOWEL_SIGN_NOTES)) if (v.how) checkLine(`vowel note ${k}`, v.how);

/* ---------- Glossary ---------- */

check(GLOSSARY_IDS.every((id) => GLOSSARY[id]?.id === id), "glossary", "every glossary id needs its entry");
for (const id of GLOSSARY_IDS) {
  const entry = GLOSSARY[id];
  for (const msg of glossaryEntryErrors(entry, (key) => AUDIO_CLIPS_BY_KEY.has(key))) fail(`glossary ${id}`, msg);
  checkLine(`glossary ${id} definition`, entry.shortDef);
  check(glossaryTerms(entry.shortDef).length === 0, `glossary ${id}`, "a definition can't name another glossary term (a card never opens a card)");
  // An Arabic-named term (الـ, فِي) is named by its own vetted text, the same as its symbol, plus an English name.
  const arabicName = ARABIC.test(entry.displayName);
  check(!arabicName || (entry.displayName === entry.arabicSymbol && Boolean(entry.englishName)), `glossary ${id}`, "an Arabic name must equal its arabicSymbol and come with an englishName");
  check(!ARABIC.test(entry.shortDef) && !ARABIC.test(entry.englishName ?? ""), `glossary ${id}`, "Arabic belongs in arabicSymbol / example, not the English");
  check(entry.example.caption === undefined || !ARABIC.test(entry.example.caption), `glossary ${id}`, "the example caption is English / transliteration");
  for (const label of [entry.displayName, entry.englishName, entry.example.caption]) {
    if (label && !ARABIC.test(label)) for (const msg of soundLabelErrors(label)) fail(`glossary ${id}`, msg);
  }
}

/* ---------- Manifests ---------- */

check(LESSON_IDS.every((id) => LESSON_MANIFESTS[id]?.id === id), "manifests", "every lesson needs a manifest with a matching id");
check(Object.keys(LESSON_MANIFESTS).length === LESSON_IDS.length, "manifests", "a manifest exists for an unknown lesson");

function specIds(spec: StepSpec): { words: WordId[]; letters: string[] } {
  const s = spec as unknown as Record<string, unknown>;
  const words = ["wordId", "from", "lookAlikeId"].map((k) => s[k]).filter((v): v is WordId => typeof v === "string");
  // Compared words (one or a list), payoff foils and a look-alike trap's word.
  for (const k of ["compareWith", "foils"]) words.push(...[s[k]].flat().filter((v): v is WordId => typeof v === "string"));
  const lookAlike = s.lookAlike as { letter?: string; wordId?: WordId } | undefined;
  if (lookAlike?.wordId) words.push(lookAlike.wordId);
  for (const k of ["words", "wordIds", "options"]) if (Array.isArray(s[k])) words.push(...(s[k] as unknown[]).filter((v): v is WordId => typeof v === "string"));
  // Word / glue references (`listen_pick`), a `read_check` pair, `family_compare` extras.
  for (const ref of [s.target, ...(Array.isArray(s.options) ? s.options : [])] as unknown[]) if (ref && typeof ref === "object" && "word" in ref) words.push((ref as { word: WordId }).word);
  const show = s.show as { pair?: WordId[] } | undefined;
  if (show?.pair) words.push(...show.pair);
  const extras = s.extras as { words?: WordId[] } | undefined;
  if (extras?.words) words.push(...extras.words);
  const letters = ["letter", "insert"].map((k) => s[k]).filter((v): v is string => typeof v === "string");
  if (lookAlike?.letter) letters.push(lookAlike.letter);
  if (Array.isArray(s.letters)) letters.push(...(s.letters as string[]));
  if (Array.isArray(s.families)) for (const f of s.families as Array<{ wordIds: WordId[] }>) words.push(...f.wordIds);
  return { words, letters };
}

function checkSpecRefs(where: string, spec: StepSpec) {
  const { words, letters } = specIds(spec);
  for (const w of words) check(WORDS[w], where, `unknown word "${w}"`);
  for (const l of letters) check(LETTERS[l as keyof typeof LETTERS], where, `unknown letter "${l}"`);
  const s = spec as unknown as Record<string, unknown>;
  for (const r of [s.rootId, s.introducesRoot]) if (typeof r === "string") check(ROOTS[r as keyof typeof ROOTS], where, `unknown root "${r}"`);
  if (typeof s.pattern === "string") check(PATTERN_ENTITIES[s.pattern as keyof typeof PATTERN_ENTITIES], where, `unknown pattern "${s.pattern}"`);
  if (typeof s.pair === "string") check(VOWEL_PAIRS[s.pair as keyof typeof VOWEL_PAIRS], where, `unknown vowel pair "${s.pair}"`);
  if (typeof s.duel === "string") check(ACOUSTIC_DUELS[s.duel as keyof typeof ACOUSTIC_DUELS], where, `unknown duel "${s.duel}"`);
  if (Array.isArray(s.families)) {
    for (const f of s.families as Array<{ rootId: string; wordIds: WordId[] }>) {
      check(ROOTS[f.rootId as keyof typeof ROOTS], where, `unknown root "${f.rootId}"`);
      for (const w of f.wordIds) check(WORDS[w]?.rootId === f.rootId, where, `${w} is not in the ${f.rootId} family`);
    }
  }
  // A phrase check with a blank template: its choices (and answer) are the words that fill the blanks, so they
  // continue the template's sentence in lowercase (`left · exit`).
  checkCopyStrings(where, spec, "", true, true, typeof s.blankTemplate === "string");
  if (typeof s.setId === "string") check(COUSIN_FOIL_SETS.some((c) => c.id === s.setId), where, `unknown cousin set "${s.setId}"`);
  if (typeof s.family === "string" || typeof s.dots === "string") {
    const fam = (s.family ?? s.dots) as string;
    check(DOT_FAMILIES.some((f) => f.id === fam), where, `unknown dot family "${fam}"`);
  }
  const glueIds = [
    ...(Array.isArray(s.glue) ? (s.glue as string[]) : []),
    ...((s.extras as { glue?: string[] } | undefined)?.glue ?? []),
    ...(Array.isArray(s.introduces) ? (s.introduces as string[]) : ((s.introduces as { glue?: string[] } | undefined)?.glue ?? [])),
    ...([s.target, ...(Array.isArray(s.options) ? s.options : [])] as unknown[]).flatMap((r) => (r && typeof r === "object" && "glue" in r ? [(r as { glue: string }).glue] : [])),
  ];
  for (const g of glueIds) check(GLUE_WORDS[g as keyof typeof GLUE_WORDS], where, `unknown glue word "${g}"`);
  if (spec.kind === "listen_pick") {
    const ids = spec.options.map(lexId);
    check(ids.includes(lexId(spec.target)), where, "options must include the answer");
    check(new Set(ids).size === ids.length, where, "duplicate options");
    for (const g of spec.introduces ?? []) check(ids.includes(`glue:${g}`), where, `introduces ${g}, which is not among its options`);
  } else if (Array.isArray(s.options)) {
    const opts = s.options as WordId[];
    check(opts.includes(s.wordId as WordId), where, "options must include the answer");
    check(new Set(opts).size === opts.length, where, "duplicate options");
  }
  if (typeof s.answer === "string") check(Array.isArray(s.choices) && (s.choices as string[]).includes(s.answer), where, `answer "${s.answer}" is not among its choices`);
  // A compared word's caption may pick one of its own vetted meanings (`Desk / Office` → `Office`), nothing else.
  const glossChoice = s.compareGloss as Record<string, string> | undefined;
  for (const [id, gloss] of Object.entries(glossChoice ?? {})) {
    const compared = [s.kind === "pattern_intro" ? s.wordIds : s.compareWith].flat();
    check(compared.includes(id), where, `compareGloss names ${id}, which is not a compared word`);
    check(WORDS[id as WordId]?.english.split(" / ").includes(gloss), where, `compareGloss "${gloss}" is not a vetted meaning of ${id}`);
  }
  const callout = s.callout as { wordId: string; text: string } | undefined;
  if (callout) check(WORDS[callout.wordId as WordId], where, `unknown callout word "${callout.wordId}"`);
}

/**
 * Keys whose strings are IDs or enum values, at any depth (and every string under them): checked by the
 * reference checks above, and here only for typed Arabic. Every other string in a step is copy.
 */
const ID_KEYS: ReadonlySet<string> = new Set([
  "kind", "wordId", "from", "lookAlikeId", "compareWith", "words", "wordIds", "options", "target", "show", "pair",
  "letter", "insert", "letters", "marks", "rootId", "pattern", "duel", "setId", "family", "dots", "glue", "introduces",
  "extras", "families", "vowel", "tiles", "tone", "contrast", "foils", "lookAlike", "forms", "introducesRoot", "contrastWith", "definite", "joins", "rootIds",
]);

/**
 * Every copy string in a manifest step, recursively and by default: `note`, `prompt`, `hint`, `onCorrect`,
 * `reveal`, a callout's `text`, read-check `choices`, and any secondary slot a step gains later (a footnote,
 * a caption, a subtext). Each gets the full line check (tokens, glossary terms, sentence case, no typed
 * Arabic) and the guardrails (game terms, roots named by meaning, `Arabic (English)` glosses), so no slot
 * can slip past the validator. A new ID field fails the sentence-case check until it is listed in ID_KEYS.
 */
export function checkCopyStrings(where: string, value: unknown, path = "", copy = true, glosses = true, blankFills = false) {
  if (typeof value === "string") {
    if (!copy) {
      check(!ARABIC.test(value), `${where} ${path}`, `typed Arabic in an ID field: "${value}"`);
      return;
    }
    // Ear-contrast side labels are sound cues, lowercase like the lexicon's own `cue` (`light th`); blank fills
    // (`blankFills`: a phrase check's choices and answer) continue their template's sentence.
    const lowerStartOk = path.startsWith("contrastLabels.") || (blankFills && /^(?:choices\[\d+\]|answer)$/.test(path));
    checkLine(`${where} ${path}`, value, lowerStartOk ? { lowerStartOk: true } : {});
    const key = path.split(".").pop()!.replace(/\[\d+\]$/, "");
    lintLine(`${where} ${path}`, value, { glosses, postCheck: POST_CHECK_KEYS.has(key) });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => checkCopyStrings(where, item, `${path}[${i}]`, copy, glosses, blankFills));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) checkCopyStrings(where, item, path ? `${path}.${key}` : key, copy && !ID_KEYS.has(key), glosses, blankFills);
  }
}

/**
 * Spoiler rule: before the learner answers, a word popover (`{wordref:id}`) never shows a word the drill
 * asks for (`stepSpoilerWords`: a blind listening target or option, a spelling target, a Root Spotter word,
 * an unseen word to deduce). Only the lines shown before Check count (intro, prompt, vowel callout,
 * answer choices); feedback after Check may use popovers. Returns one message per leak.
 */
export function wordRefSpoilers(step: LessonStep): string[] {
  const drillWords: ReadonlySet<string> = stepSpoilerWords(step);
  if (drillWords.size === 0) return [];
  const copy = "copy" in step && typeof step.copy === "object" ? step.copy : undefined;
  const lines = [
    copy?.intro,
    copy?.prompt,
    copy?.footnote,
    "callout" in step ? step.callout?.text : undefined,
    ...("choices" in step && step.choices ? step.choices : []),
  ].filter((v): v is string => typeof v === "string");
  return lines.flatMap((line) => wordRefIds(line).filter((id) => drillWords.has(id)).map((id) => `word popover {wordref:${id}} would give away the drill's answer`));
}

/** Option texts that a learner could not tell apart once harakat are stripped. */
function ambiguous(texts: readonly string[]): boolean {
  return texts.some((a, i) => texts.some((b, j) => i < j && matchesUnvoweled(a, b)));
}

function checkStep(where: string, step: LessonStep) {
  const s = step as Record<string, unknown>;
  // The compiled copy (manifest lines plus the filled shared templates), every field at any depth. The
  // gloss rule stays on the manifest lines (above): the vetted templates fill `{{word}} ({{english}})`.
  if ("copy" in step && step.copy && typeof step.copy === "object") checkCopyStrings(where, step.copy, "copy", true, false);
  if ("options" in step && "correctIndex" in step) {
    // A guess / decode with English `choices` answers from those instead of its (empty) word options.
    const options = ((step.kind === "guess" || step.kind === "decode") && step.choices ? step.choices : step.options) as readonly unknown[];
    check(options.length >= 2, where, "needs at least 2 options");
    check(step.correctIndex >= 0 && step.correctIndex < options.length, where, "answer index out of range");
    check(new Set(options.map((o) => JSON.stringify(o))).size === options.length, where, "duplicate options");
  }
  switch (step.kind) {
    case "blind_audio":
    case "listen_contrast":
    case "meaning_pick":
    case "decode":
    case "guess":
    case "deduce":
      if ((step.kind === "guess" || step.kind === "decode") && step.compareWith) {
        check(step.compareWith.length > 0 && new Set(step.compareWith).size === step.compareWith.length && !step.compareWith.includes(step.wordId), where, "compareWith must list distinct known words, not the word itself");
        for (const id of step.compareWith) {
          check(WORDS[id].pattern !== undefined && WORDS[id].pattern === WORDS[step.wordId].pattern, where, `compareWith ${id} must share the word's pattern`);
          if (step.kind === "guess") check(!step.newRoot || WORDS[id].rootId !== WORDS[step.wordId].rootId, where, `newRoot: the compared word ${id} must come from another root`);
        }
      }
      if ((step.kind === "guess" || step.kind === "decode") && step.choices) {
        check(step.options.length === 0, where, "a step has either word options or English choices, not both");
        step.choices.forEach((line, i) => checkLine(`${where} choice ${i + 1}`, line));
        check(new Set(step.choices.map((l) => l.toLowerCase())).size === step.choices.length, where, "two choices say the same thing");
        break;
      }
      check(step.options[step.correctIndex] === step.wordId, where, "the answer is not the step's word");
      if (step.kind === "listen_contrast" && step.sameLetters) {
        // An opt-in vowel contrast (دَرَسَ vs. دَرْس): exactly two fully voweled options that really do share their
        // bare letters and differ only in their harakat. Every other word pick still needs options that differ bare.
        const [a, b] = step.options.map((id) => WORDS[id].voweled);
        check(step.options.length === 2 && matchesUnvoweled(a, b) && a !== b, where, "sameLetters needs exactly two options that differ only in their harakat");
      } else check(!ambiguous(step.options.map((id) => WORDS[id].voweled)), where, "two options read the same without harakat");
      if (step.kind === "decode" || step.kind === "guess" || step.kind === "deduce") {
        const glosses = step.options.map((id) => WORDS[id].english.toLowerCase());
        check(new Set(glosses).size === glosses.length, where, "two options share an English meaning");
      }
      break;
    case "dot_placer": {
      const l = letterByGlyph(step.letter);
      const answer = step.options[step.correctIndex];
      check(l && sameDots(answer, { zone: l.dotPosition, count: l.dotCount }), where, "the dot answer disagrees with the letter entity");
      check(step.options === DOT_OPTIONS || step.options.length === DOT_OPTIONS.length, where, "unexpected dot options");
      check(step.options.filter((o) => sameDots(o, answer)).length === 1, where, "the dot answer is not unique");
      check(letterClusters(WORDS[step.wordId].voweled)[step.position]?.base === step.letter, where, "dot position does not hold the letter");
      break;
    }
    case "join_or_break": {
      const [a, b] = step.letters;
      const bases = letterClusters(WORDS[step.wordId].voweled).map((c) => c.base);
      check(bases[step.position] === a && bases[step.position + 1] === b, where, "the letter pair is not in the word at that position");
      check(step.joins === letterByGlyph(a)?.connectsLeft, where, "joins disagrees with the letter entity");
      check(step.correctIndex === (step.joins ? 0 : 1), where, "answer disagrees with joins");
      break;
    }
    case "letter_spot": {
      const clusters = letterClusters(WORDS[step.wordId].voweled);
      check(step.targets.length > 0 && step.targets.every((t) => t >= 0 && t < clusters.length), where, "target out of range");
      check(new Set(step.targets.map((t) => clusters[t].base)).size === step.targets.length, where, "targets must be distinct letters");
      if (step.spotlight) check(step.targets.some((t) => clusters[t].base === step.spotlight), where, "spotlight letter is not a target");
      // Unambiguous: each target letter appears once in the word (or the prompt would need a position).
      for (const t of step.targets) check(clusters.filter((c) => c.base === clusters[t].base).length === 1 || step.spotlight, where, `letter ${clusters[t].base} appears more than once`);
      if (step.lookAlike) {
        const pair = step.lookAlike;
        // The trap: the look-alike never joins forward, the spotted letter does, and both pairs are pure slices.
        check(pair.joinedLetter === step.spotlight, where, "a look-alike pair must join the spotted letter");
        check(NON_CONNECTORS.has(pair.gappedLetter) && !NON_CONNECTORS.has(pair.joinedLetter), where, "a look-alike pair needs a non-connecting letter next to a connecting one");
        check(pair.gapped.startsWith(pair.gappedLetter) && letterClusters(pair.gapped).length === 2 && VETTED_TEXT.includes(pair.gapped), where, `look-alike slice "${pair.gapped}" is not a vetted two-letter slice`);
        check(pair.joined.startsWith(pair.joinedLetter) && letterClusters(pair.joined).length === 2 && WORDS[step.wordId].voweled.includes(pair.joined), where, `joined slice "${pair.joined}" is not a slice of the word`);
      }
      break;
    }
    case "phrase_fill": {
      const answer = step.tokens[step.targetIndex];
      check(step.options[step.correctIndex] === answer, where, "the phrase answer is not the target token");
      check(!ambiguous(step.options.map(stripHarakat)), where, "two phrase options read the same without harakat");
      break;
    }
    case "analogy": {
      const rebuilt = [...step.base.slice(0, step.options[step.correctIndex]), step.insert, ...step.base.slice(step.options[step.correctIndex])].join("");
      check(rebuilt === WORDS[step.wordId].voweled, where, "inserting at the answer gap does not rebuild the word");
      break;
    }
    case "payoff_run":
      for (const r of step.rounds) check(r.options[r.correctIndex] === r.wordId && !ambiguous(r.options.map((id) => WORDS[id].voweled)), where, `payoff round ${r.wordId} is invalid`);
      break;
    case "comprehension": {
      const english = LESSONS_BY_ID[step.lessonId].passage?.sentenceEnglish ?? [];
      check(step.options[step.correctIndex] === step.sentence && step.sentence < english.length, where, "comprehension answer is invalid");
      break;
    }
    case "listen_pick": {
      check(lexId(step.options[step.correctIndex]) === lexId(step.target), where, "the answer is not the step's target");
      check(!ambiguous(step.options.map(lexText)), where, "two options read the same without harakat");
      for (const ref of step.options) check(AUDIO_CLIPS_BY_KEY.has(lexAudioKey(ref)), where, `no clip for ${lexId(ref)}`);
      break;
    }
    case "read_check": {
      check(step.choices.length >= 2 && step.correctIndex >= 0 && step.correctIndex < step.choices.length, where, "answer index out of range");
      check(new Set(step.choices.map((l) => l.toLowerCase())).size === step.choices.length, where, "two choices say the same thing");
      if (step.show.type === "pair") {
        const [a, b] = step.show.wordIds;
        check(a !== b && WORDS[a].pattern !== undefined && WORDS[a].pattern === WORDS[b].pattern, where, "a read_check pair must be two words with the same pattern");
      } else {
        check(storySentences(step.show.lessonId)[step.show.index]?.text === step.show.text, where, "the sentence is not the lesson's story text");
        checkStoryAudio(where, step.show.text);
      }
      break;
    }
    case "story": {
      if (step.display.type === "story") for (const x of storySentences(step.display.lessonId)) checkStoryAudio(where, x.text);
      if (step.display.type === "families") for (const g of step.display.extras?.glue ?? []) check(AUDIO_CLIPS_BY_KEY.has(lexAudioKey({ glue: g })), where, `no clip for glue ${g}`);
      // An opt-in phrase check: a valid answer, distinct English choices, both feedback lines, no word popover
      // before Check (the choices sit beside a phrase whose meaning they ask for), and its "Hear phrase" clip.
      if (step.display.type === "phrase" && step.display.check) {
        const q = step.display.check;
        const at = `${where} check`;
        check(q.choices.length >= 2 && q.correctIndex >= 0 && q.correctIndex < q.choices.length, at, "answer index out of range");
        check(new Set(q.choices.map((l) => l.toLowerCase())).size === q.choices.length, at, "two choices say the same thing");
        check(q.copy.wrongHint && q.copy.onCorrect, at, "needs a wrong-answer hint and a right-answer line");
        for (const [k, v] of Object.entries(q.copy)) checkLine(`${at} copy.${k}`, v);
        // A blank template: a full sentence with blanks; its choices fill them (lowercase, one part per blank).
        if (q.blankTemplate) {
          checkLine(`${at} blankTemplate`, q.blankTemplate);
          const blanks = blankTemplateParts(q.blankTemplate).length - 1;
          check(blanks > 0, at, "a blank template needs a _____ blank");
          q.choices.forEach((line, c) => check(blankFills(line).length === blanks, at, `choice ${c + 1} does not fill every blank once`));
          // Filled with the right answer, the template is the phrase's vetted English, word for word.
          const parts = blankTemplateParts(q.blankTemplate);
          const fills = blankFills(q.choices[q.correctIndex] ?? "");
          const filled = parts.map((p, i) => p + (fills[i] ?? "")).join("");
          check(filled === `${WORDS[step.display.wordId].phraseEnglish}.`, at, `the template filled with the answer reads "${filled}", not the phrase's English`);
        }
        // Locked words: the words the check tests, never a peek tile.
        if (q.lockedWords) {
          const count = phraseWords(WORDS[step.display.wordId].phraseVoweled).length;
          check(q.lockedWords.length > 0 && q.lockedWords.every((i) => i >= 0 && i < count), at, "a locked word index is outside the phrase");
        }
        q.choices.forEach((line, c) => {
          checkLine(`${at} choice ${c + 1}`, line, q.blankTemplate ? { lowerStartOk: true } : {});
          check(wordRefIds(line).length === 0, at, `choice ${c + 1} has a word popover before Check`);
        });
        for (const line of [step.title, step.copy]) if (line) check(wordRefIds(line).length === 0, at, "a word popover before Check would gloss the phrase");
        if (step.display.wholeClip) check(AUDIO_CLIPS_BY_KEY.has(phraseAudioKey(step.display.wordId)), at, `no clip for ${phraseAudioKey(step.display.wordId)}`);
      }
      break;
    }
    case "story_sentence": {
      // A progressive story beat: its sentence and every earlier one (shown dimmed above it) play their clips.
      const sentences = storySentences(step.lessonId);
      check(step.index >= 0 && step.index < sentences.length, where, `no story sentence ${step.index}`);
      for (const x of sentences.slice(0, step.index + 1)) checkStoryAudio(where, x.text);
      checkLine(`${where} eyebrow`, step.eyebrow, { label: true });
      checkLine(`${where} copy`, step.copy);
      const q = step.check;
      if (q) {
        const at = `${where} check`;
        check(q.choices.length >= 2 && q.correctIndex >= 0 && q.correctIndex < q.choices.length, at, "answer index out of range");
        check(new Set(q.choices.map((l) => l.toLowerCase())).size === q.choices.length, at, "two choices say the same thing");
        check(q.copy.prompt && q.copy.wrongHint && q.copy.onCorrect, at, "needs a prompt, a wrong-answer hint and a right-answer line");
        checkCopyStrings(at, q.copy, "copy", true, false);
        for (const [k, v] of Object.entries(q.copy)) checkLine(`${at} copy.${k}`, v);
        q.choices.forEach((line, c) => checkLine(`${at} choice ${c + 1}`, line));
      }
      break;
    }
    case "cousin": {
      const set = COUSIN_FOIL_SETS.find((c) => c.id === step.setId);
      const answer = step.options[step.correctIndex];
      check(set && answer.kind === "word" && answer.id === set.trueCousinId, where, "the cousin answer is not the true cousin");
      break;
    }
  }
  // Copy on the step.
  const copy = step.kind === "story" || step.kind === "story_sentence" ? undefined : (s.copy as Record<string, string | undefined> | undefined);
  for (const [k, v] of Object.entries(copy ?? {})) checkLine(`${where} copy.${k}`, v);
  if (step.kind === "teach" || step.kind === "root_reveal") {
    checkLine(`${where} eyebrow`, step.text.eyebrow, { label: true });
    checkLine(`${where} title`, step.text.title, { label: true });
    checkLine(`${where} body`, step.text.body);
  }
  if (step.kind === "story") {
    checkLine(`${where} eyebrow`, step.eyebrow, { label: true });
    checkLine(`${where} title`, step.title, { label: true });
    checkLine(`${where} copy`, step.copy);
  }
  for (const msg of wordRefSpoilers(step)) fail(where, msg);
  // Every audio clip the step's word plays exists.
  if ("wordId" in step) check(AUDIO_CLIPS_BY_KEY.has(wordAudioKey(step.wordId)), where, `no clip for ${step.wordId}`);
}

/* ---------- Stories (owner-vetted read-along sentences) ---------- */

/**
 * Every word of a story sentence plays a clip (a word, glue, passage or story clip), and a proclitic وَ is never
 * a tile of its own: it joins the next word, and that joined word has its own natural clip (`wa_al_katib`).
 */
function checkStoryAudio(where: string, sentence: string) {
  for (const token of splitArabicTokens(sentence)) check(passageTokenAudioKey(token) && AUDIO_CLIPS_BY_KEY.has(passageTokenAudioKey(token)!), where, `story word "${token}" has no clip`);
  for (const chunk of phraseChunks(phraseWords(sentence))) {
    check(chunk.text !== GLUE_WORDS.wa.text, where, `a lone ${GLUE_WORDS.wa.text} tile (it must join the next word)`);
    if (chunk.words.length > 1) check(chunk.key && AUDIO_CLIPS_BY_KEY.has(chunk.key), where, `joined word "${chunk.text}" has no clip of its own`);
  }
}

/** Vetted text a story word may be: a word, a glue word, a phrase or passage word, or `الـ` + a vetted word. */
const VETTED_TOKENS = new Set<string>([
  ...WORD_IDS.flatMap((id) => [WORDS[id].voweled, ...splitArabicTokens(WORDS[id].phraseVoweled)]),
  ...GLUE_IDS.map((id) => GLUE_WORDS[id].text),
  ...LESSON_IDS.flatMap((id) => splitArabicTokens(LESSONS_BY_ID[id].passage?.text ?? "").map(stripPunctuation)),
]);
const ARTICLE = DEFINITE_PREFIX.text.replace(ZWJ, "").replace("ـ", "");
for (const story of Object.values(STORIES)) {
  if (!story) continue;
  const where = `story ${story.lessonId}`;
  check(story.sentences.length > 0, where, "has no sentences");
  story.sentences.forEach((x, i) => {
    check(x.english.trim() && /^[A-Z]/.test(x.english) && !ARABIC.test(x.english), `${where} s${i}`, "needs plain sentence-case English");
    for (const token of splitArabicTokens(x.text)) {
      const { article, stem } = splitDefiniteArticle(token);
      const vetted = VETTED_TOKENS.has(token) || (article === ARTICLE && WORD_IDS.some((id) => WORDS[id].voweled === stem));
      check(vetted, `${where} s${i}`, `"${token}" is not vetted text`);
    }
    checkStoryAudio(`${where} s${i}`, x.text);
  });
}

for (const lessonId of LESSON_IDS) {
  const manifest = LESSON_MANIFESTS[lessonId];
  if (!manifest) continue;
  manifest.steps.forEach((spec, i) => checkSpecRefs(`${lessonId} spec ${i + 1} (${spec.kind})`, spec));
  checkLine(`${lessonId} wrapUp`, manifest.wrapUp);
  lintLine(`${lessonId} wrapUp`, manifest.wrapUp, { glosses: true });
  let compiled;
  try {
    compiled = compileLesson(lessonId);
  } catch (e) {
    fail(lessonId, `does not compile: ${(e as Error).message}`);
    continue;
  }
  for (const id of compiled.autoTaught) warn(lessonId, `the Teacher had to insert "${id}" (teach it in the manifest first)`);
  const ids = compiled.steps.map((s) => s.id);
  check(new Set(ids).size === ids.length, lessonId, `duplicate step ids: ${ids.filter((x, i) => ids.indexOf(x) !== i).join(", ")}`);
  let run = 0;
  let last = "";
  for (const step of compiled.steps) {
    if (isGradedStep(step)) {
      run = step.kind === last ? run + 1 : 1;
      last = step.kind;
      check(run <= MAX_SAME_MECHANIC_RUN, lessonId, `more than ${MAX_SAME_MECHANIC_RUN} "${step.kind}" steps in a row`);
    }
    checkStep(`${lessonId} ${step.id}`, step);
  }
  // Each lesson's own words are all met by the end of it.
  const met = new Set(compiled.steps.flatMap((s) => ("wordId" in s ? [s.wordId] : s.kind === "story" && s.display.type === "words" ? s.display.wordIds : [])));
  for (const w of LESSONS_BY_ID[lessonId].wordIds) check(met.has(w), lessonId, `lesson word ${w} never appears in a step`);
}

/* ---------- Code: no lesson-ID branches ---------- */

// Every chapter on the path (L1-1 … L3-P and later ones).
const LESSON_ID_LITERAL = /["'`]L[1-9]-(?:[1-9]|P)[a-z]?["'`]/;
const LESSON_ID_ANY = /\bL[1-9]-(?:[1-9]|P)\b/;
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|jsx?)$/.test(f) ? [p] : [];
  });
}
const runner = path.join(ROOT_DIR, "src", "components", "lesson", "LessonRunner.tsx");
check(!LESSON_ID_ANY.test(readFileSync(runner, "utf8")), "LessonRunner.tsx", "mentions a lesson ID");
for (const file of [...walk(path.join(ROOT_DIR, "src", "components", "lesson")), path.join(ROOT_DIR, "src", "engine", "lessonPlan.ts")]) {
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (LESSON_ID_LITERAL.test(line)) fail(`${path.relative(ROOT_DIR, file)}:${i + 1}`, `hard-coded lesson ID: ${line.trim()}`);
    });
}

/* ---------- Code: quote-free sound labels (SPEC §12N) ---------- */

// A component never wraps a letter's transliteration symbol in quotes (`“{entity.latin}”` rendered `“ʿ”`).
const QUOTED_LATIN = /[“"'‘]\$?\{[^}]*\blatin\b[^}]*\}[”"'’]/;
for (const file of walk(path.join(ROOT_DIR, "src", "components"))) {
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (QUOTED_LATIN.test(line)) fail(`${path.relative(ROOT_DIR, file)}:${i + 1}`, `a transliteration symbol in quotes (use letterCardLabel, no quotes): ${line.trim()}`);
    });
}

/* ---------- Report ---------- */

export function validateContent(): { errors: string[]; warnings: string[] } {
  return { errors: [...errors], warnings: [...warnings] };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const allowWarnings = process.argv.includes("--allow-warnings");
  for (const w of warnings) console.warn(`warning  ${w}`);
  for (const e of errors) console.error(`error    ${e}`);
  const ok = errors.length === 0 && (allowWarnings || warnings.length === 0);
  console.log(
    `validate-content: ${LESSON_IDS.length} lessons, ${LETTER_IDS.length} letters, ${VOWEL_PAIR_IDS.length} vowel pairs, ${AUDIO_CLIPS.length} clips, ${checkedLines.size} copy lines — ${errors.length} errors, ${warnings.length} warnings`,
  );
  assert.ok(ok, "validate-content failed");
}
