/**
 * Sprint 2 verification: audio manifest, lesson / review / placement plans, and lesson economy.
 * Run: npx tsx scripts/test-sprint2-lessons.ts — pure Node, no browser, exits non-zero on failure.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import ts from "typescript";
import { ARTICLE_AUDIO_KEY, AUDIO_CLIPS, AUDIO_CLIPS_BY_KEY, AUDIO_KEY_PATTERN, CLIPS_AWAITING_VOICE, contrastAudioKey, definiteAudioKey, wordAudioKey } from "../src/data/audioManifest";
import { AUDIO_VERSION, staticClipUrl } from "../src/lib/audio";
import { ONSET_CUTS, TRIM_COPIES, onsetEnd, onsetSource, pausalForm, ttsText } from "./generate-audio";
import { copyText, glossaryTerms, glossaryTokenErrors, resolveCopy, rootTokenErrors, rootTokens, wordRefIds, wordTokenErrors } from "../src/data/copy";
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
import { STORIES, definiteForm, joinedWaForm, lexText } from "../src/data/entities/lexicon";
import { rootRefInfo } from "../src/data/entities/rootRef";
import { ROOT_ENTITIES } from "../src/data/entities/roots";
import {
  createStepQueue,
  queueBack,
  queueCanGoBack,
  queueCanGoNext,
  queueOnLastStep,
  queueCommitsProgress,
  queueComplete,
  queueCurrent,
  queueDone,
  queueNext,
  type StepQueueState,
} from "../src/engine/stepQueue";
import { GLOSSARY, GLOSSARY_IDS, glossaryEntryErrors, isGlossaryId, letterGlossaryIds, type GlossaryId } from "../src/data/entities/glossary";
import { LETTERS, LETTER_IDS, letterByGlyph, letterCardLabel } from "../src/data/entities/letters";
import { PATTERN_ENTITIES, familyPatternRows, phraseTokenRoles, phraseTokenWord, wordClusterRoles, wordLetterRoles, wordTemplate } from "../src/data/entities/patterns";
import { definiteTransliteration, teachingGloss, wordRefInfo, wordTransliteration } from "../src/data/entities/wordRef";
import { ROLE_TONE } from "../src/components/ceramic/ArabicText";
import { NODE_R, layoutProblems, skyLayout } from "../src/components/workspace/constellationLayout";
import { NODE_LABELS } from "../src/data/journeyLabels";
import { VOWEL_PAIRS, exampleAudioKey, exampleText, sliceText, vowelPairExamples, vowelSyllables } from "../src/data/entities/vowels";
import { LESSON_MANIFESTS, type StepSpec } from "../src/data/lessons";
import { LESSON_UI, PROMPT_TEMPLATES } from "../src/data/promptTemplates";
import { UI_COPY } from "../src/data/uiCopy";
import { checkCopyStrings, validateContent, wordRefSpoilers } from "./validate-content";
import { CURRICULUM_VERSION, DOT_FAMILIES, LESSONS, LESSON_IDS, LETTER_NOTES, PLACEMENT_GATE, normalizeLessonIds } from "../src/data/mvpCurriculum";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, DEFINITE_PREFIX, EAR_CONTRASTS, GLUE_WORDS, PATTERNS, ROOTS, WORDS, WORD_IDS, glueGloss, wordsOfRoot } from "../src/data/mvpLexicon";
import type { CousinOption, LessonId, WordId } from "../src/data/types";
import {
  NON_CONNECTORS,
  formBaseLetters,
  getRootLetterMask,
  getWordClusterRoles,
  normalizeArabicLetter,
  hasDefiniteArticle,
  contextualCluster,
  joinedCluster,
  isNonConnector,
  isSunLetterArticle,
  letterClusters,
  letterForms,
  letterRoles,
  matchesUnvoweled,
  segmentLetters,
  splitArabicTokens,
  stripPunctuation,
  splitDefiniteArticle,
  stripHarakat,
} from "../src/engine/arabicUtils";
import { Rating, type AttemptSignal } from "../src/engine/fsrsEngine";
import { completeLesson, completeQuickReview, createInitialState, masteryTestTarget, passMasteryTest, passPlacement, recordReview } from "../src/engine/gameState";
import type { GameState, TransitionResult } from "../src/engine/gameTypes";
import {
  DEFINITE_BLANK_PREFIX,
  DOT_OPTIONS,
  MAX_SAME_MECHANIC_RUN,
  baseLetters,
  buildCraftSteps,
  buildLessonPlan,
  buildMasteryTestSteps,
  compileLesson,
  blankFills,
  blankTemplateParts,
  phraseCheckTargets,
  compileManifest,
  conceptsAfter,
  isGradedStep,
  sunLetterToken,
  buildPlacementSteps,
  buildReviewSteps,
  letterPairs,
  phraseForStar,
  sameDots,
  sentenceNeeds,
  stepConcepts,
  stepDrillWords,
  slotClue,
  wordsDeducedAfter,
  wordsTaughtBefore,
  type LessonStep,
} from "../src/engine/lessonPlan";
import { seededShuffle } from "../src/engine/random";
import { rootSpotHint, rootSpotResult, rootSpotSelected, rootSpotToggle } from "../src/engine/rootSpot";
import { ELEVENLABS_LANGUAGE_CODE, ELEVENLABS_MODEL_ID, ELEVENLABS_VOICE_SETTINGS, carrierText, contextFor, wordSpan } from "../src/lib/elevenLabs";
import { TTS_CONTEXT } from "../src/data/mvpLexicon";
import { normalizeState } from "../src/store/storage";
import { SENTENCE_GAP_MS, chunkLineGroups, chunkPlayback, phraseChunks, phraseWords, playPassage, playPhrase, type PhraseChunk } from "../src/lib/phrasePlayback";
import { chunkLookup, peekableTiles } from "../src/lib/phraseLookup";
import { familySoFar, recapCols, recapRoots, recapRows, taughtThrough } from "../src/components/mastery/recapLayout";
import { wordGloss } from "../src/components/roots/codexData";

const CH1 = ["L1-1", "L1-2", "L1-3", "L1-P"] as const;

let passed = 0;
const failures: string[] = [];
/** Async tests settle before the report. */
const pending: Promise<void>[] = [];
function test(name: string, fn: () => void | Promise<void>) {
  const fail = (error: unknown) => {
    failures.push(`✗ ${name}\n    ${error instanceof Error ? error.message : String(error)}`);
  };
  try {
    const result = fn();
    if (result instanceof Promise)
      pending.push(
        result.then(() => {
          passed += 1;
        }, fail),
      );
    else passed += 1;
  } catch (error) {
    fail(error);
  }
}
const must = (r: TransitionResult): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const T0 = Date.UTC(2026, 10, 28, 9);
const CLEAN: AttemptSignal = { correct: true, latencyMs: 3000, hintTaps: 0, audioReplays: 0 };

/* ---------- Vetted corpus: every Arabic string a plan may show must come from here ---------- */

const corpus: string[] = [];
for (const id of WORD_IDS) {
  const w = WORDS[id];
  corpus.push(w.voweled, w.partial, w.unvoweled, w.phraseVoweled, w.phrasePartial, w.phraseUnvoweled, w.ttsOverride);
}
for (const g of Object.values(GLUE_WORDS)) corpus.push(g.text, ...(g.variants ?? []));
for (const d of Object.values(ACOUSTIC_DUELS)) corpus.push(...d.contrast, ...d.pairs.flat());
for (const r of Object.values(ROOTS)) corpus.push(r.letters.join(""), ...r.letters);
for (const l of LESSONS) corpus.push(...(l.focusLetters ?? []), l.passage?.text ?? "", ...(l.story?.sentences.map((x) => x.text) ?? []));
// The owner-supplied ear-contrast minimal pairs (SPEC §12N, L2-1 Beat 2 brief).
corpus.push(...Object.values(EAR_CONTRASTS).flatMap((p) => [p.plain.text, p.hard.text]));
// The article on its own: its display text and its owner-supplied spoken form (the `al` clip).
corpus.push(DEFINITE_PREFIX.text, DEFINITE_PREFIX.tts);
// Joined clips (wa_al_katib) are a vetted phrase's proclitic وَ written onto its next token: a pure join, no new Arabic.
for (const id of WORD_IDS) splitArabicTokens(WORDS[id].phraseVoweled ?? "").forEach((t, i, all) => { if (t === GLUE_WORDS.wa.text && all[i + 1]) corpus.push(t + stripPunctuation(all[i + 1])); });
corpus.push(...Object.values(PATTERNS), ...DOT_FAMILIES.flatMap((f) => [f.base, ...f.members.map((m) => m.letter)]), ...Object.keys(LETTER_NOTES), ...Object.values(LETTER_NOTES).flatMap((n) => (n.tts ? [n.tts] : [])), [...NON_CONNECTORS].join(" "));
const corpusStripped = corpus.map(stripHarakat);
const ARABIC = /[؀-ۿ]/;

function assertVetted(text: string, where: string) {
  if (!ARABIC.test(text)) return;
  const ok = corpus.some((c) => c.includes(text)) || corpusStripped.some((c) => c.includes(stripHarakat(text)) && stripHarakat(text) === text);
  assert.ok(ok, `${where}: "${text}" is not a vetted string or substring`);
}

function arabicOf(step: LessonStep): string[] {
  switch (step.kind) {
    case "teach":
      return [
        ...("letters" in step.card ? step.card.letters : []),
        ...(step.card.topic === "connect_rule" ? [step.card.letter, step.card.joined ?? "", step.card.gapped ?? ""].filter(Boolean) : []),
      ];
    case "dot_placer":
      return [step.letter];
    case "word_build":
      return [...step.tiles];
    case "morph_craft":
      return [...step.tray];
    case "join_or_break":
      return [...step.letters];
    case "phrase_fill":
      return [...step.tokens, ...step.options];
    case "acoustic_duel":
      return [...step.options];
    case "passage":
      return [step.text];
    case "letter_spot":
      return step.spotlight ? [step.spotlight] : [];
    case "analogy":
      return [step.insert, ...step.base];
    case "read_check":
      return step.show.type === "sentence" ? [step.show.text] : step.show.wordIds.map((id) => WORDS[id].voweled);
    case "listen_pick":
      return step.options.map(lexText);
    default:
      return [];
  }
}

function assertChoice(step: LessonStep) {
  if (!("correctIndex" in step)) return;
  const options = (step.kind === "guess" || step.kind === "decode" || step.kind === "read_check") && step.choices ? step.choices : (step as { options: readonly unknown[] }).options;
  assert.ok(step.correctIndex >= 0 && step.correctIndex < options.length, `${step.id}: correctIndex out of range`);
  assert.equal(new Set(options.map((o) => JSON.stringify(o))).size, options.length, `${step.id}: duplicate options`);
}

/* ---------- Audio manifest ---------- */

test("audio manifest: unique, file-safe keys", () => {
  const keys = AUDIO_CLIPS.map((c) => c.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of keys) assert.match(k, AUDIO_KEY_PATTERN);
});

test("audio manifest: words send ttsOverride verbatim; phrases send phraseVoweled", () => {
  for (const id of WORD_IDS) {
    assert.equal(AUDIO_CLIPS.find((c) => c.key === id)?.text, WORDS[id].ttsOverride);
    assert.equal(AUDIO_CLIPS.find((c) => c.key === `${id}_phrase`)?.text, WORDS[id].phraseVoweled);
  }
});

test("audio manifest: glue words, 8 duel syllables, 2 passages", () => {
  // One clip per glue word, plus a variant's own clip (مِنَ before الـ, `glue_mina`).
  assert.equal(AUDIO_CLIPS.filter((c) => c.kind === "glue").length, Object.values(GLUE_WORDS).reduce((n, g) => n + 1 + (g.variantClips?.length ?? 0), 0));
  assert.equal(AUDIO_CLIPS.filter((c) => c.kind === "duel").length, 8);
  assert.equal(AUDIO_CLIPS.filter((c) => c.kind === "passage").length, 2);
  for (const c of AUDIO_CLIPS) assertVetted(c.text, `clip ${c.key}`);
});

test("ttsOverride is the clean voweled word: no trailing period, no added final sukun", () => {
  for (const id of WORD_IDS) {
    const tts = WORDS[id].ttsOverride;
    assert.equal(tts, WORDS[id].voweled, id);
    assert.ok(!tts.endsWith(".") && !tts.endsWith("ْ"), id);
  }
});

test("ElevenLabs request: eleven_v4, Arabic, 0.70 / 0.75 / 0.0; context only for isolated words and syllables", () => {
  assert.equal(ELEVENLABS_MODEL_ID, "eleven_v4");
  assert.equal(ELEVENLABS_LANGUAGE_CODE, "ar");
  assert.deepEqual(ELEVENLABS_VOICE_SETTINGS, { stability: 0.7, similarity_boost: 0.75, style: 0 });
  for (const kind of ["word", "letter", "duel", "glue", "token"] as const) assert.deepEqual(contextFor(kind), { previous: TTS_CONTEXT.previous, next: TTS_CONTEXT.next }, kind);
  for (const kind of ["phrase", "sentence", "passage"] as const) assert.equal(contextFor(kind), undefined, kind);
});

test("Slice mode: the word's span is found in a carrier sentence's character alignment", () => {
  const word = WORDS.bab.voweled;
  const text = carrierText(word);
  assert.equal(text, `${TTS_CONTEXT.carrierBefore}${word}${TTS_CONTEXT.carrierAfter}`);
  const characters = [...text];
  const starts = characters.map((_, i) => i * 0.1);
  const ends = characters.map((_, i) => i * 0.1 + 0.08);
  const span = wordSpan({ characters, character_start_times_seconds: starts, character_end_times_seconds: ends }, word);
  const first = TTS_CONTEXT.carrierBefore.length;
  const last = first + word.length - 1;
  assert.ok(span, "span found");
  assert.ok(Math.abs(span!.start - starts[first]) < 1e-9 && Math.abs(span!.end - ends[last]) < 1e-9, JSON.stringify(span));
  assert.equal(wordSpan({ characters, character_start_times_seconds: starts, character_end_times_seconds: ends }, WORDS.miftah.voweled), null);
});

/* ---------- Lesson plans ---------- */

for (const lessonId of LESSON_IDS) {
  test(`${lessonId}: plan is deterministic, valid and 100% vetted Arabic`, () => {
    const a = buildLessonPlan(lessonId);
    const b = buildLessonPlan(lessonId);
    assert.deepEqual(a, b, "plan must be deterministic");
    assert.ok(a.steps.length > 0);
    assert.equal(new Set(a.steps.map((s) => s.id)).size, a.steps.length, "step ids must be unique");
    for (const step of a.steps) {
      assertChoice(step);
      for (const text of arabicOf(step)) assertVetted(text, step.id);
    }
  });
}

test("phrase_fill: blank = vetted phraseTargetIndex token, in every star form", () => {
  for (const lessonId of LESSON_IDS) {
    for (const step of buildLessonPlan(lessonId).steps) {
      if (step.kind !== "phrase_fill") continue;
      const word = WORDS[step.wordId];
      assert.deepEqual(step.tokens, splitArabicTokens(phraseForStar(word, step.star)));
      assert.equal(step.targetIndex, word.phraseTargetIndex);
      assert.equal(step.options[step.correctIndex], step.tokens[step.targetIndex]);
      const wrong = step.options.filter((_, i) => i !== step.correctIndex);
      for (const w of wrong) assert.ok(!matchesUnvoweled(w, step.tokens[step.targetIndex]), `${step.id}: ambiguous foil ${w}`);
    }
  }
  for (const star of [2, 3] as const) {
    for (const step of buildReviewSteps(WORD_IDS, () => star, "t")) {
      assert.equal(step.kind, "phrase_fill");
      if (step.kind !== "phrase_fill") continue;
      const word = WORDS[step.wordId];
      const phrase = star === 2 ? word.phrasePartial : stripHarakat(word.phraseVoweled);
      assert.equal(step.tokens.join(" "), splitArabicTokens(phrase).join(" "));
      assert.equal(step.options[step.correctIndex], splitArabicTokens(phrase)[word.phraseTargetIndex]);
    }
  }
});

test("3★ phrase strips dagger alif: هٰذَا → هذا inside the phrase", () => {
  const step = buildReviewSteps(["bab"], () => 3, "t")[0];
  assert.equal(step.kind, "phrase_fill");
  if (step.kind === "phrase_fill") {
    assert.ok(!step.tokens.join(" ").includes("ٰ"));
    assert.equal(step.tokens[0], stripHarakat("هٰذَا"));
  }
});

test("Chapter 1 is four nodes: L1-1, L1-2, L1-3 (3+ words each) and L1-P", () => {
  assert.deepEqual(LESSONS.filter((l) => l.chapter === 1).map((l) => [l.id, l.kind]), [
    ["L1-1", "guided"],
    ["L1-2", "guided"],
    ["L1-3", "guided"],
    ["L1-P", "passage"],
  ]);
  for (const id of ["L1-1", "L1-2", "L1-3"] as const) assert.ok(LESSONS.find((l) => l.id === id)!.wordIds.length >= 3, id);
});

test("Every lesson is a manifest; the runner compiles it with zero auto-inserted teach cards", () => {
  for (const id of LESSON_IDS) {
    assert.equal(LESSON_MANIFESTS[id].id, id);
    const compiled = compileLesson(id);
    assert.deepEqual(compiled.autoTaught, [], `${id} needed: ${compiled.autoTaught.join(", ")}`);
    assert.deepEqual(compiled.steps, buildLessonPlan(id).steps);
  }
});

test("L1-1: the 12-beat blueprint, in order (preview → ب/ت → dots ×2 → ا gap rule + check → a-pair → build بَاب → ك spotlight → contrast + kasra callout → build كَتَبَ → payoff → gold k-t-b reveal → maktub teaser)", () => {
  const compiled = compileLesson("L1-1");
  assert.deepEqual(compiled.autoTaught, [], "the manifest teaches everything itself");
  const steps = compiled.steps;
  assert.deepEqual(
    steps.map((s) => (s.kind === "teach" ? `teach:${s.card.topic}` : s.kind)),
    ["story", "teach:letters", "dot_placer", "dot_placer", "teach:connect_rule", "join_or_break", "teach:vowel_pair", "word_build", "letter_spot", "listen_contrast", "word_build", "payoff_run", "root_reveal", "guess"],
  );
  const [preview, letters, dotB, dotT, connect, check, pair, buildBab, spot, contrast, buildKataba, payoff, reveal, guess] = steps;
  assert.ok(preview.kind === "story" && preview.display.type === "words" && preview.display.wordIds.join() === "bab,kataba,kitab", "tap-to-hear word tiles");
  assert.ok(letters.kind === "teach" && letters.card.topic === "letters" && letters.card.letters.join("") === "بت" && letters.card.dots === "beh" && !letters.card.wordId, "ب ت on one base shape, no example word");
  assert.ok(dotB.kind === "dot_placer" && dotB.letter === "ب" && dotT.kind === "dot_placer" && dotT.letter === "ت");
  if (dotT.kind === "dot_placer") assert.deepEqual(dotT.options[dotT.correctIndex], { zone: "above", count: 2 });
  assert.ok(connect.kind === "teach" && connect.card.topic === "connect_rule" && connect.card.joined === "بَا" && connect.card.gapped === "اب");
  assert.ok(check.kind === "join_or_break" && check.letters.join("") === "اب" && !check.joins, "ا + ب: breaks");
  assert.ok(pair.kind === "teach" && pair.card.topic === "vowel_pair" && pair.card.pairId === "a");
  assert.ok(buildBab.kind === "word_build" && buildBab.wordId === "bab" && buildKataba.kind === "word_build" && buildKataba.wordId === "kataba");
  assert.ok(spot.kind === "letter_spot" && spot.spotlight === "ك" && spot.wordId === "kataba" && spot.targets.join() === "0");
  assert.ok(contrast.kind === "listen_contrast" && contrast.wordId === "kitab");
  if (contrast.kind === "listen_contrast") {
    assert.deepEqual(contrast.options, ["kataba", "kitab"], "options as listed");
    assert.deepEqual(contrast.callout && { vowel: contrast.callout.vowel, cluster: contrast.callout.cluster, mark: contrast.callout.mark }, { vowel: "kasra", cluster: "كِ", mark: "ـِ" });
    assert.ok(stepConcepts(contrast).teaches.includes("vowel:kasra"), "the callout teaches kasra on the same screen");
  }
  assert.ok(payoff.kind === "payoff_run");
  if (payoff.kind === "payoff_run") {
    assert.deepEqual(payoff.rounds.map((r) => r.wordId), ["bab", "kitab", "kataba"]);
    for (const r of payoff.rounds) assert.ok(r.options.length === 3 && r.options[r.correctIndex] === r.wordId);
  }
  assert.ok(reveal.kind === "root_reveal" && reveal.rootId === "ktb" && reveal.tone === "gold" && reveal.wordIds.join() === "kataba,kitab");
  assert.ok(guess.kind === "guess" && !isGradedStep(guess), "the teaser is ungraded and never scheduled");
  if (guess.kind === "guess") assert.deepEqual(guess.options.map((id) => WORDS[id].english.split(" / ")[0]), ["Written", "Door", "Key"]);
  // FSRS: only the payoff checks feed scheduling (no other blind-audio step in the lesson).
  assert.equal(steps.filter((s) => s.kind === "blind_audio").length, 0);
  // Tap-to-play: every beat has something to tap; the vowel card's three parts each play.
  assert.deepEqual(vowelPairExamples(VOWEL_PAIRS.a).map(exampleText), ["تَ", "آ", "تَا", "بَاب"]);
});

test("L1-1: every line of copy is the human brief, verbatim", () => {
  const steps = buildLessonPlan("L1-1").steps;
  // The brief writes the joined ك as كـ (tatweel); the app joins with the invisible ZWJ only.
  const text = (line: string | undefined) => copyText(line ?? "").replaceAll("\u200D", "ـ");
  const [preview, letters, dotB, dotT, connect, , pair, buildBab, spot, contrast, buildKataba, payoff, reveal, guess] = steps;
  const lines: Array<[string, string]> = [
    [preview.kind === "story" ? text(preview.copy) : "", "Welcome to Badra. In the next few minutes, you'll learn four letters and read your first three Arabic words. Tap any word to hear it, then let's jump in."],
    [letters.kind === "teach" ? text(letters.text.body) : "", "These two letters have the exact same shape. Bāʼ (ب) has one dot underneath and makes a 'b' sound. Tāʼ (ت) has two dots on top and makes a 't' sound. Tap each letter to hear it."],
    [dotB.kind === "dot_placer" ? text(dotB.copy?.prompt) : "", "Put the dot in the right spot to make bāʼ (ب)."],
    [dotT.kind === "dot_placer" ? text(dotT.copy?.prompt) : "", "Now place the dots to make tāʼ (ت)."],
    [connect.kind === "teach" ? text(connect.text.body) : "", "Arabic reads from right to left. This straight line is alif (ا)—it connects to the letter before it, but never to the letter after it, which is why you'll see a small gap."],
    [pair.kind === "teach" ? text(pair.text.body) : "", "A fatha (ـَ) is a short 'a'. Put an alif (ا) right after it, and they team up to stretch it into a long 'ā'. Tap each card to hear the difference."],
    [buildBab.kind === "word_build" ? text(buildBab.copy?.prompt) : "", "You already know every letter in your first word. Tap them from right to left to spell بَاب."],
    [spot.kind === "letter_spot" ? text(spot.copy?.prompt) : "", "This letter is kāf (ك), and it makes a 'k' sound. When it connects to the next letter, it flattens out into كـ. Tap the kāf (كـ) at the start of كَتَبَ."],
    [spot.kind === "letter_spot" ? String(spot.copy?.intro ?? "") : "x", ""],
    [contrast.kind === "listen_contrast" ? text(contrast.copy?.prompt) : "", "Listen closely—one of these starts with a kasra (ـِ) and has an alif (ا) in the middle. Which word did you hear?"],
    [contrast.kind === "listen_contrast" ? text(contrast.callout?.text) : "", "A kasra (ـِ) underneath makes a short 'i'."],
    [buildKataba.kind === "word_build" ? text(buildKataba.copy?.prompt) : "", "Now spell كَتَبَ from right to left."],
    [payoff.kind === "payoff_run" ? text(payoff.copy?.prompt) : "", "No hints this time. Tap play and pick the word you hear."],
    [
      reveal.kind === "root_reveal" ? text(reveal.text.body) : "",
      "Look closely at كَتَبَ and كِتَاب. They share the exact same three letters: ك, ت, and ب. Arabic builds whole word families from three-letter roots like this—while short everyday words like بَاب you just learn on sight.",
    ],
    [guess.kind === "guess" ? text(guess.copy?.prompt) : "", "Quick guess before Lesson 2: listen to مَكْتُوب. Since it uses those same three letters (ك - ت - ب), what do you think it means?"],
    [guess.kind === "guess" ? text(guess.copy?.onCorrect) : "", "Right—مَكْتُوب means written. In Lesson 2, you'll unlock the rest of this word family."],
  ];
  for (const [actual, brief] of lines) assert.equal(actual, brief);
  // The vowel and root words are glossary terms (dotted underline + definition).
  const terms = (line: string | undefined) => glossaryTerms(line ?? "").map((t) => `${t.termId}:${t.label}`);
  assert.deepEqual(pair.kind === "teach" ? terms(pair.text.body) : [], ["fatha:fatha", "alif:alif"]);
  // Letters by their real names.
  assert.deepEqual(letters.kind === "teach" ? terms(letters.text.body) : [], ["ba:Bāʼ", "ta:Tāʼ"]);
  assert.deepEqual(dotB.kind === "dot_placer" ? terms(dotB.copy?.prompt) : [], ["ba:bāʼ"]);
  assert.deepEqual(dotT.kind === "dot_placer" ? terms(dotT.copy?.prompt) : [], ["ta:tāʼ"]);
  assert.deepEqual(connect.kind === "teach" ? terms(connect.text.body) : [], ["alif:alif"]);
  assert.deepEqual(spot.kind === "letter_spot" ? terms(spot.copy?.prompt) : [], ["kaf:kāf", "kaf:kāf"]);
  assert.deepEqual(contrast.kind === "listen_contrast" ? terms(contrast.copy?.prompt) : [], ["kasra:kasra", "alif:alif"]);
  assert.deepEqual(contrast.kind === "listen_contrast" ? terms(contrast.callout?.text) : [], ["kasra:kasra"]);
  assert.deepEqual(reveal.kind === "root_reveal" ? terms(reveal.text.body) : [], ["root:roots"]);
  // Meanings live in word popovers, not in brackets: every non-spoiler word is one (the ك spotlight's word,
  // the feedback after Check), while spelling targets, blind listening targets and the teaser word stay plain.
  const refs = steps.map((s) => ("copy" in s && typeof s.copy === "object" ? Object.values(s.copy ?? {}).flatMap((l) => (typeof l === "string" ? wordRefIds(l) : [])) : []));
  assert.deepEqual(refs, [[], [], [], [], [], [], [], [], ["kataba"], ["kitab", "kataba"], [], [], [], ["maktub", "kataba", "maktub"]]);
  assert.deepEqual(reveal.kind === "root_reveal" ? wordRefIds(reveal.text.body ?? "") : [], ["kataba", "kitab", "bab"]);
  assert.deepEqual(wordRefIds(LESSON_MANIFESTS["L1-1"].wrapUp ?? ""), ["bab", "kataba", "kitab"], "the wrap-up's words are popovers");
  for (const step of steps) assert.deepEqual(wordRefSpoilers(step), [], step.id);
});

test("L1-2: the blueprint, in order (preview → كَاتِب analogy → كَاتِب/كِتَاب contrast → م spotlight → spell مَكْتَب → u-pair → root spotter مَكْتُوب → meaning match → spell كَاتِب → payoff → phrase → gold word family → مَفْتُوح deduction)", () => {
  const compiled = compileLesson("L1-2");
  assert.deepEqual(compiled.autoTaught, [], "the manifest teaches everything itself");
  const steps = compiled.steps;
  assert.deepEqual(
    steps.map((s) => (s.kind === "teach" ? `teach:${s.card.topic}` : s.kind)),
    ["story", "analogy", "listen_contrast", "letter_spot", "word_build", "teach:vowel_pair", "root_spotter", "meaning_pick", "word_build", "payoff_run", "story", "root_reveal", "guess"],
  );
  const [preview, analogy, contrast, spot, buildMaktab, pair, rootSpot, meaning, buildKatib, payoff, phrase, family, deduce] = steps;
  assert.ok(preview.kind === "story" && preview.display.type === "words" && preview.display.wordIds.join() === "katib,maktab,maktub", "tap-to-hear word tiles");
  // The unseen-word deduction: مَفْتُوح next to مَكْتُوب, English choices, ungraded and never scheduled.
  assert.ok(deduce.kind === "guess" && !isGradedStep(deduce), "the deduction is ungraded");
  if (deduce.kind === "guess") {
    assert.equal(deduce.wordId, "maftuh");
    assert.deepEqual(deduce.compareWith, ["maktub"]);
    assert.equal(deduce.newRoot, true);
    assert.deepEqual(deduce.options, []);
    assert.deepEqual(deduce.choices, ["Opened", "Opener", "A place for opening"]);
    assert.equal(deduce.correctIndex, 0, "Opened");
    assert.deepEqual(stepConcepts(deduce), { teaches: [], requires: ["word:maktub"] }, "the copy introduces ف-ت-ح; nothing is taught or scheduled");
    assert.equal(WORDS.maftuh.pattern, WORDS.maktub.pattern, "same pattern");
    assert.ok(AUDIO_CLIPS.some((c) => c.key === "maftuh"), "the existing maftuh clip");
  }
  for (const c of ["root:fth", "word:maftuh"]) assert.ok(!conceptsAfter("L1-2").has(c), `${c} stays untaught until L1-3`);
  assert.ok(!steps.some((s) => s.kind === "payoff_run" && s.rounds.some((r) => r.wordId === "maftuh")), "maftuh is never in a graded payoff");
  assert.ok(analogy.kind === "analogy" && analogy.fromId === "kataba" && analogy.wordId === "katib" && analogy.insert === "ا" && analogy.teachesPattern === "faail");
  assert.ok(contrast.kind === "listen_contrast" && contrast.wordId === "katib" && contrast.options.join() === "katib,kitab", "options as listed");
  assert.ok(spot.kind === "letter_spot" && spot.spotlight === "م" && spot.wordId === "maktab" && spot.targets.join() === "0" && !spot.copy?.intro, "one line: no separate intro");
  for (const [build, word, letters] of [[buildMaktab, "maktab", "مكتب"], [buildKatib, "katib", "كاتب"]] as const) {
    assert.ok(build.kind === "word_build" && build.wordId === word && build.bare === true, `${word}: spelled from bare letters`);
    if (build.kind === "word_build") assert.deepEqual([...build.tiles].sort(), [...letters].sort(), `${word}: tiles are its bare letters`);
    assert.deepEqual(baseLetters(word).join(""), letters);
  }
  assert.ok(buildMaktab.kind === "word_build" && buildMaktab.teachesPattern === "mafal");
  assert.ok(pair.kind === "teach" && pair.card.topic === "vowel_pair" && pair.card.pairId === "u");
  assert.ok(rootSpot.kind === "root_spotter" && rootSpot.wordId === "maktub" && rootSpot.teachesPattern === "mafool");
  assert.ok(meaning.kind === "meaning_pick" && meaning.wordId === "maktab" && meaning.options.join() === "katib,maktab,maktub");
  assert.ok(payoff.kind === "payoff_run");
  if (payoff.kind === "payoff_run") {
    assert.deepEqual(payoff.rounds.map((r) => r.wordId), ["maktab", "katib", "maktub"], "rounds in the listed order");
    for (const r of payoff.rounds) assert.ok(r.options.length === 3 && r.options[r.correctIndex] === r.wordId);
  }
  assert.ok(phrase.kind === "story" && phrase.display.type === "phrase" && phrase.display.wordId === "katib" && phrase.teaches.includes("glue:fi") && phrase.teaches.includes("article"));
  if (phrase.kind === "story" && phrase.display.type === "phrase") {
    const phraseText = WORDS.katib.phraseVoweled;
    for (const part of [WORDS.katib.voweled, WORDS.maktab.voweled, GLUE_WORDS.fi.text]) assert.ok(phraseText.includes(part), `the phrase uses ${part}`);
  }
  assert.ok(family.kind === "root_reveal" && family.rootId === "ktb" && family.tone === "gold" && family.wordIds.join() === "kataba,kitab,katib,maktab,maktub", "all five k-t-b words, in gold");
  // The i-pair card moved out of L1-2 (it goes to L1-P later).
  assert.ok(!steps.some((s) => s.kind === "teach" && s.card.topic === "vowel_pair" && s.card.pairId === "i"));
  // FSRS: only the payoff checks feed scheduling (no blind-audio step in the lesson).
  assert.equal(steps.filter((s) => s.kind === "blind_audio").length, 0);
  // Each new word's pattern is taught by the step whose copy explains it, so later lessons still know it.
  for (const p of ["faail", "mafal", "mafool"]) assert.ok(conceptsAfter("L1-2").has(`pattern:${p}`), p);
  // The u card: three labeled, tap-to-hear parts, side by side.
  const u = VOWEL_PAIRS.u;
  assert.deepEqual([u.shortMark.label, u.letterAlone.label, u.combinedLong.label], ["Short 'u'", "On its own, makes a 'w' sound", "Combined"]);
  assert.equal(u.combinedLong.explanation, "Stretches 'u' into a long 'ū'.");
  assert.deepEqual(vowelPairExamples(u).map(exampleText), ["تُ", LETTERS.waw.tts ?? LETTERS.waw.glyph, "تُو", "مَكْتُوب"]);
  assert.equal(VOWEL_PAIRS.a.letterAlone.explanation, "No consonant sound of its own—it's a vowel helper that stretches 'a'");
});

test("L1-2: every line of copy is the human brief, verbatim", () => {
  const steps = buildLessonPlan("L1-2").steps;
  // The brief writes a joined shape with a tatweel (كـ, مـ, مَـ, تِـ); the app draws it from vetted text + the
  // invisible ZWJ only, so the compiled line matches the brief once each ZWJ reads as the tatweel.
  const text = (line: string | undefined) => copyText(line ?? "").replaceAll("\u200D", "ـ");
  const [preview, analogy, contrast, spot, buildMaktab, pair, rootSpot, meaning, buildKatib, payoff, phrase, family, deduce] = steps;
  const lines: Array<[string, string]> = [
    [preview.kind === "story" ? text(preview.copy) : "", "In this lesson, you'll add one new letter—mīm (م)—and use the ك-ت-ب root you already know to read three new words. Tap each word to hear it."],
    [
      analogy.kind === "analogy" ? text(analogy.copy?.intro) : "",
      "Notice the alif added right after the first letter? That turns كَتَبَ into كَاتِب—just like adding '-er' turns 'write' into 'writer'.",
    ],
    [analogy.kind === "analogy" ? text(analogy.copy?.prompt) : "", "Place the alif (ا) in كَتَبَ to turn 'wrote' into 'writer'."],
    [contrast.kind === "listen_contrast" ? text(contrast.copy?.prompt) : "", "These two look very close. Tap play and pick the one that means writer."],
    [contrast.kind === "listen_contrast" ? text(contrast.copy?.wrongHint) : "", "In كَاتِب, the alif comes right after the first letter, not in the middle."],
    [spot.kind === "letter_spot" ? text(spot.copy?.prompt) : "", "This letter is mīm (م), and it makes an 'm' sound. By itself it hangs down with a tail, but at the start or middle of a word it tucks into a small circle (مـ). Tap the mīm (مـ) at the start of مَكْتَب."],
    [
      buildMaktab.kind === "word_build" ? text(buildMaktab.copy?.intro) : "",
      "Adding مَـ ('ma-') to the front of a root often names a place. With ك-ت-ب, that gives you مَكْتَب—a desk or office.",
    ],
    [buildMaktab.kind === "word_build" ? text(buildMaktab.copy?.prompt) : "", "Tap the letters from right to left to spell مَكْتَب."],
    [pair.kind === "teach" ? text(pair.text.body) : "", "A damma (ـُ) is a short 'u'. Put a wāw (و) right after it, and they team up to stretch it into a long 'ū'. Tap each card to hear the difference."],
    [
      rootSpot.kind === "root_spotter" ? text(rootSpot.copy?.intro) : "",
      "Adding مَـ ('ma-') at the front and wāw near the end describes something that has already been done—like a written book (مَكْتُوب).",
    ],
    [rootSpot.kind === "root_spotter" ? text(rootSpot.copy?.prompt) : "", "Tap the three root letters (kāf, tāʼ, bāʼ) inside مَكْتُوب."],
    [rootSpot.kind === "root_spotter" ? text(rootSpot.copy?.reveal) : "", "The mīm at the front and wāw near the end are the pattern. The kāf, tāʼ, and bāʼ carry the meaning."],
    [meaning.kind === "meaning_pick" ? text(meaning.copy?.prompt) : "", "Which of these words means desk or office?"],
    [buildKatib.kind === "word_build" ? text(buildKatib.copy?.prompt) : "", "Spell كَاتِب from right to left."],
    [payoff.kind === "payoff_run" ? text(payoff.copy?.prompt) : "", "No hints this time. Tap play and pick the word you hear."],
    [phrase.kind === "story" ? text(phrase.copy) : "", "New words: الـ at the front means the, and فِي means in."],
    [family.kind === "root_reveal" ? text(family.text.body) : "", "You can now read five different words from a single three-letter root. In Lesson 3, you'll use these exact same patterns to figure out a brand-new word family on your own."],
    [
      deduce.kind === "guess" ? text(deduce.copy?.prompt) : "",
      "Here's a brand-new root you haven't learned yet: ف - ت - ح means opening. Looking at the pattern you just learned from مَكْتُوب, what does مَفْتُوح mean?",
    ],
    [
      deduce.kind === "guess" ? text(deduce.copy?.onCorrect) : "",
      "Exactly—you just decoded a brand-new Arabic word using its root and pattern. In Lesson 3, you'll unlock the rest of the ف - ت - ح family.",
    ],
    [deduce.kind === "guess" ? (deduce.choices ?? []).map(text).join(" | ") : "", "Opened | Opener | A place for opening"],
  ];
  for (const [actual, brief] of lines) assert.equal(actual, brief);
  // No inline (… + …) Arabic formulas anywhere in L1-2: the colored pattern word shows the letters instead.
  for (const step of steps) for (const line of Object.values(("copy" in step && typeof step.copy === "object" ? step.copy : {}) ?? {})) if (typeof line === "string") assert.ok(!/ \+ /.test(text(line)), `${step.id}: inline formula in "${text(line)}"`);
  assert.equal(formBaseLetters(joinedCluster(WORDS.maktab.voweled, 0)!), "مَ", "مَـ is cluster 0 of مَكْتَب plus the invisible joiner only");
  assert.equal(joinedCluster(WORDS.katib.voweled, 2), `تِ\u200D`, "تِـ is cluster 2 of كَاتِب, joined");
  // Its vowel, root and pattern words are glossary terms.
  const terms = (line: string | undefined) => glossaryTerms(line ?? "").map((t) => `${t.termId}:${t.label}`);
  assert.deepEqual(preview.kind === "story" ? terms(preview.copy) : [], ["mim:mīm", "root:root"]);
  assert.deepEqual(analogy.kind === "analogy" ? terms(analogy.copy?.intro) : [], ["alif:alif"]);
  assert.deepEqual(analogy.kind === "analogy" ? terms(analogy.copy?.prompt) : [], ["alif:alif"]);
  assert.deepEqual(spot.kind === "letter_spot" ? terms(spot.copy?.prompt) : [], ["mim:mīm", "mim:mīm"]);
  assert.deepEqual(rootSpot.kind === "root_spotter" ? terms(rootSpot.copy?.prompt) : [], ["root:root", "kaf:kāf", "ta:tāʼ", "ba:bāʼ"]);
  assert.deepEqual(rootSpot.kind === "root_spotter" ? terms(rootSpot.copy?.reveal) : [], ["mim:mīm", "waw:wāw", "pattern:pattern", "kaf:kāf", "ta:tāʼ", "ba:bāʼ"]);
  assert.deepEqual(deduce.kind === "guess" ? [...terms(deduce.copy?.prompt), ...terms(deduce.copy?.onCorrect)] : [], ["root:root", "pattern:pattern", "root:root", "pattern:pattern"]);
  assert.deepEqual(contrast.kind === "listen_contrast" ? terms(contrast.copy?.wrongHint) : [], ["alif:alif"]);
  assert.deepEqual(buildMaktab.kind === "word_build" ? terms(buildMaktab.copy?.intro) : [], ["root:root"]);
  assert.deepEqual(pair.kind === "teach" ? terms(pair.text.body) : [], ["damma:damma", "waw:wāw"]);
  assert.deepEqual(rootSpot.kind === "root_spotter" ? terms(rootSpot.copy?.intro) : [], ["waw:wāw"]);
  assert.deepEqual(family.kind === "root_reveal" ? terms(family.text.body) : [], ["root:root", "pattern:patterns"]);
  // Roots by their letters ({root:ktb} → a root popover), never by meaning (“the writing root”).
  assert.deepEqual(rootTokens(LESSON_MANIFESTS["L1-2"].steps[4].note ?? ""), ["ktb"]);
  const [rootPart] = resolveCopy("{root:ktb}");
  assert.equal(rootPart.lang === "ar" ? rootPart.rootRef : undefined, "ktb");
  // Word popovers on every non-spoiler word: كَتَبَ and كَاتِب in the analogy (its answer is a gap, not a word),
  // مَكْتَب in the م spotlight, words in the feedback after Check, مَكْتُوب in the deduction. Spelling targets,
  // the Root Spotter word and the unseen مَفْتُوح stay plain before the learner answers.
  const refs = steps.map((s) => ("copy" in s && typeof s.copy === "object" ? Object.values(s.copy ?? {}).flatMap((l) => (typeof l === "string" ? wordRefIds(l) : [])) : []));
  assert.deepEqual(refs, [[], ["kataba", "katib", "kataba"], ["katib", "katib", "kitab"], ["maktab"], [], [], [], ["maktab"], [], [], [], [], ["maktub", "maftuh", "maktub"]]);
  assert.deepEqual(analogy.kind === "analogy" ? wordRefIds(analogy.copy?.intro ?? "") : [], ["kataba", "katib"], "Beat 2: كَاتِب is a popover");
  // Beat 5: the sukun callout sits under the spelling prompt and teaches the sukun on the same screen.
  assert.ok(buildMaktab.kind === "word_build" && buildMaktab.callout, "Beat 5 has a sukun callout");
  if (buildMaktab.kind === "word_build" && buildMaktab.callout) {
    assert.deepEqual({ vowel: buildMaktab.callout.vowel, cluster: buildMaktab.callout.cluster, mark: buildMaktab.callout.mark }, { vowel: "sukun", cluster: "كْ", mark: "ـْ" });
    assert.equal(
      text(buildMaktab.callout.text),
      "See the small circle (ـْ) over كْـ? That's a sukun—it means no vowel follows that letter, so you stop right on the 'k' sound (mak-tab). Long-vowel letters (ا, و, ي) and the last letter of a word usually stay blank.",
    );
    assert.deepEqual(terms(buildMaktab.callout.text), ["sukun:sukun"]);
    assert.ok(stepConcepts(buildMaktab).teaches.includes("vowel:sukun"), "the callout teaches the sukun");
  }
  for (const step of steps) assert.deepEqual(wordRefSpoilers(step), [], step.id);
});

test("Glossary: 33 entries (marks, the shadda, long-vowel letters, the taught consonants incl. ʿayn, lam, ẓa, nun, ra and Chapter 3's dal, sin, tāʼ marbūṭa, jim, kha, root, pattern, الـ, فِي, هٰذَا, وَ, مَعَ, مِنْ and its variant مِنَ) with the brief's definitions, vetted Arabic and existing clips only", () => {
  assert.deepEqual([...GLOSSARY_IDS], ["fatha", "kasra", "damma", "sukun", "shadda", "alif", "waw", "ya", "ba", "ta", "kaf", "mim", "fa", "hha", "ayn", "lam", "dha", "nun", "ra", "dal", "sin", "tamarbuta", "jim", "kha", "root", "pattern", "al", "fi", "hatha", "wa", "maa", "min", "mina"]);
  const want: Record<string, [string, string, string]> = {
    fatha: ["ـَ", "A small dash above a letter that makes a short 'a' sound.", "تَ"],
    kasra: ["ـِ", "A small dash underneath a letter that makes a short 'i' sound.", "كِ"],
    damma: ["ـُ", "A small loop above a letter that makes a short 'u' sound.", "تُ"],
    sukun: ["ـْ", "A small circle above a letter meaning no vowel follows it—just stop on the consonant.", "كْ"],
    shadda: ["ـّ", "A small w-shaped mark above a letter: hold that letter's sound a beat longer.", "نَّ"],
    alif: ["ا", "A straight vertical letter with no consonant sound of its own; after a fatha, it stretches 'a' into a long 'ā'.", "بَاب"],
    waw: ["و", "Makes a 'w' sound on its own; after a damma, it stretches 'u' into a long 'ū'.", "مَكْتُوب"],
    ya: ["ي", "Makes a 'y' sound on its own; after a kasra, it stretches 'i' into a long 'ī'.", "فِي"],
    ba: ["ب", "Makes a 'b' sound. One dot underneath.", "بَاب"],
    ta: ["ت", "Makes a 't' sound. Two dots on top.", "كَتَبَ"],
    kaf: ["ك", "Makes a 'k' sound. Flattens into كـ when connecting to the next letter.", "كِتَاب"],
    mim: ["م", "Makes an 'm' sound. Tucks into a small circle (مـ) at the start or middle of a word.", "مَكْتَب"],
    fa: ["ف", "Makes an 'f' sound. A small loop with one dot on top.", "فَتَحَ"],
    ayn: ["ع", "Made in the same deep throat spot as ح—like saying 'aah' while gently squeezing the back of your throat.", "عَلَم"],
    lam: ["ل", "Makes a clear 'l' sound. Looks tall like ا, but connects forward into the next letter with no gap.", "عَلِمَ"],
    hha: ["ح", "Makes a crisp, breathy 'h' from deep in your throat. No dots.", "فَتَحَ"],
    dha: ["ظ", "Start with the th in this. Keep your tongue tip at your teeth and draw the back of your tongue slightly back. Written ẓ in guides.", "ظَلَّ"],
    nun: ["ن", "Sounds just like the n in noon. At the start or middle of a word, it shrinks to a small tooth with one dot above: نـ / ـنـ.", "نَظَرَ"],
    ra: ["ر", "A light, quick tap of the tip of your tongue, like the tt in butter. This letter never joins the letter after it.", "نَظَرَ"],
    dal: ["د", "Sounds like the d in desk. Like ا, it never joins the letter after it.", "دَرْس"],
    sin: ["س", "Sounds like the s in sun: three small teeth on a curved base. It joins the letter after it.", "دَرْس"],
    tamarbuta: ["ة", "A small loop with two dots on top that only ever ends a word. You say it as a soft a.", "عَالِمَة"],
    jim: ["ج", "Sounds like the j in jam. The same shape as ح, with one dot underneath.", "جَلَسَ"],
    kha: ["خ", "Start to say k, but leave a tiny gap at the back of your tongue. Breathe out through it. The same shape as ح, with one dot above.", "خَال"],
    root: ["ك - ت - ب", "The three core consonants that carry a word family's shared meaning.", "كَتَبَ"],
    pattern: ["فَاعِل", "The vowels and extra letters wrapped around a root to shape its meaning (like person, place, or result).", "كَاتِب"],
    al: ["الـ", "Attached to the front of a noun to mean 'the'.", "البَاب"],
    fi: ["فِي", "A common glue word meaning 'in' or 'at'.", "فِي المَكْتَب"],
    hatha: ["هٰذَا", "A common sight word meaning 'this'.", "هٰذَا البَاب"],
    wa: ["وَ", "A common glue word meaning 'and'.", "وَالكَاتِب"], // written joined, as the lessons teach (QA-73)
    maa: ["مَعَ", "A common glue word meaning 'with'.", "مَعَ الكَاتِب"],
    // L3-5 audit (2026-12-16): one plain line for مِنْ and its variant مِنَ, which has its own card, name and clip.
    min: ["مِنْ", "مِنْ means from. مِنْ becomes مِنَ when the next word starts with الـ.", "مِنْ مَخْرَج"],
    mina: ["مِنَ", "مِنْ means from. مِنْ becomes مِنَ when the next word starts with الـ.", "مِنَ المَكْتَبَة"],
  };
  // Arabic-named terms: the name is the vetted text itself (= the symbol), with an English name for screen readers.
  // Letters show their full names (jīm, sīn, lām: the owner's 2026-12-15 call, so "jim" is never read as the English name).
  const LETTER_NAMES: Record<string, string> = { alif: "alif", waw: "wāw", ya: "yāʼ", ba: "bāʼ", ta: "tāʼ", kaf: "kāf", mim: "mīm", fa: "fāʼ", hha: "ḥāʼ", ayn: "ʿayn", lam: "lām", dha: "ẓāʼ", nun: "nūn", ra: "rāʼ", dal: "dāl", sin: "sīn", tamarbuta: "tāʼ marbūṭa", jim: "jīm", kha: "khāʼ" };
  const displayName = (id: string) =>
    LETTER_NAMES[id] ?? (id === "al" ? DEFINITE_PREFIX.text : id === "fi" || id === "hatha" || id === "wa" || id === "maa" || id === "min" ? GLUE_WORDS[id].text : id === "mina" ? GLUE_WORDS.min.variants?.[0] : id);
  for (const id of GLOSSARY_IDS) {
    const e = GLOSSARY[id];
    assert.equal(e.id, id);
    assert.equal(e.displayName, displayName(id), `${id} display name`);
    // A definition is a copy line: its joined shapes are tokens (ZWJ), read here as the brief's tatweel.
    assert.deepEqual([e.arabicSymbol, copyText(e.shortDef).replaceAll("\u200D", "ـ"), e.example.arabic[0]], want[id], id);
    assert.deepEqual(glossaryTerms(e.shortDef), [], `${id}: a definition names no other term`);
    for (const text of e.example.arabic) assertVetted(text, `glossary ${id} example`);
    if (e.example.inWord) assertVetted(e.example.inWord, `glossary ${id} word`);
    if (e.audioKey) assert.ok(AUDIO_CLIPS.some((c) => c.key === e.audioKey), `${id}: clip ${e.audioKey} exists`);
    assert.deepEqual(glossaryEntryErrors(e, (key) => AUDIO_CLIPS.some((c) => c.key === key)), [], id);
  }
  assert.deepEqual(GLOSSARY.root.example.arabic, [WORDS.kataba.voweled, WORDS.kitab.voweled, WORDS.katib.voweled]);
  assert.equal(GLOSSARY.sukun.example.inWord, WORDS.maktab.voweled, "كْ in مَكْتَب");
  assert.deepEqual(GLOSSARY_IDS.map((id) => GLOSSARY[id].example.caption ?? ""), ["ta", "ki", "tu", "mak-tab", "an-nā-ẓir", "bāb", "maktūb", "fī", "bāb", "kataba", "kitāb", "maktab", "fataḥa", "fataḥa", "ʿalam (flag)", "ʿalima (he knew)", "ẓalla (stayed)", "naẓara (he looked)", "naẓara (he looked)", "dars (a lesson)", "dars (a lesson)", "ʿālima (a female scholar)", "jalasa (he sat)", "khāl (uncle)", "", "writer", "the door", "in the office", "this door", "and the writer", "with the writer", "from an exit", "from the library"]);
  assert.deepEqual([GLOSSARY.mina.englishName, GLOSSARY.mina.audioKey, GLOSSARY.min.audioKey], ["mina", "glue_mina", "glue_min"], "مِنَ reads mina and plays its own clip");
  assert.deepEqual([GLOSSARY.al.englishName, GLOSSARY.fi.englishName, GLOSSARY.hatha.englishName, GLOSSARY.wa.englishName, GLOSSARY.maa.englishName, GLOSSARY.min.englishName], ["al-", "fī", "hatha", "wa", "maʿa", "min"]);
  assert.deepEqual([GLOSSARY.maa.audioKey, GLOSSARY.min.audioKey], ["glue_maa", "glue_min"], "مَعَ and مِنْ play their own glue-word clips");
  assert.deepEqual([GLOSSARY.wa.audioKey, GLOSSARY.wa.audioOf], ["glue_wa", "letter"], "وَ uses its existing glue-word clip");
  assert.equal(GLOSSARY.wa.example.arabic[0], splitArabicTokens(WORDS.alima.phraseVoweled).slice(2, 4).join(""), "a pure split of عَلِمَ's phrase, وَ written joined");
  assert.deepEqual([GLOSSARY.hatha.audioKey, GLOSSARY.hatha.audioOf], ["glue_hatha", "letter"], "هٰذَا uses its existing glue-word clip");
  assert.equal(GLOSSARY.hatha.example.arabic[0], splitArabicTokens(STORIES["L1-P"]!.sentences[1].text).slice(0, 2).join(" "), "a pure split of the story's second sentence");
  assert.deepEqual([GLOSSARY.al.audioKey, GLOSSARY.al.audioOf], ["al", "letter"], "الـ plays its own clip (v7)");
  assert.equal(GLOSSARY.fi.audioKey, "glue_fi", "فِي uses its existing glue-word clip");
  assert.deepEqual(glossaryTerms("Remember {al} means 'the'."), [{ termId: "al", label: DEFINITE_PREFIX.text }]);
  assert.deepEqual((["ba", "ta", "kaf", "mim", "fa", "hha", "ayn", "lam", "dha", "nun", "ra", "dal", "sin", "tamarbuta", "jim", "kha"] as const).map((id) => [GLOSSARY[id].audioKey, GLOSSARY[id].audioOf]), [
    ["letter_ba", "letter"],
    ["letter_ta", "letter"],
    ["letter_kaf", "letter"],
    ["letter_mim", "letter"],
    ["letter_fa", "letter"],
    ["letter_hha", "letter"],
    ["letter_ayn", "letter"],
    ["letter_lam", "letter"],
    ["letter_dha", "letter"],
    ["letter_nun", "letter"],
    ["letter_ra", "letter"],
    ["letter_dal", "letter"],
    ["letter_sin", "letter"],
    ["letter_ta_marbuta", "letter"],
    ["letter_jim", "letter"],
    ["letter_kha", "letter"],
  ]);
});

test("Glossary tokens: {termId} shows the name, {termId|label} a custom label; Arabic tokens and {{param}} are untouched", () => {
  assert.equal(copyText("A {fatha} ({vowel:fatha}) and three-letter {root|roots}."), "A fatha (ـَ) and three-letter roots.");
  assert.equal(copyText("The {root:ktb} {root}, {pattern|Patterns} and {article}."), `The ${ROOTS.ktb.letters.join("-")} root, Patterns and ${resolveCopy("{article}")[0].text}.`);
  assert.deepEqual(glossaryTerms("A {kasra} and {pattern|patterns}"), [
    { termId: "kasra", label: "kasra" },
    { termId: "pattern", label: "patterns" },
  ]);
  const parts = resolveCopy("Put an {alif} ({letter:alif})");
  assert.deepEqual(parts.map((p) => p.lang), ["en", "term", "en", "ar", "en"]);
  assert.deepEqual(resolveCopy("Fill {{param}} later"), [{ text: "Fill {{param}} later", lang: "en" }], "template slots never parse as terms");
  for (const bad of ["{fathah}", "{root| roots}", "{word}"]) assert.throws(() => resolveCopy(bad), /glossary/, bad);
});

test("Validator: unknown glossary terms, bad labels and missing clips are reported", () => {
  assert.deepEqual(glossaryTokenErrors("A {fatha}, {root|roots} and {article} {word:bab} {{param}}"), []);
  assert.deepEqual(glossaryTokenErrors("A {fathah} and {damma|} and {sukun| x}"), ["unknown glossary term {fathah}", "bad glossary label in {damma|}", "bad glossary label in {sukun| x}"]);
  assert.deepEqual(glossaryEntryErrors({ ...GLOSSARY.alif, audioKey: "no_such_clip" }, (key) => AUDIO_CLIPS.some((c) => c.key === key)), [
    'alif: audioKey "no_such_clip" is not in the audio manifest',
  ]);
  assert.deepEqual(glossaryEntryErrors({ ...GLOSSARY.root, shortDef: " " }, () => true), ["root: empty shortDef"]);
});

test("Phrase playback: words are kept in logical reading order and 'Hear the whole phrase' plays index 0 → end", async () => {
  for (const id of WORD_IDS) {
    const phrase = WORDS[id].phraseVoweled;
    const words = phraseWords(phrase);
    assert.deepEqual(words.map((w) => w.index), words.map((_, i) => i), `${id}: indices 0..n-1`);
    assert.equal(words.map((w) => w.token).join(" "), phrase.trim().replace(/\s+/g, " "), `${id}: never reversed for layout`);
    assert.equal(stripHarakat(words[WORDS[id].phraseTargetIndex].token).endsWith(stripHarakat(WORDS[id].voweled).replace(/^ال/, "")), true, `${id}: target word at phraseTargetIndex`);
  }
  const words = phraseWords(WORDS.katib.phraseVoweled);
  assert.deepEqual(words.map((w) => w.token), ["الكَاتِب", "فِي", "المَكْتَب"], "الكَاتِب is spoken first (shown rightmost)");
  assert.ok(words.every((w) => w.key), "every word has a clip");
  const run = async (stopAfter = Infinity, outcome: "ended" | "aborted" = "ended") => {
    const played: string[] = [];
    const marks: Array<number | null> = [];
    const how = await playPhrase(words, {
      play: async (key) => {
        played.push(key);
        return played.length >= stopAfter ? outcome : "ended";
      },
      pause: async () => {},
      alive: () => outcome !== "ended" || played.length < stopAfter,
      onWord: (i) => marks.push(i),
    });
    return { played, marks, how };
  };
  const full = await run();
  assert.deepEqual(full.played, words.map((w) => w.key), "keys in logical order");
  assert.deepEqual(full.played, ["passage_L1-P_s1_w0", "glue_fi", "passage_L1-P_s0_w2"]);
  assert.deepEqual(full.marks, [0, 1, 2, null], "each word is marked as it plays, then cleared");
  assert.equal(full.how, "done");
  // Cancelled (a word was tapped / Back / unmount): stops at once and clears the mark.
  const cancelled = await run(1);
  assert.deepEqual(cancelled.played, [words[0].key]);
  assert.deepEqual(cancelled.marks, [0, null]);
  assert.equal(cancelled.how, "cancelled");
  // Another sound took over mid-word.
  const aborted = await run(2, "aborted");
  assert.deepEqual(aborted.played, [words[0].key, words[1].key]);
  assert.deepEqual(aborted.marks, [0, 1, null]);
  assert.equal(aborted.how, "cancelled");
});

test("Highlights: semantic roles by base-letter cluster (root / pattern / prefix) line up on كَتَبَ, كِتَاب, كَاتِب, مَكْتَب, مَكْتُوب, مَفْتُوح", () => {
  const want: Record<string, Array<[string, string]>> = {
    kataba: [["كَ", "root"], ["تَ", "root"], ["بَ", "root"]],
    kitab: [["كِ", "root"], ["تَ", "root"], ["ا", "pattern"], ["ب", "root"]],
    katib: [["كَ", "root"], ["ا", "pattern"], ["تِ", "root"], ["ب", "root"]],
    maktab: [["مَ", "pattern"], ["كْ", "root"], ["تَ", "root"], ["ب", "root"]],
    maktub: [["مَ", "pattern"], ["كْ", "root"], ["تُ", "root"], ["و", "pattern"], ["ب", "root"]],
    maftuh: [["مَ", "pattern"], ["فْ", "root"], ["تُ", "root"], ["و", "pattern"], ["ح", "root"]],
  };
  for (const [id, expected] of Object.entries(want) as Array<[WordId, Array<[string, string]>]>) {
    const roles = wordLetterRoles(id);
    assert.deepEqual(roles.map((r) => [r.text, r.role]), expected, id);
    assert.deepEqual(roles.map((r) => r.index), expected.map((_, i) => i), `${id}: indices are base-letter clusters`);
    assert.equal(roles.map((r) => r.text).join(""), WORDS[id].voweled, `${id}: a pure split, harakat kept on their letters`);
    assert.deepEqual(roles.filter((r) => r.role === "root").map((r) => r.base), [...ROOTS[WORDS[id].rootId!].letters], `${id}: the root letters, in order`);
    // Every highlighter agrees: the root mask (with and without the template) and the pattern template.
    assert.deepEqual(getRootLetterMask(WORDS[id].voweled, ROOTS[WORDS[id].rootId!].letters, wordTemplate(id)).map((m) => m.isRoot), expected.map(([, r]) => r === "root"));
    assert.deepEqual(getRootLetterMask(WORDS[id].voweled, ROOTS[WORDS[id].rootId!].letters).map((m) => m.isRoot), expected.map(([, r]) => r === "root"));
  }
  // مَكْتُوب and مَفْتُوح mark the same clusters as pattern (مَـ and و): the deduction card relies on it.
  const patternIdx = (id: WordId) => wordLetterRoles(id).filter((r) => r.role === "pattern").map((r) => r.index);
  assert.deepEqual(patternIdx("maktub"), [0, 3]);
  assert.deepEqual(patternIdx("maftuh"), patternIdx("maktub"));
  // The الـ prefix never shifts the root letters: الكَاتِب is two prefix clusters, then كَاتِب.
  const withArticle = letterRoles("الكَاتِب", ROOTS.ktb.letters, wordTemplate("katib"));
  assert.deepEqual(withArticle.map((r) => r.role), ["prefix", "prefix", "root", "pattern", "root", "root"]);
  // A word with no root is plain; every vetted word's template roles match its in-order root match.
  assert.ok(wordLetterRoles("bab").every((r) => r.role === "plain"));
  for (const id of WORD_IDS) {
    const w = WORDS[id];
    assert.deepEqual(wordLetterRoles(id), letterRoles(w.voweled, w.rootId ? ROOTS[w.rootId].letters : null), `${id}: template and root agree`);
  }
});

test("Highlights: ONE shared rule (getWordClusterRoles) gives the exact root clusters of all 12 brief words, الـ forms included", () => {
  const tokens = (id: WordId) => splitArabicTokens(WORDS[id].phraseVoweled);
  const alKatib = tokens("kataba")[1]; // الكَاتِب
  const alKitab = tokens("kataba")[2]; // الكِتَاب
  const alMaktab = tokens("katib")[2]; // المَكْتَب
  const want: Array<[string, readonly string[], number[], string[]]> = [
    [WORDS.kataba.voweled, ROOTS.ktb.letters, [0, 1, 2], ["كَ", "تَ", "بَ"]],
    [WORDS.kitab.voweled, ROOTS.ktb.letters, [0, 1, 3], ["كِ", "تَ", "ب"]],
    [WORDS.katib.voweled, ROOTS.ktb.letters, [0, 2, 3], ["كَ", "تِ", "ب"]],
    [WORDS.maktab.voweled, ROOTS.ktb.letters, [1, 2, 3], ["كْ", "تَ", "ب"]],
    [WORDS.maktub.voweled, ROOTS.ktb.letters, [1, 2, 4], ["كْ", "تُ", "ب"]],
    [WORDS.fataha.voweled, ROOTS.fth.letters, [0, 1, 2], ["فَ", "تَ", "حَ"]],
    [WORDS.fatih.voweled, ROOTS.fth.letters, [0, 2, 3], ["فَ", "تِ", "ح"]],
    [WORDS.miftah.voweled, ROOTS.fth.letters, [1, 2, 4], ["فْ", "تَ", "ح"]],
    [WORDS.maftuh.voweled, ROOTS.fth.letters, [1, 2, 4], ["فْ", "تُ", "ح"]],
    [alKatib, ROOTS.ktb.letters, [2, 4, 5], ["كَ", "تِ", "ب"]],
    [alMaktab, ROOTS.ktb.letters, [3, 4, 5], ["كْ", "تَ", "ب"]],
    [alKitab, ROOTS.ktb.letters, [2, 3, 5], ["كِ", "تَ", "ب"]],
  ];
  assert.deepEqual([alKatib, alKitab, alMaktab].map(hasDefiniteArticle), [true, true, true]);
  for (const [word, root, idx, texts] of want) {
    // With every vetted template (the word-aware path) and with none (the fallback) — same answer.
    for (const roles of [wordClusterRoles(word, root), getWordClusterRoles(word, root)]) {
      const rootClusters = roles.filter((r) => r.role === "root");
      assert.deepEqual(rootClusters.map((r) => r.index), idx, word);
      assert.deepEqual(rootClusters.map((r) => r.text), texts, word);
      assert.equal(roles.map((r) => r.text).join(""), word, `${word}: a pure split`);
      if (hasDefiniteArticle(word)) assert.deepEqual(roles.slice(0, 2).map((r) => r.role), ["prefix", "prefix"], `${word}: الـ is never root`);
    }
  }
  // ك is a root letter wherever it appears (the missing-ك bug was a dots-based highlight, not the data).
  for (const id of ["kataba", "kitab", "katib", "maktab", "maktub"] as const) assert.ok(wordLetterRoles(id).some((r) => r.base === "ك" && r.role === "root"), id);
  // مَـ / مِـ prefixes and the ا / و inside are pattern letters; the templates decide.
  assert.deepEqual(wordLetterRoles("miftah").map((r) => r.role), ["pattern", "root", "root", "pattern", "root"]);
  assert.deepEqual(wordLetterRoles("maftuh").map((r) => r.role), wordLetterRoles("maktub").map((r) => r.role));
  // Letter variants are normalized, and a tatweel stays on its letter (one cluster, text untouched).
  const keheh = WORDS.kataba.voweled.replace("ك", "\u06A9");
  assert.equal(normalizeArabicLetter("\u06A9"), "ك");
  assert.deepEqual(getWordClusterRoles(keheh, ROOTS.ktb.letters).map((r) => r.role), ["root", "root", "root"], "keheh ک counts as ك");
  const stretched = letterClusters(WORDS.kataba.voweled).map((c, i) => (i === 0 ? `${c.text}\u0640` : c.text)).join("");
  const stretchedRoles = getWordClusterRoles(stretched, ROOTS.ktb.letters);
  assert.deepEqual(stretchedRoles.map((r) => r.role), ["root", "root", "root"], "tatweel never becomes a cluster of its own");
  assert.equal(stretchedRoles.map((r) => r.text).join(""), stretched);
  // The shared tones: root gold, pattern green.
  assert.deepEqual(ROLE_TONE, { root: "gold", pattern: "learn" });
});

test("Word popovers ({wordref:id}): whole-word token, transliteration + meaning, clip, and a gold-root letter strip from vetted data", () => {
  // The token renders the same vetted Arabic as {word:id}, flagged as a popover; {word:id} stays plain.
  const [part] = resolveCopy("{wordref:katib}");
  assert.deepEqual(part, { text: WORDS.katib.voweled, lang: "ar", wordRef: "katib" });
  assert.deepEqual(resolveCopy("{word:katib}")[0], { text: WORDS.katib.voweled, lang: "ar" });
  assert.equal(copyText("Look at {wordref:katib} (writer)."), copyText("Look at {word:katib} (writer)."));
  assert.deepEqual(wordRefIds("{wordref:katib}, {word:fatih} and {wordref:maktub}"), ["katib", "maktub"]);
  assert.throws(() => resolveCopy("{wordref:nope}"), /unknown word/);
  // Transliterations are built from the vetted harakat (fatha a · kasra i · damma u · ā / ū / ī).
  assert.deepEqual(WORD_IDS.map(wordTransliteration), [
    "bāb", "kataba", "kitāb", "kātib", "maktab", "maktūb", "fataḥa", "fātiḥ", "miftāḥ", "maftūḥ",
    "ʿalima", "ʿālim", "maʿlam", "maʿlūm", "ḥafiẓa", "ḥāfiẓ", "maḥfūẓ", "naẓara", "nāẓir", "minẓār", "manẓar",
    "darasa", "dāris", "dars", "madrasa", "maktaba", "kātiba", "ʿālima", "jalasa", "jālis", "majlis", "dakhala", "dākhil", "madkhal", "kharaja", "khārij", "makhraj",
  ]);
  const katib = wordRefInfo("katib");
  assert.deepEqual([katib.transliteration, katib.meaning, katib.audioKey], ["kātib", "writer", "katib"]);
  assert.deepEqual(wordRefInfo("kataba").letters.map((l) => [l.glyph, l.label, l.role]), [["ك", "k", "root"], ["ت", "t", "root"], ["ب", "b", "root"]]);
  assert.deepEqual(katib.letters.map((l) => [l.glyph, l.label, l.role]), [["ك", "k", "root"], ["ا", "ā", "pattern"], ["ت", "t", "root"], ["ب", "b", "root"]]);
  assert.deepEqual(wordRefInfo("maktub").letters.map((l) => l.label), ["m", "k", "t", "ū", "b"]);
  assert.deepEqual(wordRefInfo("fataha").letters.map((l) => `${l.glyph}${l.label}`), ["فf", "تt", "حḥ"]);
  for (const id of WORD_IDS) {
    const info = wordRefInfo(id);
    assert.equal(info.letters.map((l) => l.glyph).join(""), stripHarakat(WORDS[id].voweled), `${id}: the strip is the word's own letters`);
    assert.ok(AUDIO_CLIPS.some((c) => c.key === info.audioKey), `${id}: clip`);
  }
  // A patterned word gets a compact tag under its strip; a sight word (بَاب) or a plain root word gets none.
  assert.deepEqual(
    (["katib", "maktab", "maktub", "miftah", "fatih", "maftuh", "bab", "kataba", "kitab", "fataha"] as const).map((id) => wordRefInfo(id).patternTag ?? null),
    ["Pattern: Person", "Pattern: Place", "Pattern: Already done", "Pattern: Tool", "Pattern: Person", "Pattern: Already done", null, null, null, null],
  );
  // Strip colors come from the shared role rule: root letters gold, pattern letters green, never swapped.
  assert.deepEqual(katib.letters.map((l) => ROLE_TONE[l.role] ?? "ink"), ["gold", "learn", "gold", "gold"]);
  assert.deepEqual(wordRefInfo("maktab").letters.map((l) => ROLE_TONE[l.role] ?? "ink"), ["learn", "gold", "gold", "gold"]);
  const card = readFileSync(new URL("../src/components/ui/WordRef.tsx", import.meta.url), "utf8");
  assert.match(card, /gold: "text-gold-lip", learn: "text-learn"/, "the strip maps gold → root color, learn → pattern color");
  assert.match(card, /info\.patternTag \? \([\s\S]*<RoleKey \/>/, "the micro-key shows only with a pattern tag (both colors)");
});

test("Root and pattern colors: gold = root, green = pattern in every glossary and root popover", () => {
  const glossary = readFileSync(new URL("../src/components/ui/GlossaryTerm.tsx", import.meta.url), "utf8");
  assert.match(glossary, /termId === "root" \? "text-gold-lip" : termId === "pattern" \? "text-learn" : "text-ink"/);
  assert.doesNotMatch(glossary, /text-\[30px\] text-learn/, "the symbol is no longer green for every term");
  assert.deepEqual(GLOSSARY.root.example.wordIds, ["kataba", "kitab", "katib"], "root examples are drawn with their root letters gold");
  const rootRef = readFileSync(new URL("../src/components/ui/RootRef.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(rootRef, /text-learn/, "a root popover never draws root letters green");
  assert.match(rootRef, /text-gold-lip/);
  // The micro-key appears only where both colors show.
  const key = readFileSync(new URL("../src/components/ui/RoleKey.tsx", import.meta.url), "utf8");
  assert.match(key, /bg-gold-lip[\s\S]*Root[\s\S]*bg-learn[\s\S]*Pattern/);
  const uses = ["lesson/GuidedSteps.tsx", "lesson/exercises/RootSpotter.tsx", "lesson/StepView.tsx", "lesson/PatternWord.tsx", "ui/WordRef.tsx", "ui/GlossaryTerm.tsx"];
  for (const file of uses) assert.match(readFileSync(new URL(`../src/components/${file}`, import.meta.url), "utf8"), /<RoleKey/, file);
  for (const file of ["lesson/TeachBeat.tsx", "lesson/VowelCallout.tsx", "lesson/exercises/DotPlacer.tsx"]) {
    assert.doesNotMatch(readFileSync(new URL(`../src/components/${file}`, import.meta.url), "utf8"), /RoleKey/, `${file}: no key on letter / vowel slides`);
  }
});

test("Asymmetric feedback (L1-1 to L1-3): every quiz explains a wrong answer; mechanical drills cheer, concept steps say why", () => {
  // Mechanical: dot placing, letter spotters, spelling, joining, the blind payoff, the analogy gap.
  const MECHANICAL = new Set(["dot_placer", "join_or_break", "letter_spot", "word_build", "payoff_run", "analogy"]);
  // Conceptual: contrasts, the meaning match and every deduction / teaser.
  const CONCEPTUAL = new Set(["listen_contrast", "meaning_pick", "decode", "guess"]);
  let checked = 0;
  for (const lessonId of ["L1-1", "L1-2", "L1-3"] as const) {
    for (const step of buildLessonPlan(lessonId).steps) {
      if (!isGradedStep(step) && step.kind !== "guess") continue;
      const copy = "copy" in step ? step.copy : undefined;
      const where = `${lessonId} ${step.id}`;
      checked += 1;
      // Wrong: a one-line plain-English explanation, never a bare “Try again”.
      assert.ok(copy?.wrongHint, `${where}: a wrong answer gets an explanation`);
      assert.doesNotMatch(copyText(copy!.wrongHint!), /^try again\.?$/i, where);
      assert.equal(splitSentenceCount(copy!.wrongHint!) <= 2, true, `${where}: the hint is short`);
      if (step.kind === "root_spotter") {
        assert.ok(copy?.reveal, `${where}: the root spotter explains its pattern letters after Check`);
        continue;
      }
      assert.ok(copy?.onCorrect, `${where}: a right answer gets a line`);
      const words = copyText(copy!.onCorrect!).trim().split(/\s+/).length;
      if (MECHANICAL.has(step.kind)) assert.ok(["Nice!", "Got it!", "Spot on!"].includes(copy!.onCorrect!), `${where}: punchy`);
      else if (CONCEPTUAL.has(step.kind)) assert.ok(words > 3, `${where}: a one-line why`);
      else assert.fail(`${where}: unclassified graded step ${step.kind}`);
    }
  }
  assert.equal(checked, 26, "covers every graded and guess step: 9 in L1-1, 9 in L1-2, 8 in L1-3");
  // The renderer: a punchy line replaces the generic headline; a “why” sits under it.
  const parts = readFileSync(new URL("../src/components/lesson/CopyText.tsx", import.meta.url), "utf8");
  assert.match(parts, /isPunchyLine = \(line: CopyLine\) => line\.trim\(\)\.split\(\/\\s\+\/\)\.length <= 3/);
});

/** Sentences in a copy line (rough: terminal punctuation), for the “short hint” check. */
function splitSentenceCount(line: string): number {
  return copyText(line).split(/[.!?](?:\s|$)/).filter((s) => s.trim()).length;
}

test("Validator: word tokens need a vetted word with a clip; a word popover never names a drill's answer", () => {
  const has = (key: string) => AUDIO_CLIPS.some((c) => c.key === key);
  assert.deepEqual(wordTokenErrors("{word:katib} and {wordref:maktub}", has, (id) => id), []);
  assert.deepEqual(wordTokenErrors("{word:nope} and {wordref:zzz}", has, (id) => id), ["unknown word in {word:nope}", "unknown word in {wordref:zzz}"]);
  assert.deepEqual(wordTokenErrors("{wordref:katib}", () => false, (id) => id), ["{wordref:katib} has no audio clip"]);
  const rootSpot = buildLessonPlan("L1-3").steps.find((s) => s.kind === "root_spotter");
  assert.ok(rootSpot?.kind === "root_spotter");
  if (rootSpot?.kind !== "root_spotter") return;
  assert.deepEqual(wordRefSpoilers(rootSpot), []);
  const leaky = { ...rootSpot, copy: { prompt: "Tap the three {root} letters inside {wordref:maftuh}." } };
  assert.deepEqual(wordRefSpoilers(leaky), ["word popover {wordref:maftuh} would give away the drill's answer"]);
  // Only lines shown BEFORE Check count: feedback after Check may name the answer as a popover.
  assert.deepEqual(wordRefSpoilers({ ...rootSpot, copy: { prompt: "Tap the root letters.", wrongHint: "Look inside {wordref:maftuh}.", onCorrect: "{wordref:maftuh} it is." } }), []);
  const steps2 = buildLessonPlan("L1-2").steps;
  // A spelling target, a blind listening option and an unseen deduction word stay plain before answering…
  const build = steps2.find((s) => s.kind === "word_build" && s.wordId === "maktab")!;
  assert.equal(wordRefSpoilers({ ...build, copy: { prompt: "Spell {wordref:maktab}." } } as LessonStep).length, 1, "spelling target");
  const contrast = steps2.find((s) => s.kind === "listen_contrast")!;
  assert.equal(wordRefSpoilers({ ...contrast, copy: { prompt: "Is it {wordref:kitab}?" } } as LessonStep).length, 1, "blind listening option");
  const guess = steps2.find((s) => s.kind === "guess")!;
  assert.equal(wordRefSpoilers({ ...guess, copy: { prompt: "What does {wordref:maftuh} mean?" } } as LessonStep).length, 1, "unseen deduction word");
  // …while an analogy's own words (its answer is a gap) and a letter spot's word are fine as popovers.
  for (const kind of ["analogy", "letter_spot"] as const) {
    const s = steps2.find((x) => x.kind === kind)!;
    assert.deepEqual(wordRefSpoilers({ ...s, copy: { prompt: `{wordref:${"wordId" in s ? s.wordId : "katib"}}` } } as LessonStep), [], kind);
  }
  // Sentence case reads a popover as its Arabic: a line may open with one.
  assert.equal(resolveCopy("{wordref:katib} means writer.")[0].lang, "ar");
});

test("Vowel pairs: every syllable is a cluster slice of a vetted word and has its own clip", () => {
  assert.deepEqual(vowelSyllables().map((s) => [s.name, sliceText(s)]), [
    ["taa", "تَا"],
    ["tu", "تُ"],
    ["tuu", "تُو"],
    ["ki", "كِ"],
  ]);
  for (const s of vowelSyllables()) assert.ok(AUDIO_CLIPS.some((c) => c.key === `syl_${s.name}` && c.kind === "syllable" && c.text === sliceText(s)), s.name);
  for (const id of ["a", "u", "i"] as const) {
    const pair = VOWEL_PAIRS[id];
    for (const ex of [pair.shortMark.example, pair.letterAlone.example, ...pair.combinedLong.examples]) assertVetted(exampleText(ex), `pair ${id}`);
  }
  assert.equal(exampleText(VOWEL_PAIRS.i.combinedLong.examples[0]), GLUE_WORDS.fi.text);
});

test("Analogy Mirror: putting the long ā in the answer gap rebuilds كَاتِب exactly", () => {
  const step = buildLessonPlan("L1-2").steps.find((s) => s.kind === "analogy");
  assert.ok(step?.kind === "analogy");
  if (step?.kind !== "analogy") return;
  const gap = step.options[step.correctIndex];
  const rebuilt = [...step.base.slice(0, gap), step.insert, ...step.base.slice(gap)].join("");
  assert.equal(rebuilt, WORDS.katib.voweled);
  assert.equal(step.insert, "ا");
  for (const [i, g] of step.options.entries()) {
    if (i === step.correctIndex) continue;
    assert.notEqual([...step.base.slice(0, g), step.insert, ...step.base.slice(g)].join(""), WORDS.katib.voweled);
  }
});

test("L1-3: the 12-beat blueprint, in order (preview → ف/ح cards → ف spotlight → spell فَتَحَ → deduce فَاتِح from كَاتِب → place ا → root spotter مَفْتُوح → spell مِفْتَاح → contrast → payoff → phrase → two families)", () => {
  const compiled = compileLesson("L1-3");
  assert.deepEqual(compiled.autoTaught, [], "the manifest teaches everything itself");
  const steps = compiled.steps;
  assert.deepEqual(
    steps.map((s) => (s.kind === "teach" ? `teach:${s.card.topic}` : s.kind)),
    ["story", "teach:letters", "letter_spot", "word_build", "decode", "analogy", "root_spotter", "word_build", "listen_contrast", "payoff_run", "story", "story"],
  );
  const [preview, letters, spot, buildFataha, decode, analogy, rootSpot, buildMiftah, contrast, payoff, phrase, families] = steps;
  assert.ok(preview.kind === "story" && preview.display.type === "words" && preview.display.wordIds.join() === "fataha,fatih,miftah,maftuh", "tap-to-hear word tiles");
  assert.ok(letters.kind === "teach" && letters.card.topic === "letters" && letters.card.letters.join("") === "فح" && !letters.card.wordId, "two tap-to-hear letter cards");
  assert.ok(spot.kind === "letter_spot" && spot.spotlight === "ف" && spot.wordId === "fataha" && spot.targets.join() === "0" && !spot.copy?.intro, "ف next to فـ, tap it in فَتَحَ");
  assert.ok(buildFataha.kind === "word_build" && buildFataha.wordId === "fataha" && buildFataha.bare === true && buildFataha.teachesRoot === "fth", "spell فَتَحَ from its root letters (teaches ف-ت-ح)");
  if (buildFataha.kind === "word_build") assert.deepEqual([...buildFataha.tiles].sort(), ["ف", "ت", "ح"].sort());
  assert.ok(decode.kind === "decode" && decode.wordId === "fatih" && decode.compareWith?.join() === "katib" && isGradedStep(decode), "graded deduction next to كَاتِب");
  if (decode.kind === "decode") {
    assert.deepEqual(decode.options, []);
    assert.deepEqual(decode.choices, ["Opener", "Opened", "Key"]);
    assert.equal(decode.correctIndex, 0, "Opener");
    assert.equal(WORDS.fatih.pattern, WORDS.katib.pattern, "same pattern");
  }
  assert.ok(analogy.kind === "analogy" && analogy.fromId === "fataha" && analogy.wordId === "fatih" && analogy.insert === "ا");
  if (analogy.kind === "analogy") {
    const gap = analogy.options[analogy.correctIndex];
    assert.equal([...analogy.base.slice(0, gap), analogy.insert, ...analogy.base.slice(gap)].join(""), WORDS.fatih.voweled, "placing ا rebuilds فَاتِح");
  }
  assert.ok(rootSpot.kind === "root_spotter" && rootSpot.wordId === "maftuh" && !rootSpot.copy?.intro && !rootSpot.teachesPattern);
  assert.ok(buildMiftah.kind === "word_build" && buildMiftah.wordId === "miftah" && buildMiftah.bare === true && buildMiftah.teachesPattern === "mifaal", "the new Tool pattern, spelled right to left");
  if (buildMiftah.kind === "word_build") assert.deepEqual([...buildMiftah.tiles].sort(), [...baseLetters("miftah")].sort());
  assert.deepEqual(baseLetters("miftah"), ["م", "ف", "ت", "ا", "ح"]);
  assert.ok(contrast.kind === "listen_contrast" && contrast.wordId === "miftah" && contrast.options.join() === "miftah,maftuh", "options as listed");
  assert.ok(payoff.kind === "payoff_run");
  if (payoff.kind === "payoff_run") {
    assert.deepEqual([...payoff.rounds.map((r) => r.wordId)].sort(), ["fataha", "fatih", "maftuh", "miftah"], "all four words (the FSRS signal)");
    for (const r of payoff.rounds) assert.ok(r.options.length === 4 && r.options[r.correctIndex] === r.wordId);
  }
  assert.equal(steps.filter((s) => s.kind === "blind_audio").length, 0, "only the payoff feeds scheduling");
  assert.ok(phrase.kind === "story" && phrase.display.type === "phrase" && phrase.display.wordId === "maftuh");
  assert.equal(splitArabicTokens(WORDS.maftuh.phraseVoweled).length, 2, "البَاب مَفْتُوح: two words, no word for 'is'");
  assert.ok(families.kind === "story" && families.display.type === "families" && stepConcepts(families).teaches.length === 0);
  if (families.kind === "story" && families.display.type === "families") {
    assert.deepEqual(families.display.families.map((f) => [f.rootId, f.wordIds.join()]), [["ktb", "kataba,katib,maktub"], ["fth", "fataha,fatih,maftuh,miftah"]]);
    // Matching rows share a pattern (verb, doer, result), so the same pattern letters line up across roots.
    const [ktb, fth] = families.display.families;
    ktb.wordIds.forEach((id, row) => assert.equal(WORDS[id].pattern, WORDS[fth.wordIds[row]].pattern, `row ${row}`));
  }
  // What L1-3 teaches is unchanged for the lessons after it.
  for (const c of ["letter:ف", "letter:ح", "root:fth", "pattern:mifaal", "word:fataha", "word:fatih", "word:miftah", "word:maftuh"]) assert.ok(conceptsAfter("L1-3").has(c), c);
});

test("L1-3: every line of copy is the human brief, verbatim; word popovers only on supporting words", () => {
  const steps = buildLessonPlan("L1-3").steps;
  const text = (line: string | undefined) => copyText(line ?? "").replaceAll("\u200D", "ـ");
  const [preview, letters, spot, buildFataha, decode, analogy, rootSpot, buildMiftah, contrast, payoff, phrase, families] = steps;
  const lines: Array<[string, string]> = [
    [preview.kind === "story" ? text(preview.copy) : "", "You already know most of the patterns in this lesson from Lesson 2. Now add two new letters—fāʼ (ف) and ḥāʼ (ح)—to unlock a whole new word family built around opening. Tap any word to hear it."],
    [letters.kind === "teach" ? text(letters.text.body) : "", "Fāʼ (ف) is a small loop with one dot on top, and it makes an 'f' sound. Ḥāʼ (ح) has no dots and makes a crisp, breathy 'h' from deep in your throat. Tap each letter to hear it."],
    [spot.kind === "letter_spot" ? text(spot.copy?.prompt) : "", "When fāʼ (ف) connects to the next letter, it drops its tail and stays a small loop with one dot on top (فـ). Tap the fāʼ at the start of فَتَحَ."],
    [buildFataha.kind === "word_build" ? text(buildFataha.copy?.prompt) : "", "You already know tāʼ (ت) from Lesson 1. Tap the three root letters from right to left to spell فَتَحَ."],
    [decode.kind === "decode" ? text(decode.copy?.prompt) : "", "Look at كَاتِب from Lesson 2, then look at فَاتِح. Same pattern, new root—what does فَاتِح mean?"],
    [decode.kind === "decode" ? text(decode.copy?.onCorrect) : "", "Right—an opener. Just like adding '-er' in English turned 'write' into 'writer', it turns 'open' into 'opener'."],
    [decode.kind === "decode" ? (decode.choices ?? []).map(text).join(" | ") : "", "Opener | Opened | Key"],
    [analogy.kind === "analogy" ? text(analogy.copy?.prompt) : "", "Place an alif (ا) after fāʼ in فَتَحَ to turn 'he opened' into فَاتِح."],
    [
      rootSpot.kind === "root_spotter" ? text(rootSpot.copy?.prompt) : "",
      "Remember مَفْتُوح from the end of Lesson 2? It uses the same مَـ and wāw pattern as مَكْتُوب. Tap the three root letters (fāʼ, tāʼ, ḥāʼ) inside مَفْتُوح.",
    ],
    [rootSpot.kind === "root_spotter" ? text(rootSpot.copy?.reveal) : "", "The mīm at the front and wāw near the end are the pattern. The fāʼ, tāʼ, and ḥāʼ carry the meaning of opening."],
    [
      buildMiftah.kind === "word_build" ? `${text(buildMiftah.copy?.intro)} ${text(buildMiftah.copy?.prompt)}` : "",
      "Adding مِـ ('mi-') at the front and alif near the end names a tool. With ف-ت-ح, the tool for opening is مِفْتَاح—a key. Tap the letters from right to left to spell مِفْتَاح.",
    ],
    [contrast.kind === "listen_contrast" ? text(contrast.copy?.prompt) : "", "These two both start with mīm, but one is a tool and one describes something already opened. Tap play and pick the word you hear."],
    [contrast.kind === "listen_contrast" ? text(contrast.copy?.wrongHint) : "", "Listen for the alif near the end in مِفْتَاح versus the wāw in مَفْتُوح."],
    [payoff.kind === "payoff_run" ? text(payoff.copy?.prompt) : "", "No hints this time. Tap play and pick the word you hear."],
    // The check has its heading alone: its peek line ("Tap the underlined word for help.") comes from the card.
    [phrase.kind === "story" ? text(phrase.copy) : "", "What does this phrase mean?"],
    [families.kind === "story" ? text(families.copy) : "", "Look at both families side by side. Across two different roots, the exact same patterns keep repeating. Next up, you'll read your first full Arabic mini-passage in Lesson 1-P."],
  ];
  for (const [actual, brief] of lines) assert.equal(actual, brief);
  // The new letters are glossary terms, with the brief's custom labels where it capitalizes them.
  const terms = (line: string | undefined) => glossaryTerms(line ?? "").map((t) => `${t.termId}:${t.label}`);
  assert.deepEqual(preview.kind === "story" ? terms(preview.copy) : [], ["pattern:patterns", "fa:fāʼ", "hha:ḥāʼ"]);
  assert.deepEqual(letters.kind === "teach" ? terms(letters.text.body) : [], ["fa:Fāʼ", "hha:Ḥāʼ"]);
  assert.deepEqual(rootSpot.kind === "root_spotter" ? terms(rootSpot.copy?.prompt) : [], ["waw:wāw", "pattern:pattern", "root:root", "fa:fāʼ", "ta:tāʼ", "hha:ḥāʼ"]);
  // Beat 11 names الـ with the glossary term {al} (a popover); الـ and فِي stay plain in L1-2 Beat 11.
  assert.deepEqual(phrase.kind === "story" ? terms(phrase.copy) : [], [], "the phrase check's note names no term");
  // Word popovers on every non-spoiler word: فَتَحَ in the ف spotlight, كَاتِب (beat 5), فَتَحَ and فَاتِح in the
  // analogy (its answer is a gap), مَكْتُوب (beat 7) and words in the feedback after Check. Spelling targets,
  // the Root Spotter word and the unseen فَاتِح stay plain before the learner answers.
  const refs = steps.map((s) => ("copy" in s && typeof s.copy === "object" ? Object.values(s.copy ?? {}).flatMap((l) => (typeof l === "string" ? wordRefIds(l) : [])) : []));
  assert.deepEqual(refs, [[], [], ["fataha"], [], ["katib", "fatih", "katib"], ["fataha", "fatih", "katib"], ["maktub"], [], ["miftah", "maftuh", "miftah", "maftuh"], [], [], []]);
  assert.deepEqual(analogy.kind === "analogy" ? wordRefIds(analogy.copy?.prompt ?? "") : [], ["fataha", "fatih"], "Beat 6: فَاتِح is a popover");
  for (const step of steps) assert.deepEqual(wordRefSpoilers(step), [], step.id);
  for (const id of ["katib", "fataha", "maktub"]) assert.ok(AUDIO_CLIPS.some((c) => c.key === id), `${id}: popover clip`);
});

test("L1-P: four teaching beats, then the 6-beat progressive story (SPEC §12T), every locked line verbatim (Arabic as tokens)", () => {
  const { steps, autoTaught } = compileLesson("L1-P");
  assert.deepEqual(autoTaught, [], "the manifest teaches everything itself");
  assert.deepEqual(
    steps.map((s) => (s.kind === "story" ? `story:${s.display.type}` : s.kind === "read_check" ? `read:${s.show.type}` : s.kind === "story_sentence" ? `beat:${s.index}${s.check ? "+check" : ""}` : s.kind)),
    ["teach", "listen_pick", "read:pair", "listen_pick", "story:roots", "beat:0+check", "beat:1", "beat:2", "beat:3+check", "story:story", "story:families"],
  );
  const [pair, listen, transfer, hatha, frame, s1, s2, s3, s4, story, wrap] = steps;
  const copyOf = (st: LessonStep) => ("copy" in st && typeof st.copy === "object" ? st.copy : undefined);
  const text = (line?: string) => (line === undefined ? undefined : copyText(line));
  // 1. The i-pair card, side by side like the a- and u-pairs.
  assert.ok(pair.kind === "teach" && pair.card.topic === "vowel_pair" && pair.card.pairId === "i");
  assert.equal(pair.kind === "teach" && text(pair.text.body), "You've already seen فِي in phrases—here's how its long 'ī' works. Tap each speaker to hear the difference.");
  const i = VOWEL_PAIRS.i;
  assert.deepEqual([i.shortMark.glyph, i.shortMark.label, exampleText(i.shortMark.example)], ["ـِ", "Short 'i'", "كِ"]);
  assert.deepEqual([i.letterAlone.glyph, i.letterAlone.label, exampleText(i.letterAlone.example)], ["ي", "On its own, makes a 'y' sound", "يَ"]);
  assert.deepEqual([i.combinedLong.glyph, i.combinedLong.label, i.combinedLong.explanation, exampleText(i.combinedLong.examples[0])], ["ـِي", "Combined", "Stretches 'i' into a long 'ī'.", "فِي"]);
  assert.deepEqual(vowelPairExamples(i).map(exampleAudioKey), ["syl_ki", "letter_ya", "glue_fi"], "existing clips only");
  // 2. Audio pick: فِي vs فَاتِح, Arabic-only tiles.
  assert.ok(listen.kind === "listen_pick" && listen.target.glue === "fi" && listen.options.map(lexText).sort().join() === [GLUE_WORDS.fi.text, WORDS.fatih.voweled].sort().join());
  assert.deepEqual([text(copyOf(listen)?.prompt), text(copyOf(listen)?.wrongHint), text(copyOf(listen)?.onCorrect)], [
    "Listen and choose the word you hear.",
    "Listen for the long 'ī' in فِي versus the long 'ā' in فَاتِح.",
    "Exactly—kasra plus yāʼ stretches the vowel into 'fī'.",
  ]);
  assert.ok(isGradedStep(listen));
  // 3. Pattern transfer.
  assert.ok(transfer.kind === "read_check" && transfer.show.type === "pair" && transfer.show.wordIds.join() === "katib,fatih");
  assert.ok(transfer.kind === "read_check" && transfer.choices[transfer.correctIndex] === "A person who does the action");
  assert.deepEqual(transfer.kind === "read_check" && [...transfer.choices].sort(), ["A person who does the action", "A place where it happens", "A tool used for the action"]);
  assert.deepEqual([text(copyOf(transfer)?.prompt), text(copyOf(transfer)?.wrongHint), text(copyOf(transfer)?.onCorrect)], [
    "Both words share the same pattern. What do they both describe?",
    "Look at the whole pattern both words share: an alif after the first root letter and a kasra under the second. You met it in Lesson 2.",
    "كَاتِب and فَاتِح both name the person who does the action.",
  ]);
  // 4. هٰذَا on sight: teaches glue:hatha, then a 2-tile check.
  assert.ok(hatha.kind === "listen_pick" && hatha.target.glue === "hatha" && hatha.introduces?.join() === "hatha" && hatha.options.length === 2);
  assert.deepEqual(stepConcepts(hatha).teaches, ["glue:hatha"]);
  assert.deepEqual([text(copyOf(hatha)?.intro), text(copyOf(hatha)?.prompt), text(copyOf(hatha)?.wrongHint), text(copyOf(hatha)?.onCorrect)], [
    "Before we read the story, meet one last everyday glue word: هٰذَا means 'this'. You'll learn its letters later—for now, learn it on sight just like بَاب. Tap to hear it.",
    "Tap play and pick the word that means 'this'",
    "That's فِي. Listen for 'hādhā' and pick هٰذَا.",
    "Got it!",
  ]);
  // 5. Story Beat 1: the framing card, both roots in neutral ink, nothing from the story.
  assert.ok(frame.kind === "story" && frame.display.type === "roots" && frame.display.rootIds.join() === "ktb,fth");
  assert.equal(
    frame.kind === "story" && text(frame.copy),
    "Read a four-sentence Chapter 1 scene one line at a time, with the Root lens if you want a hint. Answer two quick checks, then reveal the English for the whole scene.",
  );
  // 6–9. Story Beats 2–4: one line at a time, earlier lines as context, a light check under the first and the last.
  const story4 = STORIES["L1-P"]!.sentences;
  assert.deepEqual(story4.map((x) => x.text), [WORDS.fataha.phraseVoweled, "هٰذَا البَاب مَفْتُوح", WORDS.katib.phraseVoweled, "الكِتَاب المَكْتُوب فِي المَكْتَب"]);
  assert.deepEqual(story4.map((x) => x.english), ["The writer opened the door.", "This door is open.", "The writer is in the office.", "The written book is in the office."]);
  const unfold = "Read the next line from right to left to see what happens next. Tap any word to hear it, or toggle the Root lens if you want a nudge.";
  const want = [
    "Read this first sentence from right to left. Remember الـ means 'the'. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
    unfold,
    unfold,
    "Read the last line from right to left to see how the scene ends. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
  ];
  [s1, s2, s3, s4].forEach((st, n) => {
    assert.ok(st.kind === "story_sentence" && st.index === n && st.lessonId === "L1-P", `beat ${n + 2}`);
    assert.ok(!isGradedStep(st), "a story beat is never re-queued or scheduled");
    if (st.kind !== "story_sentence") return;
    assert.equal(st.eyebrow, `Sentence ${n + 1} of 4`);
    assert.equal(text(st.copy), want[n], `sentence ${n + 1} prompt`);
    assert.deepEqual(stepConcepts(st).requires, [...new Set(story4.slice(0, n + 1).flatMap((x) => sentenceNeeds(x.text)))], "the active sentence and the context above it are all taught");
  });
  assert.ok(s2.kind === "story_sentence" && !s2.check && s3.kind === "story_sentence" && !s3.check, "the scene breathes: no question on lines 2 and 3");
  const checks = [
    ["Who did the opening in this first sentence?", "The writer", ["The opener"], "Turn on the Root lens and tap the word right after فَتَحَ to see its root.", "الكَاتِب follows فَتَحَ and tells you who opened the door."],
    ["Look closely at the first two words—what is in the office?", "The written book", ["The open book", "The writer's book"], "Turn on the Root lens and tap the first two words to see the root they share.", "المَكْتُوب describes the book just before it, الكِتَاب."],
  ] as const;
  [s1, s4].forEach((st, n) => {
    assert.ok(st.kind === "story_sentence" && st.check, `check ${n + 1}`);
    if (st.kind !== "story_sentence" || !st.check) return;
    const [prompt, right, wrong, hint, why] = checks[n];
    assert.equal(st.check.choices[st.check.correctIndex], right);
    assert.deepEqual(st.check.choices.filter((_, k) => k !== st.check!.correctIndex).sort(), [...wrong].sort());
    assert.deepEqual([text(st.check.copy.prompt), text(st.check.copy.wrongHint), text(st.check.copy.onCorrect)], [prompt, hint, why], `check ${n + 1} copy`);
  });
  // 10. Story Beat 5: the victory read (Hear the whole story, the Root lens, Show / Hide English).
  assert.ok(story.kind === "story" && story.display.type === "story" && story.display.fullPassage && story.display.rootLens);
  assert.equal(story.kind === "story" && text(story.copy), "Read the full scene from start to finish. Listen straight through, toggle the Root lens, or reveal the English to double-check every line.");
  // 11. Story Beat 6: both families as one root-to-family stack, then بَاب, الـ, فِي, هٰذَا.
  assert.ok(wrap.kind === "story" && wrap.display.type === "families");
  if (wrap.kind === "story" && wrap.display.type === "families") {
    assert.deepEqual(wrap.display.families.map((f) => [f.rootId, f.wordIds.join()]), [["ktb", "kataba,katib,maktub,maktab,kitab"], ["fth", "fataha,fatih,maftuh,miftah"]]);
    assert.deepEqual(wrap.display.extras, { words: ["bab"], article: true, glue: ["fi", "hatha"] });
    assert.ok(wrap.display.stack, "a spacious single-column stack, not a grid");
    for (const id of wrap.display.families.flatMap((f) => f.wordIds)) assert.ok(wrap.display.stack?.rows[id], `${id} has a row`);
    assert.equal(text(wrap.copy), "Chapter 1 complete. You just read a full Arabic story using 8 letters, 3 vowel pairs, and two three-letter roots. In Chapter 2, you'll add new letters and unlock even more patterns the exact same way.");
  }
  // Only the two listening picks are graded; the ear check now lives in the daily review.
  assert.deepEqual(steps.filter(isGradedStep).map((s) => s.kind), ["listen_pick", "listen_pick"]);
  for (const st of steps) assert.deepEqual(wordRefSpoilers(st), [], st.id);
});

test("L1-P story: every word plays its own clip in logical reading order; only المَكْتُوب needed a new clip", async () => {
  const story = STORIES["L1-P"]!.sentences;
  const expected = [
    ["fataha", "passage_L1-P_s1_w0", "passage_L2-P_s0_w2"],
    ["glue_hatha", "passage_L2-P_s0_w2", "maftuh"],
    ["passage_L1-P_s1_w0", "glue_fi", "passage_L1-P_s0_w2"],
    ["passage_L1-P_s2_w0", "story_L1-P_s3_w1", "glue_fi", "passage_L1-P_s0_w2"],
  ];
  for (const [n, sentence] of story.entries()) {
    const words = phraseWords(sentence.text);
    assert.deepEqual(words.map((w) => w.token).join(" "), sentence.text, `sentence ${n + 1}: never reversed for layout`);
    assert.deepEqual(words.map((w) => w.index), words.map((_, k) => k));
    const played: string[] = [];
    const marks: Array<number | null> = [];
    const how = await playPhrase(words, {
      play: async (key) => {
        played.push(key);
        return "ended";
      },
      pause: async () => {},
      alive: () => true,
      onWord: (k) => marks.push(k),
    });
    assert.equal(how, "done");
    assert.deepEqual(played, expected[n], `sentence ${n + 1}: word 0 first (shown rightmost)`);
    assert.deepEqual(marks, [...words.map((w) => w.index), null], `sentence ${n + 1}: each word marked as it plays`);
  }
  // A word whose clip is unavailable (المَكْتُوب before it is voiced, on a device with no Arabic voice) is
  // skipped; the rest of the sentence still plays. A clip cut off by another sound still cancels.
  const last = phraseWords(story[3].text);
  const runWith = async (missing: "unavailable" | "aborted") => {
    const played: string[] = [];
    const how = await playPhrase(last, {
      play: async (key) => {
        played.push(key);
        return key === "story_L1-P_s3_w1" ? missing : "ended";
      },
      pause: async () => {},
      alive: () => true,
      onWord: () => {},
    });
    return { played, how };
  };
  assert.deepEqual(await runWith("unavailable"), { played: expected[3], how: "done" });
  assert.deepEqual(await runWith("aborted"), { played: expected[3].slice(0, 2), how: "cancelled" });
  // هٰذَا leads sentence 2: logical order هٰذَا → البَاب → مَفْتُوح.
  assert.deepEqual(phraseWords(story[1].text).map((w) => w.token), [GLUE_WORDS.hatha.text, "البَاب", WORDS.maftuh.voweled]);
  const storyClips = AUDIO_CLIPS.filter((c) => c.key.startsWith("story_"));
  assert.deepEqual(storyClips.map((c) => [c.key, c.text]), [["story_L1-P_s3_w1", "المَكْتُوب"]]);
  assert.deepEqual([...CLIPS_AWAITING_VOICE], [], "voiced in the v7 audio pass");
  assert.equal(AUDIO_CLIPS.length, 145, "the story clip and the article clip (al) since v7, the two L2-1 ear-contrast clips (now the أَلَم / عَلَم pair) since §12N, the joined wa_al_katib since v9, the L2-3 ذَلَّ / ظَلَّ pair since §12P, the L2-4 النَّاظِر blend (al_nazir) since §12Q, then Chapter 3's 46 (§12U) and L3-4's حَال / خَال pair (QA-56)");
});

test("Shape-shifter spotlights: ك and م show the isolated letter and a different joined start shape (ZWJ only)", () => {
  for (const [lessonId, letter] of [["L1-1", "ك"], ["L1-2", "م"]] as const) {
    const step = buildLessonPlan(lessonId).steps.find((s) => s.kind === "letter_spot" && s.spotlight === letter);
    assert.ok(step?.kind === "letter_spot", `${lessonId} spotlight ${letter}`);
    const start = letterForms(letter).start;
    assert.notEqual(start, letter);
    assert.equal(formBaseLetters(start), letter);
    if (step?.kind === "letter_spot") {
      assert.deepEqual(step.targets, [0], "tap the letter at the start of the word");
      assert.ok(step.copy?.prompt, "spotlight prompt");
      // Both lessons give one line that names the letter and asks for the tap: no separate intro.
      assert.ok(!step.copy.intro, "one line, no separate intro");
    }
  }
});

test("Copy: every compiled step's text comes from the shared templates or its manifest", () => {
  const templates = new Set<string>([...Object.values(PROMPT_TEMPLATES)]);
  const manifestText = new Set<string>(
    LESSON_IDS.flatMap((id) => LESSON_MANIFESTS[id].steps.flatMap((s) => [s.note, s.prompt, s.hint, s.onCorrect, s.reveal, s.footnote].filter((x): x is string => Boolean(x)))),
  );
  for (const id of LESSON_IDS) {
    for (const step of buildLessonPlan(id).steps) {
      if (!("copy" in step) || !step.copy || typeof step.copy === "string") continue;
      for (const line of Object.values(step.copy) as string[]) {
        const fromTemplate = [...templates].some((t) => new RegExp(`^${t.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\\?\{\\?\{\w+\\?\}\\?\}/g, ".+")}$`).test(line));
        assert.ok(fromTemplate || manifestText.has(line), `${step.id}: "${line}"`);
      }
    }
  }
});

test("Lesson ID migration: old Chapter 1 saves map by what was finished; current saves are idempotent", () => {
  assert.equal(CURRICULUM_VERSION, 2);
  assert.deepEqual(normalizeLessonIds(["L1-1a"], 1), []);
  assert.deepEqual(normalizeLessonIds(["L1-1a", "L1-1b", "L1-1c"], 1), ["L1-1"]);
  assert.deepEqual(normalizeLessonIds(["L1-1a", "L1-1b", "L1-1c", "L1-2"], 1), ["L1-1", "L1-2"]);
  assert.deepEqual(normalizeLessonIds(["L1-1a", "L1-1b", "L1-1c", "L1-2", "L1-3"], 1), ["L1-1", "L1-2"]);
  assert.deepEqual(normalizeLessonIds(["L1-1a", "L1-1b", "L1-1c", "L1-2", "L1-3", "L1-4", "L1-P", "L2-1"], 1), ["L1-1", "L1-2", "L1-3", "L1-P", "L2-1"]);
  assert.deepEqual(normalizeLessonIds(["L1-1"], 1), ["L1-1"], "v1 single L1-1 node");
  assert.deepEqual(normalizeLessonIds(["L1-1", "L1-2", "L1-3"], 2), ["L1-1", "L1-2", "L1-3"], "current saves keep their IDs");
  assert.deepEqual(normalizeLessonIds(["L1-4", "bogus"], 2), [], "unknown IDs drop");
});

test("Saves: the retired intro flag is dropped; autoPlayDrills defaults off and round-trips", () => {
  const old = normalizeState({ completedLessonIds: ["L1-1a", "L1-1b", "L1-1c", "L1-2", "L1-3"], unlockedWords: {}, milestone: 1, hasSeenIntro: true });
  assert.ok(!("hasSeenIntro" in old), "v0.1.7 intro flag dropped");
  assert.equal(old.curriculumVersion, CURRICULUM_VERSION);
  assert.deepEqual(old.completedLessonIds, ["L1-1", "L1-2"]);
  assert.deepEqual(normalizeState(old).completedLessonIds, ["L1-1", "L1-2"], "idempotent");
  const fresh = normalizeState({ hasSeenIntro: false });
  assert.equal(fresh.autoPlayDrills, false);
  assert.ok(!("hasSeenIntro" in fresh));
  assert.equal(normalizeState({ ...fresh, autoPlayDrills: true }).autoPlayDrills, true);
  assert.equal(createInitialState().autoPlayDrills, false);
});

test("Replay Mode: a completed lesson starts on step 0 with Back / Next unlocked, grades nothing and saves nothing", () => {
  const steps = buildLessonPlan("L1-1").steps;
  type O = { correct: boolean };
  const wrong: O = { correct: false };
  const firstGraded = steps.findIndex(isGradedStep);

  // First run: no Next; Back from the second step on; a missed graded step is re-queued once and graded once.
  let first: StepQueueState<O> = createStepQueue<O>(steps);
  assert.ok(!queueCanGoNext(first) && !queueCanGoBack(first) && queueCommitsProgress(first));
  for (let i = 0; i < firstGraded; i += 1) first = queueComplete(first, null);
  first = queueComplete(first, wrong);
  assert.equal(first.items.length, steps.length + 1, "the miss is re-queued at the end");
  assert.deepEqual([...first.firstOutcomes.keys()], [steps[firstGraded].id]);
  assert.equal(queueNext(first), first, "Next is replay-only");

  // Replay: starts on the first step, Next on EVERY step (the last one reads “Finish”), Back on every step but the first.
  let q: StepQueueState<O> = createStepQueue<O>(steps, { replay: true });
  assert.equal(q.index, 0);
  assert.equal(queueCurrent(q)?.step.id, steps[0].id);
  assert.ok(!queueCanGoBack(q) && queueCanGoNext(q) && !queueOnLastStep(q));
  for (let i = 1; i < steps.length; i += 1) {
    q = queueNext(q);
    assert.equal(q.index, i);
    assert.ok(queueCanGoBack(q), `Back on step ${i}`);
    assert.ok(queueCanGoNext(q), `Next stays enabled on step ${i}`);
    assert.equal(queueOnLastStep(q), i === steps.length - 1, `“Finish” only on the final slide (step ${i})`);
  }
  for (let i = steps.length - 1; i > 0; i -= 1) q = queueBack(q);
  assert.equal(q.index, 0, "Back walks all the way to the first step");
  assert.equal(queueBack(q), q);
  // Exercises stay playable, but a replay answer is never graded or re-queued.
  for (let i = 0; i < firstGraded; i += 1) q = queueComplete(q, null);
  q = queueComplete(q, wrong);
  assert.equal(q.items.length, steps.length, "nothing re-queued");
  assert.equal(q.firstOutcomes.size, 0, "nothing graded");
  while (!queueDone(q)) q = queueComplete(q, { correct: true });
  assert.equal(q.firstOutcomes.size, 0);
  assert.ok(!queueCommitsProgress(q), "a replay commits nothing");

  // Finish: Next from step 0 through the final slide reaches the completion screen without solving anything.
  let skim: StepQueueState<O> = createStepQueue<O>(steps, { replay: true });
  for (let i = 0; i < steps.length; i += 1) {
    assert.ok(!queueDone(skim) && queueCanGoNext(skim), `Next on slide ${i}`);
    skim = queueNext(skim);
  }
  assert.ok(queueDone(skim), "Finish on the final slide ends the replay (the runner shows the completion screen)");
  assert.equal(queueCurrent(skim), null);
  assert.ok(!queueCanGoNext(skim) && !queueCanGoBack(skim), "nothing to move to once finished");
  assert.equal(queueNext(skim), skim);
  assert.equal(skim.firstOutcomes.size, 0, "no exercise was answered or graded");
  assert.ok(!queueCommitsProgress(skim), "finishing a replay commits nothing");
  // A first run never gets Next, so it can't skip to the end.
  let fresh: StepQueueState<O> = createStepQueue<O>(steps);
  for (let i = 0; i < steps.length; i += 1) fresh = queueNext(fresh);
  assert.equal(fresh.index, 0, "first run: Next is a no-op");

  // Zero FSRS mutation: committing a replay would change the save (Ink, review log), so the runner never does.
  const done = must(completeLesson(createInitialState(), "L1-1", T0, { bab: CLEAN, kitab: CLEAN, kataba: CLEAN }));
  const later = T0 + 3 * 24 * 3600 * 1000;
  assert.notDeepEqual(must(completeLesson(done, "L1-1", later, { bab: CLEAN })), done, "the guard matters");
  const afterReplay = queueCommitsProgress(q) ? must(completeLesson(done, "L1-1", later, {})) : done;
  assert.deepEqual(afterReplay, done, "word schedules, Ink and completion are untouched");
  // The runner only reaches completeLesson outside a replay, and re-keys the route on every visit.
  const runner = readFileSync(new URL("../src/components/lesson/LessonRunner.tsx", import.meta.url), "utf8");
  // A Dev Mode preview takes the same early return: it never completes, unlocks or reviews anything.
  const guard = runner.indexOf("if (start.isReplay || devPreview)");
  assert.ok(guard > 0 && guard < runner.indexOf("store.completeLesson("), "replay and dev preview return before completeLesson");
  assert.match(runner, /useStepQueue\(start\.plan\.steps, \{ replay: start\.isReplay \|\| devPreview \}\)/, "a dev preview is ungraded, like a replay");
  assert.match(readFileSync(new URL("../src/components/lesson/LessonRoute.tsx", import.meta.url), "utf8"), /<LessonRunner key=\{`\$\{visit\}:/);
});

test("Root popovers ({root:id}): letters, core meaning and only the words taught so far (minus the drill's own)", () => {
  const [part] = resolveCopy("{root:ktb}");
  assert.deepEqual(part, { text: ROOTS.ktb.letters.join("-"), lang: "ar", rootRef: "ktb" });
  assert.deepEqual(rootTokens("With {root:ktb} and {root:fth}, not {root} or {root|roots}."), ["ktb", "fth"]);
  assert.deepEqual(rootTokenErrors("{root:ktb} {root:k-t-b}", (id) => id in ROOT_ENTITIES), ["unknown root in {root:k-t-b}"]);
  assert.throws(() => resolveCopy("{root:xyz}"), /unknown root/);
  assert.equal(copyText("With {root:ktb}, that"), `With ${ROOTS.ktb.letters.join("-")}, that`);
  const ktb = rootRefInfo("ktb");
  assert.deepEqual([ktb.letters, ktb.latin, ktb.coreMeaning], [ROOTS.ktb.letters.join("-"), "K-T-B", ROOTS.ktb.core.toLowerCase()]);
  assert.deepEqual(ktb.wordIds, ["kataba", "kitab", "katib", "maktab", "maktub"], "outside a lesson: the root's home family (Chapter 3's مَكْتَبَة / كَاتِبَة never show there)");
  // In a lesson, the row lists what the Teacher has taught before the step, never the drill's target.
  const scoped = (lessonId: LessonId, find: (s: LessonStep) => boolean, rootId: "ktb" | "fth") => {
    const plan = buildLessonPlan(lessonId).steps;
    const i = plan.findIndex(find);
    assert.ok(i >= 0);
    return rootRefInfo(rootId, { known: wordsTaughtBefore(lessonId, plan, i), hidden: stepDrillWords(plan[i]) }).wordIds;
  };
  assert.deepEqual(scoped("L1-2", (s) => s.kind === "story", "ktb"), ["kataba", "kitab"], "L1-2 preview: the L1-1 words");
  // The preview tiles introduce L1-2's three words, so by beat 5 مَكْتُوب is met; مَكْتَب, being spelled, is hidden.
  assert.deepEqual(scoped("L1-2", (s) => s.kind === "word_build" && s.wordId === "maktab", "ktb"), ["kataba", "kitab", "katib", "maktub"], "spelling مَكْتَب: not in its own popover");
  const miftah = scoped("L1-3", (s) => s.kind === "word_build" && s.wordId === "miftah", "fth");
  assert.ok(!miftah.includes("miftah") && miftah.includes("fataha") && miftah.includes("fatih"), miftah.join());
  // The pattern copy names its roots by their letters, as popovers.
  assert.deepEqual(rootTokens(LESSON_MANIFESTS["L1-3"].steps[7].note ?? ""), ["fth"]);
});

test("Validator guardrails: leaked game terms, bracketed English glosses after Arabic, roots named by meaning", () => {
  assert.deepEqual(gameTermErrors("Glazed to 1★ and planted in your Root Garden. +10 Ink. Crack a Vault, forge a tile."), [
    'game term "Glazed"',
    'game term "planted"',
    'game term "Garden"',
    'game term "Ink"',
    'game term "Vault"',
    'game term "forge"',
  ]);
  assert.deepEqual(gameTermErrors("Think, link, blink and thinking are fine; so is a planter."), []);
  assert.equal(parentheticalGlossErrors("Spell {word:katib} (writer) from right to left.").length, 1);
  assert.equal(parentheticalGlossErrors("Look at {wordref:katib} (writer).").length, 1);
  assert.equal(parentheticalGlossErrors("Tap the {kaf} ({start:kaf}) at the start of {word:kataba} (he wrote).").length, 1);
  for (const ok of [
    "Spell {word:katib} from right to left.",
    "Adding {cluster:maktab:0} ('ma-') to the front of a {root} often names a place.",
    "This is {letter:kaf} (k).",
    "A {fatha} ({vowel:fatha}) is a short 'a'.",
    "Like a written book ({word:maktub}).",
    "With {root:fth}, the tool for opening is {word:miftah}—a key.",
  ])
    assert.deepEqual(parentheticalGlossErrors(ok), [], ok);
  assert.equal(gerundRootErrors("So the writing root gives you {word:maktab}.").length, 1);
  assert.equal(gerundRootErrors("The opening roots repeat.").length, 1);
  assert.deepEqual(gerundRootErrors("Tap the three {root} letters. The {root:ktb} {root} you already know."), []);
  // The live L1-1 to L1-3 manifests are clean.
  for (const id of ["L1-1", "L1-2", "L1-3"] as const) {
    for (const spec of LESSON_MANIFESTS[id].steps) {
      const s = spec as unknown as Record<string, unknown>;
      for (const line of ["note", "prompt", "hint", "onCorrect", "reveal"].map((k) => s[k]).filter((v): v is string => typeof v === "string")) {
        assert.deepEqual([...gameTermErrors(line), ...gerundRootErrors(line), ...parentheticalGlossErrors(line)], [], `${id}: ${line}`);
      }
    }
  }
});

test("validate-content: zero errors and zero warnings", () => {
  const { errors, warnings } = validateContent();
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
});

test("Pacing: no lesson runs the same graded mechanic more than 2 steps in a row", () => {
  for (const lesson of LESSONS) {
    const graded = buildLessonPlan(lesson.id).steps.filter(isGradedStep);
    let run = 1;
    for (let i = 1; i < graded.length; i += 1) {
      run = graded[i].kind === graded[i - 1].kind ? run + 1 : 1;
      assert.ok(run <= MAX_SAME_MECHANIC_RUN, `${lesson.id}: ${run}× ${graded[i].kind} in a row`);
    }
  }
});

test("Dot-Placer ت: “two dots above” is an explicit option and the correct answer", () => {
  const step = buildLessonPlan("L1-1").steps.find((s) => s.kind === "dot_placer" && s.letter === "ت");
  assert.ok(step && step.kind === "dot_placer");
  if (step?.kind !== "dot_placer") return;
  assert.deepEqual(step.options[step.correctIndex], { zone: "above", count: 2 });
  assert.equal(copyText(step.copy?.prompt ?? ""), "Now place the dots to make tāʼ (ت).");
  assert.equal(step.options.filter((o) => o.zone === "above" && o.count === 2).length, 1, "exactly one “2 above” tile");
  // Every family member is reachable as its own option.
  for (const f of DOT_FAMILIES) for (const m of f.members) assert.ok(DOT_OPTIONS.some((o) => o.zone === m.zone && o.count === m.count), m.letter);
});

test("Curriculum audit: every exercise item has valid options, one unambiguous answer and distinct distractors", () => {
  let items = 0;
  const plans = [
    ...LESSON_IDS.map((id) => buildLessonPlan(id).steps),
    ...WORD_IDS.flatMap((id) => [2, 3].map((star) => buildReviewSteps([id], () => star as 2 | 3, "audit"))),
    ...(["maktub", "miftah", "maftuh", "malam", "malum"] as const).map((id) => buildCraftSteps(id, LESSON_IDS.slice(0, 3) as LessonId[])),
    ...WORD_IDS.flatMap((id) => ([2, 3] as const).map((star) => buildMasteryTestSteps(id, star, WORD_IDS))),
  ];
  for (const steps of plans) {
    for (const step of steps) {
      if (!("options" in step) || !("correctIndex" in step)) continue;
      items += 1;
      // A guess / decode with English choices answers from those (its word options are empty).
      const english = (step.kind === "guess" || step.kind === "decode") && step.choices ? step.choices : null;
      const opts = (english ?? step.options) as readonly unknown[];
      const keyOf = (o: unknown) => JSON.stringify(o);
      assert.ok(opts.length >= 2, `${step.id}: ${opts.length} options`);
      assert.ok(step.correctIndex >= 0 && step.correctIndex < opts.length, `${step.id}: answer index`);
      assert.equal(new Set(opts.map(keyOf)).size, opts.length, `${step.id}: duplicate option`);
      if (step.kind === "phrase_fill") {
        const unvoweled = opts.map((o) => stripHarakat(o as string));
        assert.equal(new Set(unvoweled).size, opts.length, `${step.id}: two options read the same unvoweled`);
      }
      if (!english && (step.kind === "blind_audio" || step.kind === "deduce" || step.kind === "read_meaning" || step.kind === "decode" || step.kind === "meaning_pick" || step.kind === "listen_contrast")) {
        const glosses = (opts as WordId[]).map((id) => WORDS[id].english);
        assert.equal(new Set(glosses).size, opts.length, `${step.id}: duplicate meaning`);
      }
      if (step.kind === "cousin") {
        const set = COUSIN_FOIL_SETS.find((c) => c.id === step.setId)!;
        const answers = (opts as CousinOption[]).filter((o) => o.kind === "word" && WORDS[o.id].rootId === set.rootId);
        assert.equal(answers.length, 1, `${step.id}: exactly one option shares the root`);
      }
    }
  }
  for (const id of LESSON_IDS) {
    for (const step of buildLessonPlan(id).steps) {
      if (step.kind !== "payoff_run") continue;
      for (const round of step.rounds) {
        items += 1;
        assert.equal(round.options[round.correctIndex], round.wordId, step.id);
        assert.equal(new Set(round.options).size, round.options.length, step.id);
      }
    }
  }
  assert.ok(items > 150, `audited ${items} items`);
});

test("PhraseFill الـ alignment: options always share the answer's الـ status (so الـ[___] stays grammatical)", () => {
  for (const id of WORD_IDS) {
    for (const star of [1, 2, 3] as const) {
      const step = buildReviewSteps([id], () => star, "article")[0];
      const fill = star === 1 ? buildLessonPlan(WORDS[id].lessonId).steps.find((s) => s.kind === "phrase_fill" && s.wordId === id) ?? step : step;
      if (fill.kind !== "phrase_fill") continue;
      const answer = fill.options[fill.correctIndex];
      assert.ok(fill.options.length >= 3, `${id} ${star}★: ${fill.options.length} options`);
      for (const o of fill.options) assert.equal(hasDefiniteArticle(o), hasDefiniteArticle(answer), `${id} ${star}★: ${o} vs ${answer}`);
    }
  }
  assert.deepEqual(splitDefiniteArticle("الكَاتِب"), { article: "ال", stem: "كَاتِب" });
  assert.equal(DEFINITE_BLANK_PREFIX, "الـ");
});

test("Sun letter: L2-4 teaches that ل blends into ن (النَّاظِر) before any step that shows or plays it", () => {
  const steps = buildLessonPlan("L2-4").steps;
  const note = steps.findIndex((s) => s.kind === "teach" && s.card.topic === "sun_letter");
  const firstUse = steps.findIndex(
    (s) => s.kind === "article_contrast" || (s.kind === "root_spotter" && s.text !== undefined) || (s.kind === "phrase_fill" && sunLetterToken(s.wordId) >= 0),
  );
  assert.ok(note >= 0 && firstUse > note, `note ${note}, first use ${firstUse}`);
  assert.ok(isSunLetterArticle(splitArabicTokens(WORDS.nazir.phraseVoweled)[0]));
  assert.ok(!isSunLetterArticle("الكَاتِب"));
});

test("3-form strips: Start / Middle / End built only with the zero-width joiner (no added letters)", () => {
  for (const letter of ["ك", "ع", "ه", "ب"]) {
    const f = letterForms(letter);
    for (const form of [f.start, f.middle, f.end]) assert.equal(formBaseLetters(form), letter, `${letter}: ${[...form].map((c) => c.codePointAt(0)!.toString(16))}`);
  }
  assert.equal(letterForms("ا").start, "ا", "non-connectors have no distinct start form");
  for (const [letter, note] of Object.entries(LETTER_NOTES)) assert.ok(/^[a-z]+(?:_[a-z]+)?$/.test(note.audioId), `${letter} audio id`);
});

test("Mastery Test steps: 2★ partial / 3★ unvoweled phrase fill + read-for-meaning, both in context", () => {
  const [fill, read] = buildMasteryTestSteps("katib", 2, WORD_IDS);
  assert.ok(fill.kind === "phrase_fill" && fill.star === 2 && fill.tokens.join(" ") === WORDS.katib.phrasePartial);
  assert.ok(read.kind === "read_meaning" && read.options[read.correctIndex] === "katib");
  const [fill3] = buildMasteryTestSteps("katib", 3, WORD_IDS);
  assert.ok(fill3.kind === "phrase_fill" && fill3.tokens.join(" ") === WORDS.katib.phraseUnvoweled);
});

test("Teach → Touch → Build: across the whole path, no step needs a concept that wasn't taught first", () => {
  const known = new Set<string>();
  for (const lessonId of LESSON_IDS) {
    for (const step of buildLessonPlan(lessonId).steps) {
      for (const need of stepConcepts(step).requires) assert.ok(known.has(need), `${lessonId} ${step.id} needs untaught ${need}`);
      for (const c of stepConcepts(step).teaches) known.add(c);
    }
  }
  for (const l of LESSONS) for (const letter of l.focusLetters ?? []) assert.ok(known.has(`letter:${letter}`), `${l.id} focus ${letter} taught`);
  for (const letter of NON_CONNECTORS) if (known.has(`letter:${letter}`)) assert.ok(known.has(`join:${letter}`), `joining rule for ${letter} taught`);
});

test("Early Craft is teach-first too: missing letters / vowels / shape are taught before the Forge", () => {
  const cases: Array<[Parameters<typeof buildCraftSteps>[0], LessonId[]]> = [
    ["maktub", ["L1-1"]],
    ["malam", [...CH1, "L2-1"]],
    ["malum", [...CH1, "L2-1"]],
  ];
  for (const [wordId, done] of cases) {
    const known = new Set<string>();
    for (const l of done) for (const step of buildLessonPlan(l).steps) for (const c of stepConcepts(step).teaches) known.add(c);
    const steps = buildCraftSteps(wordId, done);
    assert.ok(steps.some((s) => s.kind === "morph_craft") && steps.at(-1)?.kind === "phrase_fill", wordId);
    for (const step of steps) {
      for (const need of stepConcepts(step).requires) assert.ok(known.has(need), `craft ${wordId}: ${step.id} needs untaught ${need}`);
      for (const c of stepConcepts(step).teaches) known.add(c);
    }
  }
  assert.ok(buildCraftSteps("maktub", ["L1-1"]).some((s) => s.kind === "teach" && s.card.topic === "pattern"), "maktub before L1-2 teaches مَفْعُول");
});

test("Dot-Placer: the target letter sits at its position, belongs to a dot family, and the answer is its dot placement", () => {
  let seen = 0;
  for (const lessonId of LESSON_IDS) {
    for (const step of buildLessonPlan(lessonId).steps) {
      if (step.kind !== "dot_placer") continue;
      seen += 1;
      assert.equal(baseLetters(step.wordId)[step.position], step.letter, step.id);
      const family = DOT_FAMILIES.find((f) => f.id === step.familyId)!;
      const member = family.members.find((m) => m.letter === step.letter)!;
      assert.ok(member, `${step.id}: letter in family`);
      assert.ok(sameDots(DOT_OPTIONS[step.correctIndex], member), `${step.id}: answer = ${member.zone} ${member.count}`);
    }
  }
  assert.ok(seen >= 2, `dot-placers in L1-1 (saw ${seen}); the L2-3 blueprint (§12P) dropped its ح review`);
});

test("Word Builder tiles are a scrambled permutation of the word's own letter clusters (or, bare, its letters); Forge tray = 3 root letters + look-alikes", () => {
  for (const lessonId of LESSON_IDS) {
    for (const step of buildLessonPlan(lessonId).steps) {
      if (step.kind === "word_build") {
        const clusters = step.bare ? baseLetters(step.wordId) : segmentLetters(WORDS[step.wordId].voweled);
        assert.deepEqual([...step.tiles].sort(), [...clusters].sort(), step.id);
        assert.notDeepEqual([...step.tiles], clusters, `${step.id}: tray is not pre-solved`);
      }
      if (step.kind === "morph_craft") {
        const root = ROOTS[WORDS[step.wordId].rootId!].letters;
        for (const l of root) assert.equal(step.tray.filter((t) => t === l).length, 1, `${step.id}: one ${l}`);
        assert.ok(step.tray.length > 3 && step.tray.length <= 5, `${step.id}: has look-alikes`);
      }
    }
  }
});

test("Lesson blind-audio foils come from words the learner already knows", () => {
  for (const lessonId of LESSON_IDS) {
    const index = LESSON_IDS.indexOf(lessonId);
    const known = new Set(LESSONS.slice(0, index + 1).flatMap((l) => l.wordIds));
    for (const step of buildLessonPlan(lessonId).steps) {
      const options = step.kind === "blind_audio" || step.kind === "listen_contrast" || step.kind === "meaning_pick" ? step.options : step.kind === "payoff_run" ? step.rounds.flatMap((r) => r.options) : [];
      for (const id of options) assert.ok(known.has(id), `${lessonId}: foil ${id} is not known yet`);
    }
  }
});

test("join_or_break: answers follow the non-connector rule (ا د ذ ر ز و)", () => {
  for (const lessonId of LESSON_IDS) {
    for (const step of buildLessonPlan(lessonId).steps) {
      if (step.kind !== "join_or_break") continue;
      assert.equal(step.joins, !isNonConnector(step.letters[0]));
      assert.equal(step.correctIndex, step.joins ? 0 : 1);
      assert.ok(letterPairs(step.wordId).some((p) => p.position === step.position && p.letters.join("") === step.letters.join("")));
    }
  }
});

test("standard lessons: 5-beat loop once — build each Foundational word, forge each derived word, phrase + blind audio each word", () => {
  for (const lesson of LESSONS.filter((l) => l.kind === "standard")) {
    const steps = buildLessonPlan(lesson.id).steps;
    for (const id of lesson.wordIds) {
      const made = steps.filter((s) => (s.kind === "word_build" || s.kind === "morph_craft") && s.wordId === id);
      assert.equal(made.length, 1, `${lesson.id} build/forge ${id}`);
      assert.equal(made[0].kind, WORDS[id].pattern ? "morph_craft" : "word_build", `${lesson.id} ${id} uses the right builder`);
      assert.equal(steps.filter((s) => s.kind === "phrase_fill" && s.wordId === id).length, 1, `${lesson.id} phrase ${id}`);
      assert.equal(steps.filter((s) => s.kind === "blind_audio" && s.wordId === id).length, 1, `${lesson.id} blind ${id}`);
    }
    const lastMake = Math.max(...steps.map((s, i) => (s.kind === "word_build" || s.kind === "morph_craft" ? i : -1)));
    const firstPhrase = steps.findIndex((s) => s.kind === "phrase_fill");
    assert.ok(lastMake < firstPhrase, `${lesson.id}: Beats 1–2 cycle across all words before Beats 3–5`);
  }
});

test("Featured exercises: ear contrast in L2-1, the middle ـعـ in L2-2, root spotting in L1-2/L1-3/L2-2", () => {
  const kinds = (id: LessonId) => buildLessonPlan(id).steps.map((s) => s.kind);
  // Since §12N, L2-1 contrasts ع with a plain أَ on its letter card instead of running Acoustic Duel 2.
  assert.ok(buildLessonPlan("L2-1").steps.some((s) => s.kind === "teach" && s.card.topic === "letters" && s.card.contrast === "ayn"));
  // The L2-2 blueprint (§12O) drops its cousin checks for the middle ـعـ (a letters-in-their-joined-shape spot).
  assert.equal(buildLessonPlan("L2-2").steps.filter((s) => s.kind === "cousin").length, 0);
  assert.ok(buildLessonPlan("L2-2").steps.some((s) => s.kind === "letter_spot" && s.joined === true));
  const spot = (id: LessonId) => buildLessonPlan(id).steps.find((s) => s.kind === "root_spotter");
  assert.equal(spot("L1-2")?.kind === "root_spotter" && spot("L1-2")?.wordId, "maktub");
  assert.equal(spot("L1-3")?.kind === "root_spotter" && spot("L1-3")?.wordId, "maftuh");
  assert.equal(spot("L2-2")?.kind === "root_spotter" && spot("L2-2")?.wordId, "malum");
  assert.ok(kinds("L2-3").includes("letter_spot") && kinds("L2-3").includes("decode") && kinds("L2-3").includes("root_spotter"));
  // The L2-4 blueprint (§12Q) swaps its join check for the article blend: hear نَاظِر vs. النَّاظِر, then spot the root in النَّاظِر.
  assert.ok(kinds("L2-4").includes("article_contrast") && kinds("L2-4").includes("root_spotter"));
});

test("cousin sets: true cousin shares the anchor's root; impostors never do", () => {
  assert.deepEqual(
    COUSIN_FOIL_SETS.map((c) => c.id),
    ["L1-3-ktb", "L2-2-alm-1", "L2-2-alm-2"],
  );
  for (const set of COUSIN_FOIL_SETS) {
    assert.equal(WORDS[set.anchorId].rootId, set.rootId);
    assert.equal(WORDS[set.trueCousinId].rootId, set.rootId);
    assert.notEqual(set.anchorId, set.trueCousinId);
    for (const [i, imp] of set.impostors.entries()) {
      const root = imp.kind === "word" ? WORDS[imp.id].rootId : null;
      assert.notEqual(root, set.rootId, `${set.id}: impostor ${imp.id} shares the root`);
      if (set.impostorReasons[i] === "glue_no_root") assert.equal(imp.kind, "glue");
      if (set.impostorReasons[i] === "shared_shape") assert.ok(imp.kind === "word" && WORDS[imp.id].pattern !== undefined);
    }
  }
  const ala = COUSIN_FOIL_SETS[2].impostors[0];
  assert.ok(ala.kind === "glue" && GLUE_WORDS[ala.id].text === "عَلَى");
});

test("cousin steps: options = true cousin + 2 impostors, answer is the true cousin", () => {
  for (const id of ["L1-3", "L2-2"] as LessonId[]) {
    for (const step of buildLessonPlan(id).steps) {
      if (step.kind !== "cousin") continue;
      const set = COUSIN_FOIL_SETS.find((c) => c.id === step.setId)!;
      assert.equal(step.options.length, 3);
      assert.deepEqual(step.options[step.correctIndex], { kind: "word", id: set.trueCousinId });
      assert.equal(step.anchorId, set.anchorId);
    }
  }
});

test("duels play one side of a vetted minimal pair", () => {
  for (const step of LESSON_IDS.flatMap((id) => buildLessonPlan(id).steps)) {
    if (step.kind !== "acoustic_duel") continue;
    assert.deepEqual([...step.options], [...ACOUSTIC_DUELS[step.duelId].pairs[step.pair]]);
    assert.equal(step.correctIndex, step.playSide);
  }
});

test("passages: L1-P and L2-P read their owner-vetted stories; both old passage texts and their clips stay", () => {
  const l1 = buildLessonPlan("L1-P").steps;
  const l2 = buildLessonPlan("L2-P").steps;
  for (const steps of [l1, l2]) assert.equal(steps.filter((s) => s.kind === "passage" || s.kind === "comprehension" || s.kind === "phrase_fill").length, 0);
  assert.equal(LESSONS.find((l) => l.id === "L1-P")!.passage!.text, "هٰذَا بَاب المَكْتَب. الكَاتِب فِي المَكْتَب. الكِتَاب عَلَى المَكْتَب.", "the L1-P passage text (and so its clip keys) is unchanged");
  assert.equal(LESSONS.find((l) => l.id === "L2-P")!.passage!.text, "هٰذَا مِفْتَاح البَاب. فَتَحَ الفَاتِح البَاب وَ الكِتَاب مَفْتُوح. العَالِم فِي المَعْلَم وَ الكِتَاب مَحْفُوظ.", "the L2-P passage text (and so its clip keys) is unchanged");
  for (const key of ["passage_L1-P", "passage_L1-P_s0", "passage_L1-P_s1", "passage_L1-P_s2", "passage_L1-P_s0_w2", "passage_L1-P_s1_w0", "passage_L1-P_s2_w0"]) assert.ok(AUDIO_CLIPS.some((c) => c.key === key), key);
  for (const key of ["passage_L2-P", "passage_L2-P_s0_w2", "passage_L2-P_s1_w1", "passage_L2-P_s2_w0", "passage_L2-P_s2_w2"]) assert.ok(AUDIO_CLIPS.some((c) => c.key === key), key);
});

test("/learn summaries: plain teaching copy, no game terms; L2-3 names ẓāʼ and the root about guarding", () => {
  for (const l of LESSONS) {
    assert.deepEqual(gameTermErrors(l.summary), [], `${l.id}: ${l.summary}`);
    assert.ok(!/\b(wards?|charms?|streaks?|glaze)\b/i.test(l.summary), `${l.id}: ${l.summary}`);
  }
  const l23 = LESSONS.find((l) => l.id === "L2-3")!;
  assert.equal(l23.summary, "Build words for guarding, a guardian, and something protected.");
  assert.deepEqual([l23.focusLetters, l23.rootFocus, l23.wordIds], [["ظ"], "hfz", ["hafiza", "hafiz", "mahfuz"]]);
});

test("completeLesson: attempts on earlier, already-unlocked words are reviewed (L1-P's payoff); locked words stay locked", () => {
  let st = createInitialState();
  for (const id of ["L1-1", "L1-2", "L1-3"] as LessonId[]) st = must(completeLesson(st, id, T0));
  const before = st.unlockedWords.kitab!;
  const later = T0 + 3 * 86_400_000;
  const next = must(completeLesson(st, "L1-P", later, { kitab: CLEAN, miftah: { ...CLEAN, correct: false }, hafiz: CLEAN }));
  assert.ok(next.unlockedWords.kitab!.fsrsCard.reps > before.fsrsCard.reps, "kitab was reviewed");
  assert.equal(next.unlockedWords.kitab!.cleanReviews, before.cleanReviews + 1, "a clean attempt counts toward 2★");
  assert.ok(next.unlockedWords.miftah!.fsrsCard.reps > st.unlockedWords.miftah!.fsrsCard.reps, "miftah was reviewed");
  assert.equal(next.unlockedWords.miftah!.cleanReviews, st.unlockedWords.miftah!.cleanReviews, "a miss is not clean");
  assert.deepEqual(next.unlockedWords.maktub, st.unlockedWords.maktub, "no attempt → unchanged");
  assert.equal(next.unlockedWords.hafiz, undefined, "a locked word is never unlocked by an attempt");
});

/* ---------- Placement & Review ---------- */

test("placement: 5 audio-to-word taps, 4 options each, from the 5 vetted placement words", () => {
  const steps = buildPlacementSteps();
  assert.deepEqual(
    steps.map((s) => s.wordId),
    [...PLACEMENT_GATE.wordIds],
  );
  for (const s of steps) {
    assert.equal(s.options.length, 4);
    assert.equal(s.options[s.correctIndex], s.wordId);
    for (const o of s.options) assert.ok((PLACEMENT_GATE.wordIds as readonly string[]).includes(o));
  }
});

test("review steps by tier: 1★ blind audio · 2★ partial phrase fill · 3★ unvoweled phrase fill", () => {
  const tiers: Record<string, 1 | 2 | 3> = { katib: 1, maktab: 2, kitab: 3 };
  const steps = buildReviewSteps(["katib", "maktab", "kitab"], (id) => tiers[id], "t");
  assert.deepEqual(
    steps.map((s) => s.kind),
    ["blind_audio", "phrase_fill", "phrase_fill"],
  );
  assert.equal(steps[1].kind === "phrase_fill" && steps[1].star, 2);
  assert.equal(steps[2].kind === "phrase_fill" && steps[2].star, 3);
});

test("seededShuffle is deterministic and a permutation", () => {
  const xs = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(seededShuffle(xs, "a"), seededShuffle(xs, "a"));
  assert.deepEqual([...seededShuffle(xs, "b")].sort(), xs);
});

test("Letter clips send their vetted tts syllable (letter + fatha; alif = آ), never the bare letter", () => {
  const letters = AUDIO_CLIPS.filter((c) => c.kind === "letter");
  assert.equal(letters.length, 20, "15 through Chapter 2, plus Chapter 3's د, س, ة, ج, خ");
  for (const clip of letters) {
    const [letter, note] = Object.entries(LETTER_NOTES).find(([, n]) => `letter_${n.audioId}` === clip.key)!;
    assert.equal(clip.text, note.tts, clip.key);
    assert.ok(letter === "ا" ? clip.text === "آ" : clip.text === `${letter}\u064E`, `${clip.key}: ${clip.text}`);
  }
});

/* ---------- Lesson economy & state ---------- */

function onboarded() {
  let s = createInitialState();
  for (const id of ["L1-1", "L1-2"] as const) s = must(completeLesson(s, id, T0));
  return s;
}

test("full Learn path: sequential, all 36 path words at 1★ (minzar is parked with the Vaults), lesson Ink 25×12 + 40 + 60 + 60 = 460", () => {
  let s = createInitialState();
  for (const id of LESSON_IDS) {
    const attempts = Object.fromEntries(buildLessonPlan(id).steps.flatMap((st) => (st.kind === "blind_audio" ? [[st.wordId, CLEAN]] : [])));
    s = must(completeLesson(s, id, T0, attempts));
  }
  assert.equal(Object.keys(s.unlockedWords).length, 36);
  assert.equal(s.ink, 460);
  assert.ok(Object.values(s.unlockedWords).every((w) => w?.starTier === 1));
  assert.equal(must(completeLesson(s, "L1-1", T0)).ink, 470, "replay pays +10");
});

test("locked lessons are refused (no deep-link bypass)", () => {
  assert.equal(completeLesson(createInitialState(), "L1-3", T0).ok, false);
});

test("payoff miss → first FSRS grade is Again; L1-1 + L1-2 → Milestone 1 with the maktab charm slotted", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", T0, { bab: { correct: false, latencyMs: 4000, hintTaps: 0, audioReplays: 0 } }));
  assert.equal(s.milestone, 0, "M1 waits for the whole first root (L1-2)");
  s = must(completeLesson(s, "L1-2", T0));
  assert.equal(s.milestone, 1);
  assert.deepEqual(s.charms, ["maktab"]);
  assert.ok(s.unlockedWords.bab!.fsrsCard.due < s.unlockedWords.kataba!.fsrsCard.due, "missed word is due sooner");
});

test("placement pass: L1-1 + L1-2 done, 6 words, +60 Ink, 2 charms slotted, Milestone 2, next node L1-3", () => {
  const s = must(passPlacement(createInitialState(), 4, T0));
  assert.deepEqual(s.completedLessonIds, ["L1-1", "L1-2"]);
  assert.equal(Object.keys(s.unlockedWords).length, 6);
  assert.equal(s.ink, 60);
  assert.deepEqual(s.charms, ["maktab", "maktub"]);
  assert.equal(s.milestone, 2);
  assert.equal(passPlacement(createInitialState(), 3, T0).ok, false);
});

test("Quick Review: +30 Ink, 12h 2× boost, clean 2★ phrase fill counts toward 3★", () => {
  let s = onboarded();
  s = { ...s, unlockedWords: { ...s.unlockedWords, katib: { ...s.unlockedWords.katib!, starTier: 2 } } };
  const r = must(completeQuickReview(s, [{ wordId: "katib", attempt: CLEAN, twoStarPhraseFill: true }, { wordId: "bab", attempt: CLEAN }], T0));
  assert.equal(r.ink, s.ink + 30);
  assert.equal(r.boostExpiresAt, T0 + 12 * 3600_000);
  assert.equal(r.unlockedWords.katib!.clean2StarPhraseFills, 1);
  assert.equal(r.unlockedWords.bab!.clean2StarPhraseFills, 0);
  assert.equal(r.unlockedWords.bab!.cleanReviews, 1);
});

test("Mastery Check: a crafted word reached by its lesson logs a review instead of re-unlocking", () => {
  let s = onboarded();
  s = { ...s, unlockedWords: { ...s.unlockedWords, miftah: { ...s.unlockedWords.katib!, source: "craft", cleanReviews: 0 } } };
  const before = s.unlockedWords.miftah!;
  const after = must(completeLesson(s, "L1-3", T0 + 1000, { miftah: CLEAN })).unlockedWords.miftah!;
  assert.equal(after.source, "craft");
  assert.equal(after.cleanReviews, before.cleanReviews + 1);
  assert.equal(Rating.Good, 3);
});

test("Mastery Test (/roots): clean pass promotes one star now; a miss changes nothing; 2★ needs ≥ 1 clean review", () => {
  let s = must(passPlacement(createInitialState(), 5, T0));
  assert.equal(masteryTestTarget(s, "katib"), null, "no clean review yet");
  s = must(recordReview(s, "katib", CLEAN, T0 + 1000));
  assert.equal(masteryTestTarget(s, "katib"), 2);
  assert.equal(passMasteryTest(s, "katib", [CLEAN, { ...CLEAN, hintTaps: 1 }], T0).ok, false, "a hint fails the test");
  const two = must(passMasteryTest(s, "katib", [CLEAN, CLEAN], T0 + 2000));
  assert.equal(two.unlockedWords.katib!.starTier, 2);
  assert.equal(two.milestone, 4, "first 2★ → Milestone 4 (SPEC §4)");
  assert.equal(masteryTestTarget(two, "katib"), 3);
  const three = must(passMasteryTest(two, "katib", [CLEAN, CLEAN], T0 + 3000));
  assert.equal(three.unlockedWords.katib!.starTier, 3);
  assert.equal(masteryTestTarget(three, "katib"), null);
});

/* ---------- v7 audio pass, the al clip, pattern rows, every copy slot ---------- */

test("audio v7: cache-busted URLs, an al clip for الـ, and every clip on disk", () => {
  assert.equal(AUDIO_VERSION, 10, "7 after the pausal re-voice; 8 for the أَلَم / عَلَم pair; 9 for wa_al_katib, the re-cut glue_wa and letter_ayn; 10 for the pausal manzar");
  assert.equal(staticClipUrl("bab"), "/audio/bab.mp3?v=10");
  const al = AUDIO_CLIPS_BY_KEY.get(ARTICLE_AUDIO_KEY);
  assert.deepEqual([ARTICLE_AUDIO_KEY, al?.kind, al?.text], ["al", "article", DEFINITE_PREFIX.tts]);
  assert.equal(contextFor("article")?.previous, TTS_CONTEXT.previous, "voiced like any isolated word");
  const onDisk: string[] = JSON.parse(readFileSync(new URL("../public/audio/index.json", import.meta.url), "utf8"));
  assert.ok(onDisk.includes("al") && onDisk.includes("story_L1-P_s3_w1"));
  assert.deepEqual([...onDisk].sort(), AUDIO_CLIPS.map((c) => c.key).sort(), "every manifest clip is voiced, and nothing else is listed");
  // The Beat 12 الـ tile and the L1-2 glue card both play it.
  for (const file of ["lesson/GuidedSteps.tsx", "lesson/TeachBeat.tsx"]) {
    assert.match(readFileSync(new URL(`../src/components/${file}`, import.meta.url), "utf8"), /playAudio\(ARTICLE_AUDIO_KEY\)/, file);
  }
});

test("TTS text: pausal endings (sukun + full stop) on nouns and الـ forms; verbs and vowel endings untouched; nothing displayed changes", () => {
  const SUKUN = "ْ";
  const sent = (key: string) => ttsText(AUDIO_CLIPS_BY_KEY.get(key)!);
  for (const id of ["bab", "kitab", "katib", "maktab", "maktub", "fatih", "miftah", "maftuh"] as const) assert.equal(sent(id), `${WORDS[id].ttsOverride}${SUKUN}.`, id);
  for (const id of ["kataba", "fataha"] as const) assert.equal(sent(id), `${WORDS[id].ttsOverride}.`, `${id} keeps its final fatha`);
  assert.equal(sent("glue_fi"), `${GLUE_WORDS.fi.text}.`);
  assert.equal(sent("glue_hatha"), `${GLUE_WORDS.hatha.text}.`);
  assert.equal(sent("al"), `${DEFINITE_PREFIX.tts}.`, "أَلْ already ends in a sukun");
  for (const key of ["passage_L2-P_s0_w2", "passage_L1-P_s1_w0", "passage_L1-P_s0_w2", "passage_L1-P_s2_w0", "story_L1-P_s3_w1"]) {
    const clip = AUDIO_CLIPS_BY_KEY.get(key)!;
    assert.ok(clip.text.startsWith("ال"), key);
    assert.equal(sent(key), `${clip.text}${SUKUN}.`, key);
  }
  assert.equal(sent("letter_ba"), `${LETTERS.ba.tts}.`, "letters stay letter + fatha");
  assert.equal(pausalForm(GLUE_WORDS.ala.text), GLUE_WORDS.ala.text);
  assert.equal(pausalForm(GLUE_WORDS.min.text), GLUE_WORDS.min.text);
  // Inside a slice carrier the word has no full stop of its own.
  assert.equal(ttsText(AUDIO_CLIPS_BY_KEY.get("bab")!, { inCarrier: true }), `${WORDS.bab.ttsOverride}${SUKUN}`);
  // The manifest (and so every displayed string) keeps the verbatim vetted text.
  for (const id of WORD_IDS) assert.equal(AUDIO_CLIPS_BY_KEY.get(id)?.text, WORDS[id].ttsOverride);
  const gen = readFileSync(new URL("./generate-audio.ts", import.meta.url), "utf8");
  for (const constant of [/TAIL_PAD_S = 0\.15;/, /FADE_OUT_S = 0\.025;/, /END_SILENCE_S = 0\.1;/, /apad=pad_dur=/]) assert.match(gen, constant);
});

test("L1-P summary: the families follow the pattern rows strictly, one pattern per row, empty slots where a root has no word", () => {
  const beat12 = LESSON_MANIFESTS["L1-P"]!.steps.at(-1)!;
  assert.ok(beat12.kind === "family_compare" && beat12.stack, "the last beat is the root-to-family stack");
  const rowKey = (id: WordId) => WORDS[id].pattern ?? (WORDS[id].role === "verb" ? "verb" : "other");
  assert.deepEqual(
    familyPatternRows(beat12.families).map((r) => [r.key, ...r.cells]),
    [
      ["verb", "kataba", "fataha"],
      ["faail", "katib", "fatih"],
      ["mafool", "maktub", "maftuh"],
      ["mafal", "maktab", null],
      ["mifaal", null, "miftah"],
      ["other", "kitab", null],
    ],
  );
  // مَكْتَب (Place) and مِفْتَاح (Tool) never share a row: every cell belongs to its row's pattern.
  for (const row of familyPatternRows(beat12.families)) for (const id of row.cells) if (id) assert.equal(rowKey(id), row.key, id);
  // L1-3's comparison follows the same rule (its manifest is untouched): مِفْتَاح gets its own Tool row.
  const l13 = LESSON_MANIFESTS["L1-3"]!.steps.find((s) => s.kind === "family_compare");
  assert.ok(l13?.kind === "family_compare");
  assert.deepEqual(
    familyPatternRows(l13.families).map((r) => [r.key, ...r.cells]),
    [
      ["verb", "kataba", "fataha"],
      ["faail", "katib", "fatih"],
      ["mafool", "maktub", "maftuh"],
      ["mifaal", null, "miftah"],
    ],
  );
  // Row labels: the pattern's tag and its cue (copy tokens: the letters the pattern adds).
  const start = (id: WordId) => `${letterClusters(WORDS[id].voweled)[0].text}\u200d`;
  assert.deepEqual(
    (["faail", "mafool", "mafal", "mifaal"] as const).map((p) => [PATTERN_ENTITIES[p].tagLabel, copyText(PATTERN_ENTITIES[p].rowCue)]),
    [
      ["Person", `${LETTERS.alif.glyph} after the 1st root letter`],
      ["Already done", `${start("maktub")} + ${LETTERS.waw.glyph}`],
      ["Place", start("maktab")],
      ["Tool", `${start("miftah")} + ${LETTERS.alif.glyph}`],
    ],
  );
  assert.deepEqual(beat12.extras, { words: ["bab"], article: true, glue: ["fi", "hatha"] });
});

test("every copy slot: L1-P names its words with popovers, and the validator walks every string in a step", () => {
  const manifest = JSON.stringify(LESSON_MANIFESTS["L1-P"]);
  assert.ok(!manifest.includes("{word:"), "L1-P names every word with a {wordref:id} popover");
  assert.ok(!manifest.includes("{glue:"), "L1-P names هٰذَا and فِي with their glossary terms");
  assert.deepEqual(validateContent().errors, []);
  const before = validateContent().errors.length;
  // Secondary slots a step could gain later (a footnote, a caption, a subtext) are checked like any line;
  // ID fields and a clean callout pass.
  checkCopyStrings("probe", { kind: "story_read", footnote: `See ${WORDS.kitab.voweled} here.` });
  checkCopyStrings("probe", { kind: "story_read", extra: { caption: "A {wordref:katib} (writer) works here." } });
  checkCopyStrings("probe", { kind: "story_read", subtext: "Plant it in the garden." });
  checkCopyStrings("probe", { kind: "story_read", wordIds: ["katib"], callout: { wordId: "kitab", vowel: "kasra", text: "A clean {word:kitab} line." } });
  const found = validateContent().errors.slice(before);
  assert.equal(found.length, 4, found.join("\n"));
  assert.match(found[0], /probe footnote: typed Arabic/);
  assert.match(found[1], /probe footnote: bare Arabic word "كِتَاب" outside a token: use \{wordref:kitab\}/);
  assert.match(found[2], /probe extra\.caption: English gloss "\(writer\)"/);
  assert.match(found[3], /probe subtext: game term "garden"/);
});

/* ---------- Lesson 2-1 (§12N) ---------- */

test("L2-1: the 12-beat blueprint, in order (preview → ع/ل cards + أَلَم/عَلَم ear contrast → ل/ا trap → ع spotlight → spell عَلِمَ → deduce عَالِم → place ا → contrast → root spotter → payoff with Ch1 foils → phrase with وَ → مَعْلُوم teaser)", () => {
  const { steps, autoTaught } = compileLesson("L2-1");
  assert.deepEqual(autoTaught, [], "the manifest teaches everything itself");
  assert.equal(steps.length, 12);
  const [preview, letters, trap, spot, build, decode, analogy, contrast, rootSpot, payoff, phrase, teaser] = steps;
  assert.ok(preview.kind === "story" && preview.display.type === "words" && preview.display.wordIds.join() === "alima,alim", "1: tap-to-hear tiles");
  assert.ok(letters.kind === "teach" && letters.card.topic === "letters" && letters.card.letters.join("") === "عل" && letters.card.contrast === "ayn" && !letters.card.wordId, "2: ع and ل with the ear contrast");
  // Beat 2 (Option A): a one-line intro as the title (no template title, no body), own copy on each card, isolated letters only.
  assert.ok(letters.kind === "teach" && letters.card.topic === "letters" && letters.card.isolatedOnly === true, "2: no Start / Middle / End strip (ـعـ waits for L2-2)");
  assert.deepEqual(letters.kind === "teach" && letters.card.topic === "letters" ? Object.keys(letters.card.cardNotes ?? {}) : [], ["ع", "ل"], "2: card copy by glyph");
  assert.ok(letters.kind === "teach" && letters.text.body === undefined && letters.text.title === LESSON_MANIFESTS["L2-1"].steps[1].note, "2: the intro is the title, nothing repeats it");
  assert.ok(trap.kind === "letter_spot" && trap.wordId === "alima" && trap.targets.join() === "1" && trap.spotlight === "ل", "3: tap the ل in the middle");
  assert.deepEqual(trap.kind === "letter_spot" && trap.lookAlike, { gappedLetter: "ا", gapped: "اتِ", joinedLetter: "ل", joined: "لِمَ" }, "3: ا leaves a gap (كَاتِب), ل joins forward (عَلِمَ)");
  assert.ok(spot.kind === "letter_spot" && spot.targets.join() === "0" && spot.spotlight === "ع" && !spot.lookAlike, "4: ع next to عـ, tap it at the start");
  assert.ok(build.kind === "word_build" && build.wordId === "alima" && build.bare && build.teachesRoot === "alm" && build.callout?.vowel === "kasra" && build.callout.cluster === "لِ", "5: spell عَلِمَ from its root letters, kasra callout");
  assert.ok(decode.kind === "decode" && decode.wordId === "alim" && decode.compareWith?.join() === "katib,fatih" && isGradedStep(decode), "6: graded deduction under كَاتِب and فَاتِح");
  assert.equal(decode.kind === "decode" && decode.choices?.[decode.correctIndex], "A scholar (one who knows)");
  assert.ok(analogy.kind === "analogy" && analogy.fromId === "alima" && analogy.wordId === "alim" && analogy.insert === "ا", "7: place the ا");
  assert.ok(contrast.kind === "listen_contrast" && contrast.wordId === "alim" && contrast.options.join() === "alima,alim", "8: عَلِمَ / عَالِم by ear");
  assert.ok(rootSpot.kind === "root_spotter" && rootSpot.wordId === "alim", "9: root spotter on عَالِم");
  assert.ok(payoff.kind === "payoff_run" && payoff.rounds.map((r) => r.wordId).sort().join() === "alim,alima", "10: one round per new word");
  for (const r of payoff.kind === "payoff_run" ? payoff.rounds : []) assert.deepEqual([...r.options].sort(), ["alim", "alima", "fataha", "katib"], "10: Chapter 1 foils on every round");
  assert.ok(phrase.kind === "story" && phrase.display.type === "phrase" && phrase.display.wordId === "alima" && phrase.teaches.join() === "glue:wa", "11: the phrase teaches وَ");
  assert.ok(teaser.kind === "guess" && teaser.wordId === "malum" && teaser.compareWith?.join() === "maktub,maftuh" && !isGradedStep(teaser), "12: ungraded teaser");
  assert.equal(teaser.kind === "guess" && teaser.choices?.[teaser.correctIndex], "Known");
  // Pacing and the graded mix.
  assert.deepEqual(steps.filter(isGradedStep).map((s) => s.kind), ["letter_spot", "letter_spot", "word_build", "decode", "analogy", "listen_contrast", "root_spotter", "payoff_run"]);
});

test("L2-1: every line of copy is the human brief, verbatim (Arabic as tokens); popovers only on supporting words", () => {
  // Joined shapes are tokens (ZWJ) where the brief typed a tatweel or the bare cluster: compare without either.
  const norm = (line: string) => copyText(line).replace(/[‍ـ]/g, "");
  const brief = (line: string) => line.replace(/[‍ـ]/g, "");
  const steps = LESSON_MANIFESTS["L2-1"].steps;
  const want: Array<Partial<Record<"note" | "prompt" | "hint" | "onCorrect" | "callout" | "footnote", string>> & { choices?: string[] }> = [
    { note: "Welcome to Chapter 2. You'll add two new letters—ʿayn (ع) and lām (ل)—and combine them with mīm to unlock a brand-new root: ع-ل-م. Tap each word to hear it." },
    { note: "Meet two new letters: ʿayn (ع) and lām (ل). Tap each letter to hear it." },
    {
      prompt: "Easy trap to avoid: lām looks tall just like alif, except lām connects to the letter after it—no gap. Tap the lām inside عَلِمَ.",
      hint: "Look for the tall vertical stroke in the middle that stays connected on both sides—alif would leave a gap after it.",
      onCorrect: "Nice! When a tall stroke connects straight into the next letter, it's lām, not alif.",
    },
    {
      prompt: "When ʿayn starts a word, it drops its lower curve and sits on the line as عـ. Tap the ʿayn inside عَلِمَ.",
      hint: "Start on the right side of the word and look for the small open hook عـ.",
      onCorrect: "Got it!",
    },
    {
      note: "You already know mīm from Chapter 1. Tap the three root letters to spell عَلِمَ—he knew. The first slot is on the right.",
      callout: "Notice the kasra under لِ instead of a fatha? That gives عَلِمَ its ʿalima sound—where ʿ marks the deep throat squeeze of ʿayn so you never skip it like a plain a.",
      hint: "Start on the right with ʿayn, then lām, and finish with mīm on the left.",
      onCorrect: "Got it!",
    },
    {
      note: "Look at كَاتِب and فَاتِح from Chapter 1, then look at عَالِم. Same pattern, new root—what does عَالِم mean?",
      choices: ["A scholar (one who knows)", "A place for knowing", "Something already known"],
      hint: "Look at the green alif right after the first root letter—that's the person pattern from Chapter 1.",
      onCorrect: "Exactly—literally a 'knower', which in Arabic means a scholar or scientist.",
    },
    {
      note: "Place the alif into عَلِمَ to build the person word.",
      hint: "Drop the alif right after the first root letter (ʿayn).",
      onCorrect: "Spot on!",
    },
    {
      note: "Listen closely to the length of the first vowel. Tap play and pick the word you hear.",
      hint: "Listen for the stretched 'ā' right after ʿayn in عَالِم versus the quick 'a' in عَلِمَ—and look for the small gap the alif leaves after it.",
      onCorrect: "Right—that stretched 'ā' comes from the alif turning the action into a person.",
    },
    {
      prompt: "This word puts alif and lām standing right next to each other. Tap the three root letters inside عَالِم.",
      hint: "Remember: alif leaves a gap after it and belongs to the pattern, while lām connects straight into mīm.",
      onCorrect: "Nice! alif is the pattern letter, and the other three letters are the ع-ل-م root.",
    },
    {
      prompt: "No hints this time. Tap play and pick the word you hear.",
      hint: "Listen for the deep ʿayn sound at the start and check whether the first vowel is short or stretched.",
      onCorrect: "Got it!",
    },
    {} /* beat 11: the active phrase check, pinned by the phrase-check rollout test */,
    {
      note: "One quick sneak peek before Lesson 2-2. Look at مَكْتُوب and مَفْتُوح, then look at مَعْلُوم—same pattern, now with ع-ل-م. What does مَعْلُوم mean?",
      footnote: "Notice how ʿayn closes into a small triangle (ـعـ) in the middle of a word—you'll practice that shape next in Lesson 2-2.",
      choices: ["Known", "Scholar", "A place for knowing"],
      hint: "Look at the green مَـ at the front and wāw near the end—that's the 'already done' pattern from Chapter 1.",
      onCorrect: "Exactly—something already known. You'll unlock مَعْلُوم and the rest of the ع-ل-م family in Lesson 2-2.",
    },
  ];
  assert.equal(steps.length, want.length);
  steps.forEach((spec, i) => {
    const w = want[i];
    const s = spec as typeof spec & { callout?: { text: string }; choices?: readonly string[] };
    if (spec.kind === "phrase_read") return;
    for (const key of ["prompt", "hint", "onCorrect", "footnote"] as const) assert.equal(s[key] && norm(s[key]!), w[key] && brief(w[key]!), `beat ${i + 1} ${key}`);
    assert.equal(s.callout && norm(s.callout.text), w.callout && brief(w.callout), `beat ${i + 1} callout`);
    assert.deepEqual(s.choices ? [...s.choices] : undefined, w.choices, `beat ${i + 1} choices`);
    assert.equal(s.note && norm(s.note), w.note && brief(w.note), `beat ${i + 1} note`);
  });
  // Beat 2's two card bodies, verbatim.
  const beat2 = steps[1];
  assert.ok(beat2.kind === "teach_letter");
  assert.deepEqual(beat2.kind === "teach_letter" ? Object.fromEntries(Object.entries(beat2.cards ?? {}).map(([k, v]) => [k, copyText(v!)])) : {}, {
    ayn: "Say 'aah' while gently squeezing the back of your throat—same spot as ḥāʼ, just spoken out loud instead of whispered.",
    lam: "Clear 'l' sound. Tall like alif, but connects forward with no gap.",
  });
  // Roots by their letters, the drill words never as popovers before Check.
  const plan = buildLessonPlan("L2-1").steps;
  for (const step of plan) assert.deepEqual(wordRefSpoilers(step), [], step.id);
  const text = JSON.stringify(LESSON_MANIFESTS["L2-1"]);
  assert.ok(!/\{wordref:alim\}.*what does/.test(text), "عَالِم stays plain in the deduction prompt");
  assert.ok(!/[0-9]alim/.test(text), "no chat-slang numerals");
});

test("L2-1 QA-32: no prompt gives the answer away, the clue sits in the hint; Beat 11's وَ is joined to الكَاتِب on screen, not in playback", () => {
  const steps = LESSON_MANIFESTS["L2-1"].steps;
  const shown = (i: number) => {
    const s = steps[i] as { note?: string; prompt?: string };
    return copyText(s.prompt ?? s.note ?? "");
  };
  // Beats 3, 4, 7, 8, 9: the giveaway lives only in the wrong-answer hint.
  assert.doesNotMatch(shown(2), /in the middle/);
  assert.match(copyText(steps[2].hint!), /in the middle/);
  assert.doesNotMatch(shown(3), /at the start/);
  assert.match(copyText(steps[3].hint!), /Start on the right/);
  assert.doesNotMatch(shown(6), /right after|عَالِم/);
  assert.match(copyText(steps[6].hint!), /right after the first root letter \(ʿayn\)/);
  assert.doesNotMatch(shown(7), /gap/);
  assert.match(copyText(steps[7].hint!), /gap/);
  assert.doesNotMatch(shown(8), /skip|ʿayn, lam/);
  assert.match(copyText(steps[8].hint!), /alif leaves a gap/);
  // Beat 11's intro names only words on screen (no هٰذَا / فِي).
  assert.doesNotMatch(steps[10].note!, /\{hatha\}|\{fi\}/);
  // The ʿayn glossary example is never a lesson quiz word.
  assert.deepEqual(GLOSSARY.ayn.example.wordIds ?? [], []);
  assert.equal(GLOSSARY.ayn.example.arabic[0], EAR_CONTRASTS.ayn.hard.text);
  // وَ is written attached on screen; playback still plays every word's own clip, عَلِمَ first.
  const words = phraseWords(WORDS.alima.phraseVoweled);
  assert.deepEqual(phraseChunks(words).map((c) => c.text), [WORDS.alima.voweled, "العَالِم", `${GLUE_WORDS.wa.text}الكَاتِب`]);
  assert.deepEqual([words[0].key, words[2].key], ["alima", "glue_wa"], "عَلِمَ plays first; وَ keeps its own clip");
  assert.ok(words.every((w) => w.key), "every word has a clip");
  assert.equal(words[0].index, 0);
  assert.equal(phraseChunks(words).map((c) => c.text).join(" ").replace(/\s/g, ""), WORDS.alima.phraseVoweled.replace(/\s/g, ""), "a pure join of the vetted tokens");
  // Every other phrase shows exactly its own words.
  for (const id of WORD_IDS) {
    const ph = WORDS[id].phraseVoweled;
    if (!ph || id === "alima") continue;
    const words = phraseWords(ph);
    const joins = words.filter((w) => w.token === GLUE_WORDS.wa.text).length;
    assert.equal(phraseChunks(words).length, words.length - joins, id);
    assert.equal(phraseChunks(words).map((c) => c.text).join(" ").replace(/\s/g, ""), ph.replace(/\s/g, ""), `${id}: a pure join`);
  }
});

test("L2-1 highlights: semantic roles by base-letter cluster on عَلِمَ, عَالِم, العَالِم and مَعْلُوم (root gold, pattern green, الـ prefix)", () => {
  const alAlim = splitArabicTokens(WORDS.alima.phraseVoweled)[1];
  assert.equal(alAlim, "العَالِم");
  const want: Array<[string, string[], string[]]> = [
    [WORDS.alima.voweled, ["root", "root", "root"], ["عَ", "لِ", "مَ"]],
    [WORDS.alim.voweled, ["root", "pattern", "root", "root"], ["عَ", "ا", "لِ", "م"]],
    [alAlim, ["prefix", "prefix", "root", "pattern", "root", "root"], ["ا", "ل", "عَ", "ا", "لِ", "م"]],
    [WORDS.malum.voweled, ["pattern", "root", "root", "pattern", "root"], ["مَ", "عْ", "لُ", "و", "م"]],
  ];
  for (const [word, roles, texts] of want) {
    for (const got of [wordClusterRoles(word, ROOTS.alm.letters), getWordClusterRoles(word, ROOTS.alm.letters)]) {
      assert.deepEqual(got.map((r) => r.role), roles, word);
      assert.deepEqual(got.map((r) => r.text), texts, `${word}: a pure split by base letter`);
      assert.equal(got.map((r) => r.text).join(""), word, `${word}: nothing added`);
    }
  }
  assert.deepEqual(wordLetterRoles("alim").map((r) => r.role), ["root", "pattern", "root", "root"]);
  assert.deepEqual(wordLetterRoles("malum").map((r) => r.role), wordLetterRoles("maktub").map((r) => r.role), "مَعْلُوم shares مَكْتُوب's pattern letters");
  // ل right after the pattern's ا is a root letter, never mistaken for the ا.
  assert.equal(wordLetterRoles("alim").find((r) => r.base === "ل")?.role, "root");
});

test("ʿayn standard: ʿ in transliterations and one-character strip labels; glossary ʿayn / lām cards with their letter clips", () => {
  assert.equal(LETTERS.ayn.latin, "ʿ");
  assert.equal([...LETTERS.ayn.latin].length, 1, "one character, so a 390px strip never wraps");
  assert.deepEqual((["alima", "alim", "malum", "malam"] as const).map(wordTransliteration), ["ʿalima", "ʿālim", "maʿlūm", "maʿlam"]);
  assert.deepEqual(wordRefInfo("alim").letters.map((l) => [l.glyph, l.label, l.role]), [["ع", "ʿ", "root"], ["ا", "ā", "pattern"], ["ل", "l", "root"], ["م", "m", "root"]]);
  assert.deepEqual(wordRefInfo("malum").letters.map((l) => l.label), ["m", "ʿ", "l", "ū", "m"]);
  for (const id of WORD_IDS) for (const l of wordRefInfo(id).letters) assert.ok([...l.label].length <= 2, `${id}: strip label "${l.label}" stays compact`);
  for (const id of WORD_IDS) assert.ok(!/[0-9]/.test(wordTransliteration(id)) && !/^a?alim/.test(wordTransliteration(id)), `${id}: no chat numerals, no plain-a ʿayn`);
  assert.equal(ROOT_ENTITIES.alm.latin, "ʿ-L-M");
  assert.deepEqual([GLOSSARY.ayn.displayName, GLOSSARY.ayn.arabicSymbol, GLOSSARY.ayn.audioKey], ["ʿayn", "ع", "letter_ayn"]);
  assert.deepEqual([GLOSSARY.lam.displayName, GLOSSARY.lam.arabicSymbol, GLOSSARY.lam.audioKey], ["lām", "ل", "letter_lam"]);
  assert.doesNotMatch(LETTERS.ayn.sound, /say “ah”|plain “a” sound/, "ʿayn is never taught as an 'a' sound");
});

test("L2-1 ear contrast: the أَلَم / عَلَم minimal pair (owner-supplied words, own clips, pausal TTS), a full-width strip, tap-to-play only", () => {
  const pair = EAR_CONTRASTS.ayn;
  assert.deepEqual([pair.plain.text, pair.hard.text], ["أَلَم", "عَلَم"]);
  assert.deepEqual([pair.plain.translit, pair.plain.meaning, pair.hard.translit, pair.hard.meaning], ["alam", "pain", "ʿalam", "flag"]);
  // A real minimal pair: only the first letter differs, and the hard side starts with ع.
  const [hard, plain] = [letterClusters(pair.hard.text), letterClusters(pair.plain.text)];
  assert.equal(hard[0].base, LETTERS.ayn.glyph);
  assert.deepEqual(hard.slice(1).map((c) => c.text), plain.slice(1).map((c) => c.text));
  assert.deepEqual([contrastAudioKey(pair.plain.id), contrastAudioKey(pair.hard.id)], ["contrast_alam", "contrast_alam_ayn"]);
  const SUKUN = "\u0652";
  for (const side of [pair.plain, pair.hard]) {
    const clip = AUDIO_CLIPS_BY_KEY.get(contrastAudioKey(side.id))!;
    assert.deepEqual([clip.kind, clip.text], ["contrast", side.text]);
    assert.equal(ttsText(clip), `${side.text}${SUKUN}.`, "explicit harakat + a pausal sukun + a full stop");
    assert.ok(readFileSync(`public/audio/${clip.key}.mp3`).length > 0, `${clip.key}.mp3 exists`);
  }
  assert.equal(ttsText(AUDIO_CLIPS_BY_KEY.get("contrast_alam")!), "أَلَمْ.");
  assert.equal(ttsText(AUDIO_CLIPS_BY_KEY.get("contrast_alam_ayn")!), "عَلَمْ.");
  assert.deepEqual([copyText("{contrast:alam} vs. {contrast:alam_ayn}"), copyText("({middle:ayn})")], ["أَلَم vs. عَلَم", "(‍ع‍)"]);
  assert.throws(() => resolveCopy("{contrast:nope}"), /unknown contrast/);
  // The old one-syllable pair is gone (clips and files); the only other pair is L2-3's ذَلَّ / ظَلَّ.
  assert.deepEqual(AUDIO_CLIPS.filter((c) => c.kind === "contrast").map((c) => c.key), ["contrast_alam", "contrast_alam_ayn", "contrast_dhalla", "contrast_zalla", "contrast_hal", "contrast_khal"]);
  for (const old of ["contrast_alif_a", "contrast_ayn_a"]) assert.ok(!existsSync(`public/audio/${old}.mp3`), `${old}.mp3 removed`);
  // Onset clips: letter_ayn opens the owner's TTS-only carrier عَامْ. (a long open vowel). glue_wa is a trimmed copy of
  // letter_waw (same vetted وَ), since the ل of the joined
  // وَالكَاتِبْ. follows the وَ too closely for a clean cut. Each clip's own text stays vetted.
  assert.deepEqual([onsetSource(AUDIO_CLIPS_BY_KEY.get("letter_ayn")!, true)?.text, ttsText(onsetSource(AUDIO_CLIPS_BY_KEY.get("letter_ayn")!, true)!)], ["عَامْ", "عَامْ."]);
  assert.equal(onsetSource(AUDIO_CLIPS_BY_KEY.get("glue_wa")!, true), null, "glue_wa is no longer cut from wa_al_katib");
  assert.deepEqual([ONSET_CUTS.get("letter_ayn")?.fadeOut, ONSET_CUTS.get("letter_ayn")?.maxAudible], [0.055, 0.36]);
  assert.deepEqual(TRIM_COPIES.get("glue_wa"), { from: "letter_waw", end: 0.42, fadeOut: 0.06 });
  assert.equal(AUDIO_CLIPS_BY_KEY.get("letter_waw")?.text, AUDIO_CLIPS_BY_KEY.get("glue_wa")?.text, "a trimmed copy has the same vetted text");
  assert.equal(AUDIO_CLIPS_BY_KEY.get("letter_ayn")?.text, LETTERS.ayn.tts);
  assert.equal(AUDIO_CLIPS_BY_KEY.get("glue_wa")?.text, GLUE_WORDS.wa.text);
  for (const id of ["ba", "lam", "hha", "mim"] as const) assert.equal(onsetSource(AUDIO_CLIPS_BY_KEY.get(LETTERS[id].audioKey!)!, true), null, id);
  assert.equal(onsetSource(AUDIO_CLIPS_BY_KEY.get("letter_ayn")!, false), null, "--no-onset");
  // The cut ends at the next consonant, running through a long-vowel / wasla alif, capped by maxAudible.
  const at = (text: string, times: number[]) => ({ characters: [...text], character_start_times_seconds: times, character_end_times_seconds: times.map((t) => t + 0.05) });
  assert.equal(onsetEnd(at("عَلَمْ.", [0, 0.1, 0.24, 0.3, 0.4, 0.5, 0.6])), 0.24, "ends where ل starts");
  assert.equal(onsetEnd(at("عَامْ.", [0, 0.1, 0.2, 0.45, 0.5, 0.6])), 0.45, "runs through the long ā to م");
  assert.equal(onsetEnd(at("عَامْ.", [0, 0.1, 0.2, 0.45, 0.5, 0.6]), 0.36), 0.36, "capped");
  assert.equal(onsetEnd(at("وَالكَاتِبْ.", [0, 0.1, 0.15, 0.3, 0.35, 0.4, 0.5, 0.55, 0.6, 0.7, 0.8, 0.9]), 0.2), 0.2, "وَ capped before the late-aligned ل");
  // The joined word has its own clip, sent in pausal form; the phrase card plays it for وَالكَاتِب.
  const joined = AUDIO_CLIPS_BY_KEY.get("wa_al_katib")!;
  assert.deepEqual([joined.kind, joined.text, ttsText(joined)], ["token", `${GLUE_WORDS.wa.text}الكَاتِب`, `${GLUE_WORDS.wa.text}الكَاتِبْ.`]);
  assert.ok(readFileSync("public/audio/wa_al_katib.mp3").length > 0);
  const chunks = phraseChunks(phraseWords(WORDS.alima.phraseVoweled));
  assert.deepEqual(chunks.map((c) => c.key), [null, null, "wa_al_katib"]);
  assert.deepEqual(chunkPlayback(chunks).map((w) => [w.index, w.key]), [[0, "alima"], [1, phraseWords(WORDS.alima.phraseVoweled)[1].key], [2, "wa_al_katib"]], "عَلِمَ first, the joined word as one clip");
  // The strip is declarative on the step (`contrast`) and renders under the cards, never inside one.
  const src = readFileSync("src/components/lesson/TeachBeat.tsx", "utf8");
  assert.match(src, /<\/div>\s*(?:\{cardForms \? <LetterShapesStrip forms=\{cardForms\} \/> : null\}\s*)?\{contrast \? <EarContrast contrast=\{contrast\}[^/>]* \/> : null\}/);
  assert.doesNotMatch(src, /function LetterPlate\([^)]*contrast/);
});

test("Quote-free ʿ / ḥ (SPEC §12N): the lint, card labels, and every shipped line", () => {
  assert.deepEqual(transliterationQuoteErrors("its ʿalima sound"), []);
  assert.deepEqual(transliterationQuoteErrors("where ʿ marks the deep throat squeeze"), [], "a bare ʿ in prose that explains the symbol is fine");
  assert.ok(transliterationQuoteErrors("its 'ʿalima' sound").length > 0);
  assert.ok(transliterationQuoteErrors("ʿayn · “ʿ”").length > 0);
  assert.ok(transliterationQuoteErrors("the ‘fataḥa’ sound").length > 0, "a quoted word carrying ḥ");
  assert.ok(transliterationQuoteErrors("Place the dots to make ح (“ḥ”).").length > 0);
  assert.ok(transliterationQuoteErrors("a deep sound (ʿ)").length > 0, "a bracketed lone ʿ is a sound label");
  assert.deepEqual(transliterationQuoteErrors("Say 'aah' while gently squeezing"), [], "quotes away from ʿ / ḥ are fine");
  assert.ok(soundLabelErrors("ʿ").length > 0 && soundLabelErrors("ʿayn · ʿ").length > 0, "a lone ʿ is never a label");
  assert.deepEqual([...soundLabelErrors("ʿayn"), ...soundLabelErrors("ʿālim (scholar)"), ...soundLabelErrors("deep throat")], []);
  // Card headers: name · sound label, quote-free; ʿayn reads "deep throat", never a lone ʿ.
  assert.deepEqual([`${LETTERS.ayn.name} · ${letterCardLabel(LETTERS.ayn)}`, `${LETTERS.lam.name} · ${letterCardLabel(LETTERS.lam)}`], ["ʿayn · deep throat", "lām · l"]);
  for (const id of LETTER_IDS) assert.deepEqual(soundLabelErrors(letterCardLabel(LETTERS[id])), [], id);
  assert.equal(LETTERS.ayn.latin, "ʿ", "the strip label stays one character");
  // No component renders a letter's symbol in quotes any more.
  for (const file of ["src/components/lesson/TeachBeat.tsx", "src/components/lesson/exercises/DotPlacer.tsx"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /[“"'‘]\$?\{[^}]*\blatin\b[^}]*\}[”"'’]/, file);
  }
  // Every L2-1 copy line (any slot, card copy included) is quote-free around ʿ / ḥ.
  const copyLines = (value: unknown): string[] =>
    typeof value === "string" ? (/s/.test(value) ? [value] : []) : Array.isArray(value) ? value.flatMap(copyLines) : value && typeof value === "object" ? Object.values(value).flatMap(copyLines) : [];
  for (const line of copyLines(LESSON_MANIFESTS["L2-1"].steps)) assert.deepEqual(transliterationQuoteErrors(copyText(line)), [], line);
});

test("L2-1 Beat 11: عَلِمَ العَالِم وَ الكَاتِب plays word by word in logical reading order (index 0 first, shown rightmost)", async () => {
  const words = phraseWords(WORDS.alima.phraseVoweled);
  assert.deepEqual(words.map((w) => w.token), ["عَلِمَ", "العَالِم", "وَ", "الكَاتِب"]);
  assert.deepEqual(words.map((w) => w.key), ["alima", "passage_L2-P_s2_w0", "glue_wa", "passage_L1-P_s1_w0"], "every word reuses an existing clip");
  const played: string[] = [];
  const marks: Array<number | null> = [];
  const how = await playPhrase(words, { play: async (key) => (played.push(key), "ended"), pause: async () => {}, alive: () => true, onWord: (i) => marks.push(i) });
  assert.deepEqual(played, words.map((w) => w.key));
  assert.deepEqual(marks, [0, 1, 2, 3, null]);
  assert.equal(how, "done");
  // وَ stays taught in L2-1, so the L2-P passage (which reads it twice) needs nothing new.
  assert.ok(conceptsAfter("L2-1").has("glue:wa"));
  assert.equal((LESSONS.find((l) => l.id === "L2-P")!.passage!.text.match(/ وَ /g) ?? []).length, 2);
});

test("L2-1 Beat 12: the مَعْلُوم teaser is ungraded and never touches FSRS (no attempt, no unlock); the payoff grades only عَلِمَ / عَالِم", () => {
  const steps = buildLessonPlan("L2-1").steps;
  const teaser = steps.find((s) => s.kind === "guess" && s.wordId === "malum")!;
  assert.equal(isGradedStep(teaser), false);
  // The runner's FSRS signal: a word's payoff-run pick, else its blind-audio pick. مَعْلُوم is in neither.
  const graded = new Set(steps.flatMap((s) => (s.kind === "payoff_run" ? s.rounds.map((r) => r.wordId) : s.kind === "blind_audio" ? [s.wordId] : [])));
  assert.deepEqual([...graded].sort(), ["alim", "alima"]);
  assert.ok(!steps.some((s) => isGradedStep(s) && stepDrillWords(s).has("malum")), "no graded step drills مَعْلُوم");
  let st = createInitialState();
  for (const id of ["L1-1", "L1-2", "L1-3", "L1-P"] as LessonId[]) st = must(completeLesson(st, id, T0));
  const next = must(completeLesson(st, "L2-1", T0 + 60_000, { alima: CLEAN, alim: CLEAN }));
  assert.ok(next.unlockedWords.alima && next.unlockedWords.alim, "the lesson's words unlock");
  assert.equal(next.unlockedWords.malum, undefined, "مَعْلُوم is not scheduled before L2-2 teaches it");
  assert.deepEqual(next.unlockedWords.katib, st.unlockedWords.katib, "a foil is never reviewed");
});

/* ---------- L2-2 (§12O): medial ʿayn, index-safe duplicate-mim root spotter, 3-root pattern wrap-up ---------- */

test("L2-2: the 12-beat blueprint, in order (preview → ـعـ shapes → spot ـعـ in مَعْلَم → deduce مَعْلَم → spell it by ear → deduce مَعْلُوم → place و → contrast → root spotter → ع-ل-م payoff → phrase → 3-root grid)", () => {
  const { steps, autoTaught } = compileLesson("L2-2");
  assert.deepEqual(autoTaught, [], "the manifest teaches everything itself");
  assert.equal(steps.length, 12);
  const [preview, forms, spot, decodePlace, build, decodeDone, analogy, contrast, rootSpot, payoff, phrase, grid] = steps;
  assert.ok(preview.kind === "story" && preview.display.type === "words" && preview.display.wordIds.join() === "malam,malum", "1: مَعْلَم first (rightmost, played first)");
  assert.ok(forms.kind === "teach" && forms.card.topic === "forms" && forms.card.letter === "ع" && forms.card.forms.join() === "alone,start,middle" && forms.card.wordId === "malam", "2: ع · عـ · ـعـ, hear مَعْلَم");
  assert.ok(forms.kind === "teach" && forms.text.body === undefined && forms.text.title === LESSON_MANIFESTS["L2-2"].steps[1].note, "2: the intro is the title");
  assert.ok(spot.kind === "letter_spot" && spot.wordId === "malam" && spot.targets.join() === "1" && spot.joined === true && !spot.spotlight, "3: tap the middle ع, tiles in their joined shapes, no green spotlight");
  assert.ok(decodePlace.kind === "decode" && decodePlace.wordId === "malam" && decodePlace.compareWith?.join() === "maktab" && decodePlace.plainUntilCheck === true, "4: deduce مَعْلَم under مَكْتَب");
  assert.equal(decodePlace.kind === "decode" && decodePlace.choices?.[decodePlace.correctIndex], "A landmark");
  assert.ok(build.kind === "word_build" && build.wordId === "malam" && build.bare && build.hideTarget === true, "5: spell مَعْلَم from its bare letters, by ear");
  assert.deepEqual(build.kind === "word_build" && [...build.tiles].sort(), [...baseLetters("malam")].sort(), "5: the two م are both in the tray");
  assert.ok(decodeDone.kind === "decode" && decodeDone.wordId === "malum" && decodeDone.compareWith?.join() === "maktub,maftuh" && decodeDone.plainUntilCheck === true, "6: deduce مَعْلُوم");
  assert.equal(decodeDone.kind === "decode" && decodeDone.choices?.[decodeDone.correctIndex], "Known");
  assert.ok(analogy.kind === "analogy" && analogy.fromId === "malam" && analogy.wordId === "malum" && analogy.insert === LETTERS.waw.glyph, "7: place the و");
  assert.ok(contrast.kind === "listen_contrast" && contrast.wordId === "malum" && contrast.options.join() === "malam,malum", "8: مَعْلَم / مَعْلُوم by ear");
  assert.ok(rootSpot.kind === "root_spotter" && rootSpot.wordId === "malum", "9: root spotter on مَعْلُوم");
  assert.ok(payoff.kind === "payoff_run" && payoff.rounds.map((r) => r.wordId).sort().join() === "alim,malam,malum", "10: one round per ع-ل-م word");
  for (const r of payoff.kind === "payoff_run" ? payoff.rounds : []) assert.deepEqual([...r.options].sort(), ["alim", "alima", "maktab", "maktub", "malam", "malum"], "10: the foils on every round");
  assert.ok(phrase.kind === "story" && phrase.display.type === "phrase" && phrase.display.wordId === "malam" && phrase.teaches.length === 0, "11: the vetted phrase, no new glue word");
  assert.ok(grid.kind === "story" && grid.display.type === "families" && grid.display.families.map((f) => f.rootId).join() === "alm,ktb,fth", "12: three roots side by side");
  assert.deepEqual(steps.filter(isGradedStep).map((s) => s.kind), ["letter_spot", "decode", "word_build", "decode", "analogy", "listen_contrast", "root_spotter", "payoff_run"]);
  // The lesson is guided now (its own 12-beat manifest), like L2-1.
  assert.equal(LESSONS.find((l) => l.id === "L2-2")!.kind, "guided");
});

test("L2-2: every line of copy is the human brief, verbatim (Arabic as tokens); popovers only on supporting words", () => {
  const norm = (line: string) => copyText(line).replace(/[‍ـ]/g, "");
  const brief = (line: string) => line.replace(/[‍ـ]/g, "");
  const steps = LESSON_MANIFESTS["L2-2"].steps;
  const want: Array<Partial<Record<"note" | "hint" | "onCorrect" | "footnote", string>> & { choices?: string[] }> = [
    { note: "Two more words from ع-ل-م are up next—built with patterns you already know. Tap each word to hear it." },
    { note: "When ʿayn connects on both sides, its open curve closes into a small flat loop: ـعـ. Tap to hear it inside a word." },
    {
      note: "Tap the ʿayn inside مَعْلَم.",
      hint: "Look between mīm and lām for the small closed loop ـعـ.",
      onCorrect: "Nice—that small closed loop is ʿayn connecting to mīm before it and lām after it.",
    },
    {
      note: "Compare مَكْتَب with مَعْلَم. Same pattern, now with ع-ل-م—what does مَعْلَم mean?",
      choices: ["A landmark", "A scholar", "Something already known"],
      hint: "Remember what the pattern did in مَكْتَب—it turned the action into a place.",
      onCorrect: "Right—a landmark is something that helps you know where you are, built on the ع-ل-م idea of knowing.",
    },
    {
      note: "Tap the letters to build the Arabic word for landmark. Remember, the first slot is on the right.",
      hint: "Start on the right with the pattern letter mīm, then add the three ع-ل-م letters (ʿayn, lām, mīm).",
      onCorrect: "Exactly—the whole pattern makes a place, and ʿayn, lām, and the final mīm carry the ع-ل-م meaning.",
      footnote: "A landmark marks a spot so you know where you are—literally a place of knowing from ع-ل-م.",
    },
    {
      note: "Compare مَكْتُوب and مَفْتُوح with مَعْلُوم. What does مَعْلُوم mean?",
      choices: ["Known", "A landmark", "A scholar"],
      hint: "Look for مَـ at the start and wāw near the end—that pattern describes something already done.",
      onCorrect: "Right—something already known, using the exact same pattern as مَكْتُوب and مَفْتُوح.",
    },
    {
      note: "Turn مَعْلَم into the word for known by adding one pattern letter. Its lām now has a damma—tap the gap where wāw makes the long ū.",
      hint: "Drop wāw right before the final mīm to shift from a place to something already done.",
      onCorrect: "Nice—adding wāw before the final mīm shifts the pattern from a place (مَعْلَم) to a state (مَعْلُوم).",
    },
    {
      note: "Which word did you hear?",
      hint: "Listen for the long ū from wāw near the end of مَعْلُوم, compared to the short vowels in مَعْلَم.",
      onCorrect: "Right—that stretched ū from wāw is part of the whole pattern that shifts مَعْلَم into مَعْلُوم.",
    },
    {
      note: "Tap the three root letters inside مَعْلُوم.",
      hint: "Watch the two mīm letters—the first مَـ belongs to the pattern, while the last mīm belongs to ع-ل-م. Skip wāw too.",
      onCorrect: "Sharp eye—the first mīm and wāw belong to the pattern, while the final mīm is part of the ع-ل-م root.",
    },
    {
      note: "Which word did you hear?",
      hint: "Listen for the deep ʿayn sound and check whether you hear a long ā, a long ū, or all short vowels.",
      onCorrect: "Got it!",
    },
    {} /* beat 11: the active phrase check, pinned by the phrase-check rollout test */,
    { note: "These are the ع-ل-م words you've learned so far, lined up with two more roots by pattern. Next, you'll add a new letter and start a brand-new root." },
  ];
  assert.equal(steps.length, want.length);
  steps.forEach((spec, i) => {
    const w = want[i];
    const s = spec as typeof spec & { choices?: readonly string[] };
    if (spec.kind === "phrase_read") return;
    for (const key of ["note", "hint", "onCorrect", "footnote"] as const) assert.equal(s[key] && norm(s[key]!), w[key] && brief(w[key]!), `beat ${i + 1} ${key}`);
    assert.deepEqual(s.choices ? [...s.choices] : undefined, w.choices, `beat ${i + 1} choices`);
  });
  // The landmark explanation lives only in Beat 4's feedback and Beat 5's footnote (no Arabic: no spelling leak).
  assert.ok(!/\p{Script=Arabic}/u.test(copyText(steps[4].footnote!).replace(copyText("{root:alm}"), "")), "Beat 5 footnote spells nothing");
  for (const i of [0, 1, 2]) assert.doesNotMatch(JSON.stringify(steps[i]), /where you are/, `beat ${i + 1} stays crisp`);
  assert.doesNotMatch(`${steps[3].note} ${steps[3].hint}`, /where you are/, "beat 4 prompt / hint stay crisp");
  // The drill words never appear as popovers before Check, and مَعْلَم / مَعْلُوم stay plain until their deductions are done.
  const plan = buildLessonPlan("L2-2").steps;
  for (const step of plan) assert.deepEqual(wordRefSpoilers(step), [], step.id);
  const preCheck = (i: number) => {
    const s = steps[i] as { note?: string; prompt?: string };
    return `${s.note ?? ""} ${s.prompt ?? ""}`;
  };
  for (let i = 0; i < 6; i++) assert.doesNotMatch(preCheck(i), /\{wordref:mal(am|um)\}/, `beat ${i + 1}: no popover on a word still to be deduced`);
  assert.doesNotMatch(preCheck(6), /\{wordref:malum\}/, "beat 7 names the target only in English");
  // Supporting words are popovers.
  assert.match(preCheck(3), /\{wordref:maktab\}/);
  assert.match(preCheck(5), /\{wordref:maktub\}.*\{wordref:maftuh\}/);
  assert.ok(!/[0-9](alim|ma.?l[au]m)/.test(JSON.stringify(steps)), "no chat-slang numerals");
});

test("L2-2 spoilers: Beats 1 / 4 / 6 never give a meaning away (New word tiles, plain ink until Check, root popovers hide later deductions)", () => {
  const steps = buildLessonPlan("L2-2").steps;
  const [preview, , , decodePlace, , decodeDone] = steps;
  // Beat 1: both tiles read "New word" (also their aria-label), never Landmark / Known.
  assert.ok(preview.kind === "story" && preview.display.type === "words");
  assert.deepEqual(preview.kind === "story" && preview.display.type === "words" ? preview.display.hideGloss : [], ["malam", "malum"]);
  assert.equal(LESSON_UI.newWord, "New word");
  // Beats 4 and 6: the new word keeps its colors until Check; no choice line is a popover.
  for (const d of [decodePlace, decodeDone]) {
    assert.ok(d.kind === "decode" && d.plainUntilCheck === true);
    for (const line of d.kind === "decode" ? (d.choices ?? []) : []) assert.deepEqual(wordRefIds(line), []);
  }
  // A root popover lists only words taught so far, minus the step's drill word and any word deduced later:
  // in Beat 4, ع-ل-م shows عَلِمَ / عَالِم, never مَعْلُوم (Known), which Beat 6 asks for.
  const at = (i: number) => rootRefInfo("alm", { known: wordsTaughtBefore("L2-2", steps, i), hidden: new Set([...stepDrillWords(steps[i]), ...wordsDeducedAfter(steps, i)]) }).wordIds;
  assert.deepEqual(at(3), ["alima", "alim"], "Beat 4");
  assert.deepEqual(at(4), ["alima", "alim"], "Beat 5 (spelling مَعْلَم; مَعْلُوم still to deduce)");
  assert.deepEqual(at(8), ["alima", "alim", "malam"], "Beat 9 (root spotter on مَعْلُوم)");
  assert.deepEqual([...wordsDeducedAfter(steps, 0)].sort(), ["malam", "malum"]);
  assert.deepEqual([...wordsDeducedAfter(steps, 5)], []);
});

test("L2-2 Beat 3: the tiles show each letter in its joined shape (ZWJ only), so the target is the middle ـعـ", () => {
  const word = WORDS.malam.voweled;
  const tiles = letterClusters(word).map((_, i) => contextualCluster(word, i)!);
  const ZWJ = "‍";
  assert.deepEqual(tiles.map(formBaseLetters), letterClusters(word).map((c) => c.text), "ZWJ is the only added code point");
  assert.ok(tiles[0].endsWith(ZWJ) && !tiles[0].startsWith(ZWJ), "مَـ joins forward only");
  assert.ok(tiles[1].startsWith(ZWJ) && tiles[1].endsWith(ZWJ), "ـعْـ joins on both sides: the small closed loop");
  assert.equal(formBaseLetters(LETTERS.ayn.medial), LETTERS.ayn.glyph);
  assert.ok(tiles[3].startsWith(ZWJ) && !tiles[3].endsWith(ZWJ), "ـم ends the word");
  // A non-connecting letter never takes a joiner after it, and the letter after it none before it (مَعْلُوم's و).
  const malum = WORDS.malum.voweled;
  const waw = letterClusters(malum).findIndex((c) => c.base === LETTERS.waw.glyph);
  assert.ok(!contextualCluster(malum, waw)!.endsWith(ZWJ) && !contextualCluster(malum, waw + 1)!.startsWith(ZWJ));
});

test("L2-2 Beat 9: root spotting on مَعْلُوم is index-based, so the pattern مَـ and the root م are told apart by position", () => {
  const roles = wordLetterRoles("malum");
  const mim = LETTERS.mim.glyph;
  // Two م: cluster 0 is the pattern prefix, the last cluster is the root letter.
  assert.deepEqual(roles.map((r) => r.role), ["pattern", "root", "root", "pattern", "root"]);
  assert.equal(roles[0].base, mim);
  assert.equal(roles[4].base, mim);
  const rootIdx = roles.flatMap((r, i) => (r.role === "root" ? [i] : []));
  assert.deepEqual(rootIdx, [1, 2, 4]);
  // The RootSpotter's own roles (word + root letters + template) agree.
  assert.deepEqual(getWordClusterRoles(WORDS.malum.voweled, ROOTS.alm.letters, { template: wordTemplate("malum") }).map((c) => c.role), roles.map((r) => r.role));
  const size = 3;
  const tap = (...idx: number[]) => idx.reduce((s, i) => rootSpotToggle(s, i, size), { picked: [] as number[], hinted: [] as number[] } as { picked: readonly number[]; hinted: readonly number[] });
  // Tapping the prefix مَـ (index 0) instead of the final م is wrong, even though the letters are equal.
  assert.deepEqual(rootSpotResult(tap(0, 1, 2), rootIdx, size), { ready: true, correct: false });
  assert.deepEqual(rootSpotResult(tap(1, 2, 4), rootIdx, size), { ready: true, correct: true });
  assert.deepEqual(rootSpotResult(tap(4, 1, 2), rootIdx, size), { ready: true, correct: true }, "tap order doesn't matter");
  // The tray never holds more than 3; a 4th tap is ignored, a tap on a picked letter removes it.
  assert.deepEqual(tap(0, 1, 2, 4).picked, [0, 1, 2]);
  assert.deepEqual(tap(0, 1, 0).picked, [1]);
  // Hint on a full tray (prefix م + ع + و) replaces the latest wrong pick with the next root letter.
  const full = tap(0, 1, 3);
  const hinted = rootSpotHint(full, rootIdx, size);
  assert.deepEqual(hinted, { picked: [0, 1], hinted: [2] }, "و (the latest wrong pick) makes room for ل");
  assert.equal(rootSpotSelected(hinted).length, size, "never 4 selections, so Check stays reachable");
  const twice = rootSpotHint(hinted, rootIdx, size);
  assert.deepEqual(twice, { picked: [1], hinted: [2, 4] }, "then the prefix مَـ makes room for the final م");
  assert.deepEqual(rootSpotResult(twice, rootIdx, size), { ready: true, correct: true });
  // A hinted letter can't be toggled off; a hint with every root letter already picked changes nothing.
  assert.deepEqual(rootSpotToggle(twice, 2, size), twice);
  const solved = tap(1, 2, 4);
  assert.deepEqual(rootSpotHint(solved, rootIdx, size), solved);
});

test("L2-2 Beat 11: هٰذَا مَعْلَم مَعْلُوم plays word by word in logical reading order (index 0 first, shown rightmost), existing clips only", async () => {
  const words = phraseWords(WORDS.malam.phraseVoweled);
  assert.deepEqual(words.map((w) => w.token), [GLUE_WORDS.hatha.text, WORDS.malam.voweled, WORDS.malum.voweled]);
  assert.deepEqual(words.map((w) => w.key), ["glue_hatha", "malam", "malum"]);
  for (const w of words) assert.ok(AUDIO_CLIPS_BY_KEY.has(w.key!) && existsSync(`public/audio/${w.key}.mp3`), `${w.key} is an existing clip`);
  assert.deepEqual(phraseChunks(words).map((c) => c.text), words.map((w) => w.token), "no joined chunk: every word is its own tile");
  const played: string[] = [];
  const marks: Array<number | null> = [];
  const how = await playPhrase(words, { play: async (key) => (played.push(key), "ended"), pause: async () => {}, alive: () => true, onWord: (i) => marks.push(i) });
  assert.deepEqual(played, ["glue_hatha", "malam", "malum"]);
  assert.deepEqual(marks, [0, 1, 2, null]);
  assert.equal(how, "done");
  // Old L2-2 introduced no glue word, and L2-3 to L2-P need nothing new from it.
  assert.deepEqual(LESSONS.find((l) => l.id === "L2-2")!.gluesIntroduced, []);
  for (const id of ["L2-3", "L2-4", "L2-P"] as LessonId[]) assert.deepEqual(compileLesson(id).autoTaught, [], id);
  assert.equal(AUDIO_CLIPS.length, 145, "no new clip was needed (the ones added since are L2-3's ear contrast, L2-4's al_nazir, Chapter 3's 46 and L3-4's ear contrast)");
});

test("L2-2 Beat 12: ع-ل-م, ك-ت-ب and ف-ت-ح line up strictly by pattern (action, person, place, already done), an empty slot for ف-ت-ح's place", () => {
  const beat12 = LESSON_MANIFESTS["L2-2"].steps[11];
  assert.ok(beat12.kind === "family_compare");
  const rows = familyPatternRows(beat12.families);
  assert.deepEqual(
    rows.map((r) => [r.key, ...r.cells]),
    [
      ["verb", "alima", "kataba", "fataha"],
      ["faail", "alim", "katib", "fatih"],
      ["mafal", "malam", "maktab", null],
      ["mafool", "malum", "maktub", "maftuh"],
    ],
  );
  const rowKey = (id: WordId) => WORDS[id].pattern ?? (WORDS[id].role === "verb" ? "verb" : "other");
  for (const row of rows) for (const id of row.cells) if (id) assert.equal(rowKey(id), row.key, `${id} sits on its own pattern's row`);
  assert.deepEqual(
    rows.slice(1).map((r) => PATTERN_ENTITIES[r.key as "faail"].tagLabel),
    ["Person", "Place", "Already done"],
  );
  assert.equal(LESSON_UI.familyRowVerb, "Action (verb)");
  // Every word is tap-to-hear with an existing clip, and shows both colors (so the micro-key belongs).
  for (const id of beat12.families.flatMap((f) => f.wordIds)) {
    assert.ok(AUDIO_CLIPS_BY_KEY.has(id), `${id} has a clip`);
    if (WORDS[id].pattern) assert.ok(wordLetterRoles(id).some((r) => r.role === "pattern") && wordLetterRoles(id).some((r) => r.role === "root"), id);
  }
});

test("L2-2 FSRS: the payoff grades مَعْلَم and مَعْلُوم (and reviews عَالِم); finishing the lesson unlocks both new words", () => {
  const steps = buildLessonPlan("L2-2").steps;
  const graded = new Set(steps.flatMap((s) => (s.kind === "payoff_run" ? s.rounds.map((r) => r.wordId) : s.kind === "blind_audio" ? [s.wordId] : [])));
  assert.deepEqual([...graded].sort(), ["alim", "malam", "malum"]);
  let st = createInitialState();
  for (const id of ["L1-1", "L1-2", "L1-3", "L1-P", "L2-1"] as LessonId[]) st = must(completeLesson(st, id, T0));
  const next = must(completeLesson(st, "L2-2", T0 + 60_000, { malam: CLEAN, malum: CLEAN, alim: CLEAN }));
  assert.ok(next.unlockedWords.malam && next.unlockedWords.malum, "the lesson's words unlock");
  assert.deepEqual(next.unlockedWords.maktab, st.unlockedWords.maktab, "a foil is never reviewed");
});

test("L2-2 QA review: Office gloss, tap-to-play only audio, the vowel change in Beat 7, one clue per missed slot, labeled empty cells", () => {
  const steps = buildLessonPlan("L2-2").steps;
  const [, , , decodePlace, , decodeDone, analogy, contrast, , payoff] = steps;
  // Beat 4 captions مَكْتَب with its place meaning; a gloss must be one of the word's vetted meanings.
  assert.ok(decodePlace.kind === "decode" && decodePlace.compareGloss?.maktab === "Office");
  assert.ok(WORDS.maktab.english.split(" / ").includes("Office"));
  // Beats 4 / 6 read a word (not a listening drill), Beats 7 / 8 / 10 never play on entry or on Check.
  assert.ok(decodeDone.kind === "decode");
  for (const s of [analogy, contrast, payoff]) assert.ok("tapOnly" in s && s.tapOnly === true, s.id);
  // Beat 7: the tiles are مَعْلُوم without its و, so the لُ already carries the damma the prompt points out.
  assert.ok(analogy.kind === "analogy");
  assert.equal(analogy.kind === "analogy" && analogy.base[2], letterClusters(WORDS.malum.voweled)[2].text);
  assert.notEqual(letterClusters(WORDS.malam.voweled)[2].text, letterClusters(WORDS.malum.voweled)[2].text, "لَ became لُ");
  assert.equal(analogy.kind === "analogy" && analogy.base.length, 4, "four letters, three gaps, one row");
  // Beat 5: a wrong tap names the slot's letter right away (slot 1 = rightmost), by its glossary term.
  assert.equal(slotClue(0, LETTERS.mim.glyph), "Not that one. Slot 1 needs {mim}.");
  assert.equal(copyText(slotClue(1, LETTERS.ayn.glyph)), "Not that one. Slot 2 needs ʿayn.");
  assert.equal(slotClue(0, "بَ"), "Not that one. Slot 1 needs {ba}.", "a voweled cluster names its base letter");
  // Beat 12: an empty cell says so in words.
  assert.equal(LESSON_UI.familyEmpty, "Not covered here");
  // Beat 11: هٰذَا has a glossary entry, so its phrase tile gets a lookup.
  assert.ok(isGlossaryId("hatha") && GLOSSARY.hatha.arabicSymbol === GLUE_WORDS.hatha.text);
});

test("L2-3: the 12-beat blueprint, in order (preview → ظ / حـ cards + ذَلَّ/ظَلَّ ear contrast → spot ظ → spot حـ → spell حَفِظَ by ear → deduce حَافِظ → place ا → deduce مَحْفُوظ → root spotter → ح-ف-ظ payoff → phrase → ح-ف-ظ family)", () => {
  const { steps, autoTaught } = compileLesson("L2-3");
  assert.deepEqual(autoTaught, [], "the manifest teaches everything itself");
  assert.equal(steps.length, 12);
  const [preview, cards, spotZ, spotH, build, decodePerson, analogy, decodeDone, rootSpot, payoff, phrase, grid] = steps;
  assert.ok(preview.kind === "story" && preview.display.type === "words" && preview.display.wordIds.join() === "hafiza,hafiz,mahfuz", "1: حَفِظَ first (rightmost, played first)");
  assert.ok(preview.kind === "story" && preview.teaches.includes("root:hfz"), "1: the preview's copy names the new root, so it teaches ح-ف-ظ");
  assert.ok(cards.kind === "teach" && cards.card.topic === "letters" && cards.card.letters.join() === "ظ,ح" && cards.card.contrast === "dha" && cards.card.isolatedOnly === true, "2: ظ and ح cards + the ظ ear contrast");
  assert.ok(cards.kind === "teach" && cards.card.topic === "letters" && !cards.card.wordId && !cards.card.dots, "2: no extra widget inside the cards");
  assert.ok(spotZ.kind === "letter_spot" && spotZ.wordId === "hafiza" && spotZ.targets.join() === "2" && spotZ.joined === true && !spotZ.spotlight, "3: tap ظ at the end of حَفِظَ");
  assert.ok(spotH.kind === "letter_spot" && spotH.wordId === "hafiza" && spotH.targets.join() === "0" && spotH.joined === true, "4: tap the start-of-word حـ");
  assert.notEqual(spotZ.kind === "letter_spot" && spotZ.id, spotH.kind === "letter_spot" && spotH.id, "3 / 4: two spots on one word keep unique ids");
  assert.ok(build.kind === "word_build" && build.wordId === "hafiza" && build.bare && build.hideTarget === true && build.meaning === "He guarded / kept safe", "5: spell حَفِظَ by ear");
  assert.ok(decodePerson.kind === "decode" && decodePerson.wordId === "hafiz" && decodePerson.compareWith?.join() === "katib,alim" && decodePerson.plainUntilCheck === true, "6: deduce حَافِظ");
  assert.equal(decodePerson.kind === "decode" && decodePerson.choices?.[decodePerson.correctIndex], "A guardian");
  assert.ok(analogy.kind === "analogy" && analogy.fromId === "hafiza" && analogy.wordId === "hafiz" && analogy.insert === LETTERS.alif.glyph && analogy.tapOnly === true, "7: place the ا (silent on Check)");
  assert.ok(decodeDone.kind === "decode" && decodeDone.wordId === "mahfuz" && decodeDone.compareWith?.join() === "maktub,malum" && decodeDone.plainUntilCheck === true, "8: deduce مَحْفُوظ");
  assert.equal(decodeDone.kind === "decode" && decodeDone.choices?.[decodeDone.correctIndex], "Protected");
  assert.ok(rootSpot.kind === "root_spotter" && rootSpot.wordId === "mahfuz", "9: root spotter on مَحْفُوظ");
  assert.ok(payoff.kind === "payoff_run" && payoff.tapOnly === true && payoff.rounds.map((r) => r.wordId).sort().join() === "hafiz,hafiza,mahfuz", "10: one round per ح-ف-ظ word");
  for (const r of payoff.kind === "payoff_run" ? payoff.rounds : []) assert.deepEqual([...r.options].sort(), ["alim", "fataha", "hafiz", "hafiza", "mahfuz", "malum"], "10: the foils on every round");
  assert.ok(phrase.kind === "story" && phrase.display.type === "phrase" && phrase.display.wordId === "mahfuz" && phrase.teaches.length === 0, "11: the vetted phrase, no new glue word");
  assert.ok(grid.kind === "story" && grid.display.type === "families" && grid.display.families.map((f) => f.rootId).join() === "hfz", "12: the ح-ف-ظ family");
  assert.deepEqual(steps.filter(isGradedStep).map((s) => s.kind), ["letter_spot", "letter_spot", "word_build", "decode", "analogy", "decode", "root_spotter", "payoff_run"]);
  assert.equal(LESSONS.find((l) => l.id === "L2-3")!.kind, "guided");
});

test("L2-3: every line of copy is the human brief, verbatim (Arabic as tokens); popovers only on supporting words", () => {
  const norm = (line: string) => copyText(line).replace(/[‍ـ]/g, "");
  const brief = (line: string) => line.replace(/[‍ـ]/g, "");
  const steps = LESSON_MANIFESTS["L2-3"].steps;
  const want: Array<Partial<Record<"note" | "hint" | "onCorrect" | "footnote", string>> & { choices?: string[] }> = [
    { note: "Time for a new root: ح-ف-ظ, built around guarding and keeping things safe. Tap each word to hear it." },
    { note: "Meet one new letter—ẓāʼ (ظ)—and see how ḥāʼ (ح) changes when it starts a word. Tap each letter to hear it." },
    {
      note: "Tap the ẓāʼ inside حَفِظَ.",
      hint: "Look on the left end of the word for the loop with a tall vertical stick and one dot above it.",
      onCorrect: "Nice—ẓāʼ keeps its tall stick and single dot no matter where it sits in a word.",
    },
    {
      note: "Tap the ḥāʼ inside حَفِظَ.",
      hint: "Look on the right side of the word—at the start, ḥāʼ drops its lower curve and sits flat as حـ with no dots.",
      onCorrect: "Right—without its tail, ḥāʼ sits flat on the line as حـ, still with zero dots.",
    },
    {
      note: "Listen, then tap the letters. Start on the right.",
      footnote: "In pronunciation guides, a dot underneath like ẓ or ḥ marks a deep sound. Even though it's written ẓ, it sounds like a heavy th in standard Arabic—and shifts to a heavy z in many everyday dialects.",
      hint: "Start on the right with ḥāʼ, then fāʼ (from فَتَحَ), and finish on the left with ẓāʼ.",
      onCorrect: "Nice—حَفِظَ means to guard or keep safe, including keeping words safe in your memory.",
    },
    {
      note: "Compare كَاتِب and عَالِم with حَافِظ. Same pattern, new root—what does حَافِظ mean?",
      choices: ["Something protected", "A guardian", "A landmark"],
      hint: "Look at the green alif right after the first root letter—that pattern names the person who does the action.",
      onCorrect: "Exactly—someone who guards or keeps something safe, including someone who has memorized a text by heart.",
    },
    {
      note: "Turn حَفِظَ into the word for guardian by adding one pattern letter.",
      hint: "Drop alif right after ḥāʼ to shift from the action to the person doing it.",
      onCorrect: "Right—adding alif turns the action (حَفِظَ) into the person (حَافِظ).",
    },
    {
      note: "Compare مَكْتُوب and مَعْلُوم with مَحْفُوظ. What does مَحْفُوظ mean?",
      choices: ["A guardian", "He guarded", "Protected"],
      hint: "Look for مَـ at the start and wāw near the end—that pattern describes something already done.",
      onCorrect: "Spot on—something already guarded or kept safe, with ḥāʼ sitting flat in the middle as ـحـ.",
    },
    {
      note: "Tap the three root letters inside مَحْفُوظ.",
      hint: "Skip the pattern letters مَـ at the front and wāw near the end—look for ḥāʼ, fāʼ, and ẓāʼ.",
      onCorrect: "Sharp eye—مَـ and wāw belong to the pattern, and the ح-ف-ظ root sits right between them.",
    },
    {
      note: "Which word did you hear?",
      hint: "Listen for breathy ḥāʼ and heavy ẓāʼ, then check whether you hear short vowels, a long ā, or a long ū.",
      onCorrect: "Got it!",
    },
    {} /* beat 11: the active phrase check, pinned by the phrase-check rollout test */,
    { note: "Tap each word to hear how the same three root letters sound in all three. Next, heavy ẓāʼ comes right back in Lesson 2-4 with one new letter." },
  ];
  assert.equal(steps.length, want.length);
  steps.forEach((spec, i) => {
    const w = want[i];
    const s = spec as typeof spec & { choices?: readonly string[] };
    if (spec.kind === "phrase_read") return;
    for (const key of ["note", "hint", "onCorrect", "footnote"] as const) assert.equal(s[key] && norm(s[key]!), w[key] && brief(w[key]!), `beat ${i + 1} ${key}`);
    assert.deepEqual(s.choices ? [...s.choices] : undefined, w.choices, `beat ${i + 1} choices`);
  });
  // Beat 2's card copy, verbatim (its Arabic as tokens).
  const cards = (steps[1] as Extract<(typeof steps)[number], { kind: "teach_letter" }>).cards!;
  assert.equal(copyText(cards.dha!), "Start with the th in this. Keep your tongue tip at your teeth and draw the back of your tongue slightly back.");
  assert.equal(norm(cards.hha!), brief("You met ḥāʼ at the end of فَتَحَ. At the start or middle of a word, it drops its tail and stays flat: حـ / ـحـ."));
  // Beat 5's footnote spells nothing (no spelling leak before Check).
  assert.ok(!/\p{Script=Arabic}/u.test(copyText(steps[4].footnote!)), "Beat 5 footnote spells nothing");
  // Supporting words are popovers; the drill words never are before Check.
  const plan = buildLessonPlan("L2-3").steps;
  for (const step of plan) assert.deepEqual(wordRefSpoilers(step), [], step.id);
  const preCheck = (i: number) => {
    const s = steps[i] as { note?: string; prompt?: string; footnote?: string };
    return `${s.note ?? ""} ${s.prompt ?? ""} ${s.footnote ?? ""}`;
  };
  for (let i = 0; i < 8; i++) assert.doesNotMatch(preCheck(i), /\{wordref:(hafiz|mahfuz)\}/, `beat ${i + 1}: no popover on a word still to be deduced`);
  assert.doesNotMatch(preCheck(8), /\{wordref:mahfuz\}/, "beat 9: no popover on the Root Spotter word");
  assert.match(preCheck(5), /\{wordref:katib\}.*\{wordref:alim\}/);
  assert.match(preCheck(7), /\{wordref:maktub\}.*\{wordref:malum\}/);
  // Glossary terms by their vetted ids: ظ is letter and glossary term `dha` (never a made-up `zaa`).
  assert.ok(JSON.stringify(steps).includes("{dha}") && !JSON.stringify(steps).includes("{zaa}"));
  assert.ok(!/[0-9](hafiz|mahfuz)/.test(JSON.stringify(steps)), "no chat-slang numerals");
});

test("L2-3 spoilers: Beats 1 / 6 / 8 never give a meaning away (New word tiles and labels, plain ink until Check, no spoiler in the ظ glossary card)", () => {
  const steps = buildLessonPlan("L2-3").steps;
  const [preview, , , , , decodePerson, , decodeDone] = steps;
  // Beat 1: حَفِظَ reads "He guarded"; حَافِظ and مَحْفُوظ read "New word" (also their aria-label: "Hear New word").
  assert.ok(preview.kind === "story" && preview.display.type === "words");
  assert.deepEqual(preview.kind === "story" && preview.display.type === "words" ? preview.display.hideGloss : [], ["hafiz", "mahfuz"]);
  assert.equal(WORDS.hafiza.english, "He guarded");
  assert.equal(LESSON_UI.newWord, "New word");
  // Beats 6 and 8: the new word keeps its colors until Check; no choice line is a popover.
  for (const d of [decodePerson, decodeDone]) {
    assert.ok(d.kind === "decode" && d.plainUntilCheck === true);
    for (const line of d.kind === "decode" ? (d.choices ?? []) : []) assert.deepEqual(wordRefIds(line), []);
  }
  // Root popovers never list a word still to be deduced.
  const at = (i: number) => rootRefInfo("hfz", { known: wordsTaughtBefore("L2-3", steps, i), hidden: new Set([...stepDrillWords(steps[i]), ...wordsDeducedAfter(steps, i)]) }).wordIds;
  assert.deepEqual(at(5), ["hafiza"], "Beat 6");
  assert.deepEqual(at(7), ["hafiza", "hafiz"], "Beat 8");
  // The ظ glossary card shows the ear-contrast word ظَلَّ, never حَافِظ or مَحْفُوظ.
  const dha = GLOSSARY.dha;
  assert.deepEqual([dha.displayName, dha.arabicSymbol, dha.example.arabic, dha.example.caption, dha.audioKey], ["ẓāʼ", "ظ", ["ظَلَّ"], "ẓalla (stayed)", "letter_dha"]);
  for (const id of ["hafiza", "hafiz", "mahfuz"] as const) assert.ok(!JSON.stringify(dha).includes(WORDS[id].voweled), `no ${id} in the ظ card`);
  assert.doesNotMatch(dha.shortDef, /voiced|fricative|emphatic|dental/i, "plain English, no textbook jargon");
});

test("L2-3 ẓ: quote-free in every check (no quotation mark touches ẓ, no quoted word carries it); heavy th card labels; one-character strip symbol", () => {
  assert.deepEqual(transliterationQuoteErrors("'ẓ'").length, 1);
  assert.deepEqual(transliterationQuoteErrors("“ḥāfiẓ”").length, 1);
  assert.deepEqual(transliterationQuoteErrors("the word ḥāfiẓ, said 'heavy'").length, 0);
  assert.deepEqual(transliterationQuoteErrors("Written ẓ in guides."), []);
  assert.ok(soundLabelErrors("'ẓalla'").length > 0);
  assert.deepEqual([letterCardLabel(LETTERS.dha), letterCardLabel(LETTERS.hha)], ["heavy th", "breathy h"]);
  assert.deepEqual([`${LETTERS.dha.name} · ${letterCardLabel(LETTERS.dha)}`, `${LETTERS.hha.name} · ${letterCardLabel(LETTERS.hha)}`], ["ẓāʼ · heavy th", "ḥāʼ · breathy h"]);
  assert.deepEqual([LETTERS.dha.latin, LETTERS.hha.latin], ["ẓ", "ḥ"], "one character each for 390px letter strips");
  assert.deepEqual((["hafiza", "hafiz", "mahfuz"] as const).map(wordTransliteration), ["ḥafiẓa", "ḥāfiẓ", "maḥfūẓ"]);
  // The validator runs the ẓ rule on every copy line: a quoted ẓ in a manifest line fails it.
  const errors: string[] = [];
  const line = "Say 'ẓa' with a heavy th.";
  for (const msg of transliterationQuoteErrors(line)) errors.push(msg);
  assert.equal(errors.length, 1);
});

test("L2-3 ear contrast: ذَلَّ / ظَلَّ is a real minimal pair (owner-supplied words, own clips, pausal TTS), labeled light th / heavy th, tap-to-play only", () => {
  const pair = EAR_CONTRASTS.dha;
  assert.deepEqual([pair.plain.text, pair.hard.text], ["ذَلَّ", "ظَلَّ"]);
  assert.deepEqual([pair.plain.translit, pair.plain.cue, pair.plain.meaning, pair.hard.translit, pair.hard.cue, pair.hard.meaning], ["dhalla", "light th", "yielded", "ẓalla", "heavy th", "stayed"]);
  const [hard, plain] = [letterClusters(pair.hard.text), letterClusters(pair.plain.text)];
  assert.equal(hard[0].base, LETTERS.dha.glyph);
  assert.deepEqual(hard.slice(1).map((c) => c.text), plain.slice(1).map((c) => c.text));
  assert.deepEqual([contrastAudioKey(pair.plain.id), contrastAudioKey(pair.hard.id)], ["contrast_dhalla", "contrast_zalla"]);
  // The verb-final fatha stays: ذَلَّ. / ظَلَّ. (a full stop, no added sukun).
  assert.equal(ttsText(AUDIO_CLIPS_BY_KEY.get("contrast_dhalla")!), "ذَلَّ.");
  assert.equal(ttsText(AUDIO_CLIPS_BY_KEY.get("contrast_zalla")!), "ظَلَّ.");
  for (const key of ["contrast_dhalla", "contrast_zalla", "letter_dha"]) assert.ok(existsSync(`public/audio/${key}.mp3`) && !CLIPS_AWAITING_VOICE.has(key), `${key}.mp3 exists`);
  assert.deepEqual(copyText("{contrast:dhalla} vs. {contrast:zalla}"), "ذَلَّ vs. ظَلَّ");
});

test("L2-3 highlights: semantic roles by base-letter cluster on حَفِظَ, حَافِظ and مَحْفُوظ (root gold, pattern green)", () => {
  const roles = (id: WordId) => wordLetterRoles(id).map((r) => `${r.base}:${r.role}`);
  assert.deepEqual(roles("hafiza"), ["ح:root", "ف:root", "ظ:root"]);
  assert.deepEqual(roles("hafiz"), ["ح:root", "ا:pattern", "ف:root", "ظ:root"]);
  assert.deepEqual(roles("mahfuz"), ["م:pattern", "ح:root", "ف:root", "و:pattern", "ظ:root"]);
  assert.deepEqual(getWordClusterRoles(WORDS.mahfuz.voweled, ROOTS.hfz.letters, { template: wordTemplate("mahfuz") }).map((c) => c.role), ["pattern", "root", "root", "pattern", "root"]);
  // Beat 9: the three root letters sit at clusters 1, 2 and 4 (the middle ـحـ and the final ظ).
  const rootIdx = wordLetterRoles("mahfuz").flatMap((r, i) => (r.role === "root" ? [i] : []));
  assert.deepEqual(rootIdx, [1, 2, 4]);
  const tap = (...idx: number[]) => idx.reduce((s, i) => rootSpotToggle(s, i, 3), { picked: [] as number[], hinted: [] as number[] } as { picked: readonly number[]; hinted: readonly number[] });
  assert.deepEqual(rootSpotResult(tap(1, 2, 4), rootIdx, 3), { ready: true, correct: true });
  assert.deepEqual(rootSpotResult(tap(0, 1, 2), rootIdx, 3), { ready: true, correct: false }, "the pattern مَـ is not a root letter");
  // Beat 8's ـحـ and Beats 2 / 4's حـ are ZWJ-built shapes of the vetted letter.
  assert.equal(formBaseLetters(LETTERS.hha.medial), LETTERS.hha.glyph);
  assert.equal(formBaseLetters(LETTERS.hha.initial), LETTERS.hha.glyph);
  assert.equal(copyText("{middle:hha}"), LETTERS.hha.medial);
});

test("L2-3 Beat 11: الكِتَاب مَحْفُوظ فِي المَكْتَب plays word by word in logical reading order (index 0 first, shown rightmost), existing clips only", async () => {
  const words = phraseWords(WORDS.mahfuz.phraseVoweled);
  assert.deepEqual(words.map((w) => w.index), [0, 1, 2, 3]);
  assert.equal(words[1].token, WORDS.mahfuz.voweled);
  const keys = words.map((w) => w.key!);
  assert.deepEqual(keys, ["passage_L1-P_s2_w0", "mahfuz", "glue_fi", "passage_L1-P_s0_w2"]);
  for (const k of keys) assert.ok(AUDIO_CLIPS_BY_KEY.has(k) && existsSync(`public/audio/${k}.mp3`), `${k} is an existing clip`);
  assert.deepEqual(phraseChunks(words).map((c) => c.text), words.map((w) => w.token), "no joined chunk: no وَ in this phrase");
  const played: string[] = [];
  const marks: Array<number | null> = [];
  const how = await playPhrase(words, { play: async (key) => (played.push(key), "ended"), pause: async () => {}, alive: () => true, onWord: (i) => marks.push(i) });
  assert.deepEqual(played, keys);
  assert.deepEqual(marks, [0, 1, 2, 3, null]);
  assert.equal(how, "done");
  // Old L2-3 introduced no glue word, and L2-P needs only L2-3's words. L2-4 dropped مِنْ: Chapter 3's L3-5 teaches it.
  assert.deepEqual(LESSONS.find((l) => l.id === "L2-3")!.gluesIntroduced, []);
  assert.equal(GLUE_WORDS.min.lessonId, "L3-5");
  assert.deepEqual(LESSONS.find((l) => l.id === "L3-5")!.gluesIntroduced, ["min"]);
  for (const id of ["L2-4", "L2-P"] as LessonId[]) assert.deepEqual(compileLesson(id).autoTaught, [], id);
});

test("L2-3 Beat 12: the ح-ف-ظ family lines up one pattern per row (action, person, already done), every word tap-to-hear with both colors where it has a pattern", () => {
  const beat12 = LESSON_MANIFESTS["L2-3"].steps[11];
  assert.ok(beat12.kind === "family_compare");
  const rows = familyPatternRows(beat12.families);
  assert.deepEqual(rows.map((r) => [r.key, ...r.cells]), [["verb", "hafiza"], ["faail", "hafiz"], ["mafool", "mahfuz"]]);
  assert.deepEqual(rows.slice(1).map((r) => PATTERN_ENTITIES[r.key as "faail"].tagLabel), ["Person", "Already done"]);
  for (const id of beat12.families.flatMap((f) => f.wordIds)) {
    assert.ok(AUDIO_CLIPS_BY_KEY.has(id) && existsSync(`public/audio/${id}.mp3`), `${id} has a clip`);
    if (WORDS[id].pattern) assert.ok(wordLetterRoles(id).some((r) => r.role === "pattern") && wordLetterRoles(id).some((r) => r.role === "root"), id);
  }
});

test("L2-3 polish: Beat 2 frames ذَلَّ / ظَلَّ as ear-only (muted {hatha} subline, light th / heavy th (new) labels); Beat 12 is a root-to-family stack", () => {
  const [beat2, beat12] = [LESSON_MANIFESTS["L2-3"].steps[1], LESSON_MANIFESTS["L2-3"].steps[11]];
  assert.ok(beat2.kind === "teach_letter" && beat2.contrast === "dha");
  assert.equal(beat2.contrastNote, "Just listen for the light vs. heavy th—you've heard the light one in {hatha}.");
  assert.deepEqual(beat2.contrastLabels, { plain: "light th", hard: "heavy th (new)" });
  const card = compileLesson("L2-3").steps.find((st) => st.kind === "teach" && st.card.topic === "letters");
  assert.ok(card?.kind === "teach" && card.card.topic === "letters" && card.card.contrastNote === beat2.contrastNote && card.card.contrastLabels === beat2.contrastLabels);
  // The ḥa card's copy names its start / middle shapes, so only that card shows them (ظ stays isolated-only).
  assert.deepEqual(beat2.forms, { hha: ["start", "middle"] });
  assert.ok(card?.kind === "teach" && card.card.topic === "letters");
  assert.deepEqual(card.card.cardForms, { [LETTERS.hha.glyph]: ["start", "middle"] });
  assert.equal(card.card.isolatedOnly, true);
  // No other lesson opts in: L2-1's strip keeps its `translit (meaning)` captions. (The L1-P and L2-P chapter summaries are stacks too, §12R / §12T.)
  for (const [id, m] of Object.entries(LESSON_MANIFESTS)) if (LESSONS.find((l) => l.id === id)!.chapter <= 2 && id !== "L2-3" && id !== "L2-4") for (const st of m.steps) assert.ok(!("contrastNote" in st) && !("contrastLabels" in st) && !("stack" in st && id !== "L2-P" && id !== "L1-P") && !(st.kind === "teach_letter" && st.forms), `${id} unchanged`);
  assert.ok(beat12.kind === "family_compare" && beat12.stack);
  assert.equal(beat12.stack.subtitle, "Guarding · Keeping safe");
  assert.deepEqual(beat12.families[0].wordIds.map((id) => beat12.stack!.rows[id]), [
    { role: "Action", gloss: "He guarded" },
    { role: "Person", gloss: "A guardian" },
    { role: "Already done", gloss: "Protected" },
  ]);
  const story = compileLesson("L2-3").steps.find((st) => st.kind === "story" && st.display.type === "families");
  assert.ok(story?.kind === "story" && story.display.type === "families" && story.display.stack === beat12.stack);
  assert.equal(story.copy, beat12.note, "the Beat 12 intro copy is unchanged");
});

test("Self-contained copy (rubric §1): no status fragments, no bare-It openers, no meta-filler in lessons, templates or step components", () => {
  // The lint catches the strings it was written for.
  for (const bad of ["Built. It comes back once more at the end.", "Matched.", "Nice! Spotted.", "It means written: it shares the three letters.", "You'll see it again later.", "It comes back at the end of the lesson."]) {
    assert.ok(vagueCopyErrors(bad).length > 0, `flags "${bad}"`);
  }
  // ...and passes natural lines, named lesson bridges and punchy praise.
  for (const ok of ["Nice!", "Got it!", "Right—{word:maktub} means written. In Lesson 2, you'll unlock the rest of this word family.", "You spelled the whole word correctly.", "This letter is {kaf} ({letter:kaf}), and it makes a 'k' sound.", "Next, heavy {dha} comes right back in Lesson 2-4 with one new letter."]) {
    assert.deepEqual(vagueCopyErrors(ok), [], ok);
  }
  // Hardcoded feedback in step components (not reached by the validator) passes the same fragment / filler checks.
  const files = ["exercises/BuildParts.tsx", "exercises/WordBuilder.tsx", "exercises/MorphCraft.tsx", "exercises/ExerciseParts.tsx", "DailyWarmUpModal.tsx", "exercises/MeaningRecall.tsx", "GuidedSteps.tsx", "TeachBeat.tsx", "StepView.tsx", "ReadAlong.tsx", "LessonRunner.tsx"];
  for (const f of files) {
    const src = readFileSync(`src/components/lesson/${f}`, "utf8");
    const literals = [...src.matchAll(/"([^"\n]{3,})"|>([^<>{}\n]{3,})</g)].map((m) => (m[1] ?? m[2]).trim()).filter((t) => /[a-z]/.test(t) && !/^[\w-]+(\s[\w:/[\]!.-]+)*$/.test(t) || /[.!]$/.test(t));
    for (const t of literals) assert.deepEqual(vagueCopyErrors(t).filter((m) => !m.startsWith("opens on")), [], `${f}: "${t}"`);
    assert.ok(!src.includes("comes back once more") && !src.includes("Once more, gently") && !src.includes("this one covers"), f);
  }
  // A clean build shows the lesson's own right-answer line as the headline; the L2-3 Beat 5 line is the locked copy.
  const beat5 = LESSON_MANIFESTS["L2-3"].steps[4];
  assert.ok(beat5.kind === "word_build");
  assert.equal(beat5.onCorrect, "Nice—{wordref:hafiza} means to guard or keep safe, including keeping words safe in your memory.");
  assert.match(readFileSync("src/components/lesson/exercises/WordBuilder.tsx", "utf8"), /headline=\{clean && step\.copy\?\.onCorrect \? <CopyText line=\{step\.copy\.onCorrect\} \/> : undefined\}/);
  assert.equal(LESSON_UI.correct, "Yes, that's the right answer.");
});

test("Answer-box validator: rejects a bare known Arabic word in feedback, a status fragment and narrated UI colour; passes letter demos and pre-check prompts", () => {
  const probe = (copy: Record<string, string>) => {
    const before = validateContent().errors.length;
    checkCopyStrings("answer-box", { kind: "word_build", wordId: "kitab", ...copy });
    return validateContent().errors.slice(before);
  };
  // (a) A known Arabic word in the right-answer feedback must be a popover: typed bare, or as a plain token.
  const typed = probe({ onCorrect: `Right, ${WORDS.kitab.voweled} means book.` });
  assert.ok(typed.some((e) => /answer-box onCorrect: bare Arabic word "كِتَاب" outside a token: use \{wordref:kitab\}/.test(e)), typed.join("\n"));
  const plain = probe({ onCorrect: "Right—{word:kitab} means book." });
  assert.equal(plain.length, 1, plain.join("\n"));
  assert.match(plain[0], /answer-box onCorrect: plain \{word:kitab\} in feedback after Check: use \{wordref:kitab\} so it is a popover/);
  assert.equal(probe({ reveal: "Inside {definite:nazir}, the root is there." }).length, 1, "a plain {definite:id} after Check");
  assert.deepEqual(probe({ onCorrect: "Right—{wordref:kitab} means book.", reveal: "Inside {definiteref:nazir}, the root is there." }), []);
  // ...but a pre-check prompt keeps plain tokens (a popover could spoil), and letter-form demos are never words.
  assert.deepEqual(probe({ prompt: "Spell {word:kitab} from right to left." }), []);
  assert.deepEqual(bareArabicWordErrors("{start:nun} and {middle:nun}, then {cluster:maktab:0}", { postCheck: true }), []);
  assert.deepEqual(bareArabicWordErrors("نـ / ـنـ (opposite of {ba})"), []);
  // (b) A robotic status fragment ("Built.") fails anywhere in a line.
  const built = probe({ onCorrect: "Built. It means book." });
  assert.ok(built.some((e) => /status fragment "Built\."/.test(e)) && built.some((e) => /orphaned "Built\. It"/.test(e)), built.join("\n"));
  for (const word of ["Matched", "Spotted", "Done", "Placed"]) assert.ok(probe({ hint: `${word}. Try the next one.` }).length > 0, word);
  // (c) Narrated UI colour in success feedback fails.
  const gold = probe({ onCorrect: "Nice—the root letters stand out as gold." });
  assert.ok(gold.some((e) => /UI colour narration "stand out as gold"/.test(e)), gold.join("\n"));
  for (const line of ["Shown in green, it's the pattern.", "The root letters are marked in gold."]) assert.ok(uiColorNarrationErrors(line).length > 0, line);
  // (d) Vague filler, (e) quotes touching ʿ / ḥ / ẓ and `Arabic (English)` glosses in feedback.
  assert.ok(probe({ onCorrect: "Nice! You'll meet more at the end." }).some((e) => /meta-filler "at the end"/.test(e)));
  assert.deepEqual(vagueCopyErrors("You met {hha} at the end of {wordref:fataha}."), [], "at the end of a word names a place");
  assert.ok(probe({ onCorrect: "Right, it reads 'ḥāfiẓ'." }).some((e) => /quotation marks touch/.test(e)));
  assert.ok(probe({ hint: "Look at {wordref:katib} (writer)." }).some((e) => /English gloss "\(writer\)"/.test(e)));
  // Every answer box renders through CopyText: the generic headlines and the components' own fallbacks are copy lines.
  const parts = readFileSync("src/components/lesson/exercises/ExerciseParts.tsx", "utf8");
  // The generic line is a fallback only: a step's own feedback (`guidedFeedback`) replaces it (QA-79).
  assert.match(parts, /generic \?\? <CopyText line=\{correct \? LESSON_UI\.correct : LESSON_UI\.wrong\} \/>/);
  assert.match(parts, /if \(isGuidedFeedback\(feedback\) && !headline\)/);
  for (const f of ["exercises/RootSpotter.tsx", "exercises/JoinOrBreak.tsx", "exercises/DotPlacer.tsx", "exercises/MorphCraft.tsx", "exercises/AcousticOrCousin.tsx"]) {
    assert.match(readFileSync(`src/components/lesson/${f}`, "utf8"), /<CopyText[\s\S]*PROMPT_TEMPLATES\.(root_found|joins_yes|dot_reveal|meaning_drift|cousin_root)/, f);
  }
});

test("L2-3 QA review: target letters plain until Check, no visual tell on Beats 6 / 8, silent Check on Beat 7, no game words, separate glossary captions", () => {
  const steps = buildLessonPlan("L2-3").steps;
  const manifest = LESSON_MANIFESTS["L2-3"].steps;
  // Beats 3 and 4 name their target letter by a glossary term, which LetterSpot renders plain until Check.
  for (const i of [2, 3]) {
    const s = steps[i];
    assert.ok(s.kind === "letter_spot" && !s.spotlight);
    const targets = s.kind === "letter_spot" ? s.targets.map((t) => letterByGlyph(letterClusters(WORDS[s.wordId].voweled)[t].base)!.id) : [];
    const named = glossaryTerms(s.kind === "letter_spot" ? s.copy!.prompt! : "").map((t) => t.termId);
    assert.ok(targets.every((id) => isGlossaryId(id) && named.includes(id)), `beat ${i + 1}: the prompt's target term is the one kept plain`);
  }
  // Beats 6 / 8: short, comparable choices with no parenthetical, the answer never first and never in the same slot.
  const [d6, d8] = [steps[5], steps[7]];
  assert.ok(d6.kind === "decode" && d8.kind === "decode");
  const slots = [d6, d8].map((d) => (d.kind === "decode" ? d.correctIndex : -1));
  assert.ok(slots.every((x) => x > 0) && slots[0] !== slots[1], `answer slots ${slots}`);
  for (const d of [d6, d8]) for (const c of d.kind === "decode" ? d.choices! : []) assert.ok(!c.includes("(") && c.split(" ").length <= 2, c);
  // Beat 7 never plays on Check.
  assert.ok(steps[6].kind === "analogy" && steps[6].tapOnly === true);
  // Beat 12 drops the game-like wrap-up ("You just unlocked").
  assert.doesNotMatch(String(manifest[11].note), /unlock/i);
  // Beat 5 never repeats the meaning above its own meaning tile.
  assert.doesNotMatch(String(manifest[4].note), /guard/i);
  // Glossary examples keep the English caption apart from the Arabic (never "هٰذَا البَاب (this door)").
  for (const id of ["hatha", "fi"] as const) assert.ok(GLOSSARY[id].example.caption && !GLOSSARY[id].example.caption!.includes("("), id);
});

test("L2-3 FSRS: the payoff grades حَفِظَ, حَافِظ and مَحْفُوظ; finishing the lesson unlocks all three, foils untouched", () => {
  const steps = buildLessonPlan("L2-3").steps;
  const graded = new Set(steps.flatMap((s) => (s.kind === "payoff_run" ? s.rounds.map((r) => r.wordId) : s.kind === "blind_audio" ? [s.wordId] : [])));
  assert.deepEqual([...graded].sort(), ["hafiz", "hafiza", "mahfuz"]);
  let st = createInitialState();
  for (const id of ["L1-1", "L1-2", "L1-3", "L1-P", "L2-1", "L2-2"] as LessonId[]) st = must(completeLesson(st, id, T0));
  const next = must(completeLesson(st, "L2-3", T0 + 60_000, { hafiza: CLEAN, hafiz: CLEAN, mahfuz: CLEAN }));
  assert.ok(next.unlockedWords.hafiza && next.unlockedWords.hafiz && next.unlockedWords.mahfuz, "the lesson's words unlock");
  assert.deepEqual(next.unlockedWords.malum, st.unlockedWords.malum, "a foil is never reviewed");
});

/* ---------- Lesson 2-4 (§12Q): ن / ر, the النَّاظِر blend, a shadda-safe Root Spotter ---------- */

const AN_NAZIR = "النَّاظِر";

test("L2-4: النَّاظِر is a vetted definite form (a token of نَاظِر's own phrase), voiced as al_nazir with its pausal TTS text", () => {
  assert.equal(definiteForm("nazir"), AN_NAZIR);
  assert.ok(splitArabicTokens(WORDS.nazir.phraseVoweled).includes(AN_NAZIR), "a pure split of the vetted phrase");
  assert.equal(definiteAudioKey("nazir"), "al_nazir");
  assert.equal(ttsText(AUDIO_CLIPS_BY_KEY.get("al_nazir")!), "النَّاظِرْ.");
  assert.ok(existsSync("public/audio/al_nazir.mp3"));
  assert.equal(definiteAudioKey("katib"), "passage_L1-P_s1_w0", "الكَاتِب reuses its L1-P passage clip (no new clip)");
  assert.equal(definiteTransliteration("nazir"), "an-nāẓir");
  assert.equal(definiteTransliteration("katib"), "al-kātib");
  assert.equal(definiteForm("hafiza"), null, "a word with no vetted الـ form has none");
});

test("L2-4: النَّاظِر clusters by base letter: shadda + fatha stay on their ن (one cluster), never split by UTF-16 unit", () => {
  const clusters = letterClusters(AN_NAZIR);
  assert.deepEqual(clusters.map((c) => c.base), ["ا", "ل", "ن", "ا", "ظ", "ر"]);
  assert.equal(clusters[2].text, "نَّ", "ن + fatha + shadda is ONE cluster");
  assert.equal(clusters.map((c) => c.text).join(""), AN_NAZIR, "a pure split: the clusters rebuild the word");
  assert.equal(segmentLetters(AN_NAZIR).length, 6);
});

test("L2-4 Beat 9: the Root Spotter separates the article ا (index 0) from the pattern ا (index 3) by position, hint-safe on a full tray", () => {
  const roles = wordLetterRoles("nazir", AN_NAZIR);
  assert.deepEqual(roles.map((r) => r.role), ["prefix", "prefix", "root", "pattern", "root", "root"]);
  // The RootSpotter's own call (word + root letters + template) agrees.
  assert.deepEqual(getWordClusterRoles(AN_NAZIR, ROOTS.nzr.letters, { template: wordTemplate("nazir") }).map((c) => c.role), roles.map((r) => r.role));
  const rootIdx = roles.flatMap((r, i) => (r.role === "root" ? [i] : []));
  assert.deepEqual(rootIdx, [2, 4, 5]);
  assert.equal(roles[0].text.normalize(), roles[3].text.normalize().replace(/[ً-ٟ]/g, ""), "the two ا are the same letter");
  const step = buildLessonPlan("L2-4").steps[8];
  assert.ok(step.kind === "root_spotter" && step.wordId === "nazir" && step.text === AN_NAZIR && step.audioKey === "al_nazir");
  const size = 3;
  const tap = (...idx: number[]) => idx.reduce((st, i) => rootSpotToggle(st, i, size), { picked: [] as number[], hinted: [] as number[] } as { picked: readonly number[]; hinted: readonly number[] });
  assert.deepEqual(rootSpotResult(tap(2, 4, 5), rootIdx, size), { ready: true, correct: true });
  assert.deepEqual(rootSpotResult(tap(0, 4, 5), rootIdx, size), { ready: true, correct: false }, "the article ا is not a root letter");
  assert.deepEqual(rootSpotResult(tap(3, 4, 5), rootIdx, size), { ready: true, correct: false }, "the pattern ا is not a root letter");
  assert.deepEqual(rootSpotResult(tap(1, 4, 5), rootIdx, size), { ready: true, correct: false }, "the silent ل is not a root letter");
  // Hint on a full tray (article ا + pattern ا + ظ) drops the latest wrong pick (the pattern ا) for the next root letter (نّ).
  const hinted = rootSpotHint(tap(0, 3, 4), rootIdx, size);
  assert.deepEqual(hinted, { picked: [0, 4], hinted: [2] });
  assert.equal(rootSpotSelected(hinted).length, size);
  const twice = rootSpotHint(hinted, rootIdx, size);
  assert.deepEqual(twice, { picked: [4], hinted: [2, 5] });
  assert.deepEqual(rootSpotResult(twice, rootIdx, size), { ready: true, correct: true });
});

test("L2-4 Beats 1 / 5 / 8: no deduction spoiler in preview labels, aria-labels, glossary examples or pre-Check copy", () => {
  const steps = buildLessonPlan("L2-4").steps;
  const [preview, , , , decodeNazir, , , decodeManzar] = steps;
  // Beat 1: the two words deduced later show as "New word" (label and aria-label), only نَظَرَ keeps its meaning.
  assert.ok(preview.kind === "story" && preview.display.type === "words");
  assert.deepEqual(preview.display.wordIds, ["nazara", "nazir", "manzar"]);
  assert.deepEqual(preview.display.hideGloss, ["nazir", "manzar"]);
  assert.match(readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8"), /const english = hideGloss\?\.includes\(id\) \? LESSON_UI\.newWord : w\.english;[\s\S]{0,600}aria-label=\{badge \? UI_COPY\.common\.hearMysteryWord : uiText\(UI_COPY\.common\.hear, \{ what: english \}\)\}/);
  // A mystery badge only ever stands in for a hidden word, and its accessible name names no meaning.
  assert.match(readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8"), /const badge = mystery && hideGloss\?\.includes\(id\);/);
  // Beats 5 / 8: the new word is captioned (and so aria-labelled) "New word"; it stays ink until Check.
  const decodeSrc = readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8");
  // After Check it shows its real meaning (the right choice), never before.
  assert.match(decodeSrc, /<PatternWord wordId=\{step\.wordId\} caption=\{ex\.checked \? answered : LESSON_UI\.newWord\} showRoot plain=\{plain\} size="[^"]+" \/>/);
  // The new word's card is labelled by its caption ("New word"); only known comparison words (lookup) get a popover.
  const patternWordSrc = readFileSync("src/components/lesson/PatternWord.tsx", "utf8");
  assert.match(patternWordSrc, /const label = caption \?\? WORDS\[wordId\]\.english;/);
  assert.match(patternWordSrc, /aria-label=\{lookup \? undefined : label\}/);
  const answers: Record<string, RegExp> = { nazir: /observer|watcher|onlooker/i, manzar: /view|scene|sight/i };
  for (const [step, wordId, compare, answer] of [
    [decodeNazir, "nazir", ["katib", "hafiz"], "An observer"],
    [decodeManzar, "manzar", ["maktab", "malam"], "A view"],
  ] as const) {
    assert.ok(step.kind === "decode" && step.wordId === wordId && step.plainUntilCheck === true, wordId);
    assert.deepEqual(step.compareWith, compare);
    if (wordId === "manzar") assert.deepEqual(step.compareGloss, { maktab: "Office" }, "the place sense of مَكْتَب, as in L2-2");
    assert.equal(step.choices![step.correctIndex], answer);
    assert.notEqual(step.correctIndex, 0, `${wordId}: the answer is never the first choice`);
    assert.deepEqual(wordRefSpoilers(step), [], `${wordId}: no popover on the word to deduce`);
    for (const line of [step.copy?.intro, step.copy?.prompt]) if (line) assert.doesNotMatch(copyText(line), answers[wordId], `${wordId}: "${line}"`);
    for (const id of compare) assert.doesNotMatch(step.compareGloss?.[id] ?? WORDS[id].english, answers[wordId], `${id}'s caption`);
    // A glossary term in the pre-Check lines never shows the word to deduce as its example.
    for (const line of [step.copy?.intro, step.copy?.prompt]) {
      for (const { termId } of glossaryTerms(line ?? "")) {
        assert.ok(!GLOSSARY[termId as keyof typeof GLOSSARY].example.arabic.some((a) => a.includes(WORDS[wordId].voweled)), `${wordId}: {${termId}} example`);
      }
    }
  }
  // The ن / ر glossary examples are نَظَرَ (built and glossed in Beat 4), never a word deduced in Beat 5 or 8.
  for (const id of ["nun", "ra"] as const) {
    assert.deepEqual(GLOSSARY[id].example.arabic, [WORDS.nazara.voweled]);
    assert.ok(!GLOSSARY[id].example.arabic.some((a) => a.includes(WORDS.nazir.voweled) || a.includes(WORDS.manzar.voweled)));
  }
  // The preview never shows a meaning: its hidden words stay hidden in every pre-Check aria-label in the dump.
  assert.equal(LESSON_UI.newWord, "New word");
});

test("L2-4 Beat 7: hear نَاظِر or النَّاظِر, pick which played (Arabic + English option, fixed order, tap-to-play)", () => {
  const step = buildLessonPlan("L2-4").steps[6];
  assert.ok(step.kind === "article_contrast" && step.wordId === "nazir");
  assert.deepEqual(step.options, ["bare", "definite"]);
  assert.equal(step.options[step.correctIndex], "definite");
  assert.equal(step.tapOnly, true, "nothing plays as the drill opens, even with auto-play on");
  assert.ok(stepConcepts(step).requires.includes("article:sun"), "the blend is taught first (Beat 6)");
  const blend = buildLessonPlan("L2-4").steps[5];
  assert.ok(blend.kind === "teach" && blend.card.topic === "sun_letter" && blend.card.contrastWith === "katib");
  assert.deepEqual(blend.card.contrastLabels, { plain: "Hear the l", hard: "Hold the n" });
});

test("L2-4 Beat 11: هٰذَا مَنْظَر مَعْلُوم plays word by word in logical reading order (index 0 first, shown rightmost), existing clips only", async () => {
  const step = buildLessonPlan("L2-4").steps[10];
  assert.ok(step.kind === "story" && step.display.type === "phrase" && step.display.wordId === "manzar");
  const words = phraseWords(WORDS.manzar.phraseVoweled);
  assert.deepEqual(words.map((w) => w.token), [GLUE_WORDS.hatha.text, WORDS.manzar.voweled, WORDS.malum.voweled]);
  assert.deepEqual(words.map((w) => w.key), ["glue_hatha", "manzar", "malum"]);
  for (const w of words) assert.ok(AUDIO_CLIPS_BY_KEY.has(w.key!) && existsSync(`public/audio/${w.key}.mp3`), `${w.key} is an existing clip`);
  const played: string[] = [];
  const marks: Array<number | null> = [];
  const how = await playPhrase(words, { play: async (key) => (played.push(key), "ended"), pause: async () => {}, alive: () => true, onWord: (i) => marks.push(i) });
  assert.deepEqual(played, ["glue_hatha", "manzar", "malum"]);
  assert.deepEqual(marks, [0, 1, 2, null]);
  assert.equal(how, "done");
  // No glue word is new: L2-P needs nothing from L2-4 (مِنْ and مِنْظَار left the path).
  assert.deepEqual(LESSONS.find((l) => l.id === "L2-4")!.gluesIntroduced, []);
  assert.deepEqual(compileLesson("L2-4").autoTaught, []);
});

test("L2-4 Beat 12: a root-to-family stack (Action / Person / Place), the Person row shows النَّاظِر with its own clip and roles", () => {
  const beat12 = LESSON_MANIFESTS["L2-4"].steps[11];
  assert.ok(beat12.kind === "family_compare" && beat12.stack);
  assert.equal(beat12.stack.subtitle, "Looking · Seeing");
  assert.deepEqual(beat12.families[0].wordIds.map((id) => beat12.stack!.rows[id]), [
    { role: "Action", gloss: "He looked" },
    { role: "Person", gloss: "The observer", definite: true },
    { role: "Place pattern", gloss: "A view" },
  ]);
  assert.deepEqual(familyPatternRows(beat12.families).map((r) => [r.key, ...r.cells]), [["verb", "nazara"], ["faail", "nazir"], ["mafal", "manzar"]]);
  const story = compileLesson("L2-4").steps.find((st) => st.kind === "story" && st.display.type === "families");
  assert.ok(story?.kind === "story" && story.display.type === "families" && story.display.stack === beat12.stack);
  assert.equal(story.copy, beat12.note);
  // The definite row: الـ plain ink, نّ ظ ر gold, the ا green, and the al_nazir clip; the others keep their own clips.
  assert.deepEqual(wordLetterRoles("nazir", definiteForm("nazir")!).map((r) => r.role), ["prefix", "prefix", "root", "pattern", "root", "root"]);
  for (const id of ["nazara", "manzar"] as const) assert.ok(AUDIO_CLIPS_BY_KEY.has(id) && wordLetterRoles(id).some((r) => r.role === "root"), id);
  const src = readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8");
  assert.match(src, /const key = \(definite \? definiteAudioKey\(id\) : null\) \?\? wordAudioKey\(id\);/);
  assert.match(src, /aria-label=\{uiText\(UI_COPY\.common\.hear, \{ what: row \? copyText\(row\.gloss\) : WORDS\[id\]\.english \}\)\}/, "the label reads the row's own gloss");
});

test("L2-4: ر's joining rule is taught by its own card (joins: [ra]); the human copy is verbatim", () => {
  const m = LESSON_MANIFESTS["L2-4"].steps;
  assert.equal(m.length, 12);
  const beat2 = m[1];
  assert.ok(beat2.kind === "teach_letter");
  assert.deepEqual(beat2.letters, ["nun", "ra"]);
  assert.deepEqual(beat2.joins, ["ra"]);
  assert.deepEqual(beat2.forms, { nun: ["start", "middle"] });
  const card = compileLesson("L2-4").steps[1];
  assert.ok(card.kind === "teach" && card.card.topic === "letters");
  assert.ok(stepConcepts(card).teaches.includes(`join:${LETTERS.ra.glyph}`));
  assert.deepEqual(m.map((st) => st.kind), [
    "preview", "teach_letter", "letter_spot", "word_build", "decode_word", "teach_sun_letter",
    "article_contrast", "decode_word", "root_spot", "payoff", "phrase_read", "family_compare",
  ]);
  assert.equal(beat2.cards?.ra, "A light, quick tap of the tip of your tongue—like the quick tt in butter. Like {alif} and {waw}, {ra} connects on the right but leaves a clean break after it.");
  assert.equal(m[5].note, "When {al} sits before {nun}, you skip the {lam} sound and go straight to {nun}—so {definite:nazir} sounds like an-nāẓir, not al-nāẓir. The small w-shaped mark above {nun} tells you to hold the n a little longer.");
  assert.equal(m[11].note, "You just completed the {root:nzr} family and finished every new {root} in Chapter 2. Next up, you'll read a short Arabic passage combining everything you've learned so far.");
  // Every transliteration is quote-free (no quote touches ẓ).
  for (const id of ["nazara", "nazir", "manzar"] as const) assert.doesNotMatch(wordTransliteration(id), /['"‘’“”]/, id);
  assert.deepEqual((["nazara", "nazir", "manzar"] as const).map(wordTransliteration), ["naẓara", "nāẓir", "manẓar"]);
});


test("L2-4 QA review: spoiler-safe build hint, one sound per blend label, one shapes strip, a whole-pattern why, one meaning for مَنْظَر, a cue per payoff round", () => {
  const m = LESSON_MANIFESTS["L2-4"].steps;
  const steps = buildLessonPlan("L2-4").steps;
  // Beat 4: a short prompt; the ن card in the hint never shows نَظَرَ while it is being spelled (the drill word is hidden).
  assert.equal(m[3].note, "Listen, then fill the slots from right to left.");
  assert.ok(stepDrillWords(steps[3]).has("nazara"));
  assert.deepEqual(GLOSSARY.nun.example.wordIds, ["nazara"]);
  const glossSrc = readFileSync("src/components/ui/GlossaryTerm.tsx", "utf8");
  assert.match(glossSrc, /const spoils = blocked \|\| \(entry\.example\.wordIds \?\? \[\]\)\.some\(\(id\) => hidden\?\.has\(id\)\);/);
  // Beat 2: the ن card copy no longer repeats its shapes inline; since QA-66 each card carries its own picked shapes at its foot.
  const beat2 = m[1];
  assert.ok(beat2.kind === "teach_letter" && !/\{(start|middle):nun\}/.test(beat2.cards?.nun ?? ""));
  const teachSrc = readFileSync("src/components/lesson/TeachBeat.tsx", "utf8");
  assert.match(teachSrc, /<LetterPlate key=\{l\} letter=\{l\} note=\{cardNotes\?\.\[l\]\} isolatedOnly=\{isolatedOnly\} forms=\{cardForms\?\.\[l\]\} showDots=\{Boolean\(family\) && !familyRow\} compact=\{Boolean\(contrast\)\} \/>/);
  assert.doesNotMatch(teachSrc, /LetterShapesStrip/, "no full-width strip under both cards");
  assert.match(teachSrc, /className="mt-auto flex flex-col items-center gap-1\.5 border-t border-line pt-2\.5" data-qa="letter-shapes"/, "centered at the card's foot");
  // Beats 6-7: the l is not heard, only the n is held; one note, no footnote.
  const blend = m[5];
  assert.ok(blend.kind === "teach_sun_letter" && blend.footnote === undefined);
  assert.doesNotMatch(blend.note ?? "", /silent|blend|doubl/i);
  for (const line of [m[6].hint, m[6].onCorrect]) assert.doesNotMatch(line ?? "", /doubled|an-n /i);
  // Beat 5: the why names the whole pattern (long ā, short i), never "adding alif"; the answer is short.
  assert.match(m[4].onCorrect ?? "", /long ā then short i/);
  assert.doesNotMatch(m[4].onCorrect ?? "", /adding \{alif\}/);
  // Beats 8 / 11 / 12: مَنْظَر is "view" everywhere (lexicon, decode answer, stack row); the Office popover matches its card.
  assert.equal(WORDS.manzar.english, "View");
  assert.equal(wordRefInfo("maktab", "Office").meaning, "office");
  assert.match(readFileSync("src/components/lesson/LessonRunner.tsx", "utf8"), /currentStep\.kind === "decode"\s*\?\s*currentStep\.compareGloss\s*:\s*currentStep\.kind === "story" && currentStep\.display\.type === "pattern"\s*\?\s*currentStep\.display\.compareGloss/, "a decode or pattern-note caption is also its popovers' meaning");
  assert.match(readFileSync("src/components/ui/WordRef.tsx", "utf8"), /const gloss = useCopyScope\(\)\.glosses\?\.\[wordId\];/);
  // Beat 10: each round has its own cue; the shared hint is gone.
  const payoff = steps[9];
  assert.ok(payoff.kind === "payoff_run" && payoff.roundHints && payoff.copy?.wrongHint === undefined);
  for (const r of payoff.rounds) assert.ok(payoff.roundHints[r.wordId], r.wordId);
  assert.match(payoff.roundHints.nazara ?? "", /short a/);
  assert.match(payoff.roundHints.nazir ?? "", /held n/);
  assert.match(payoff.roundHints.manzar ?? "", /ma-/);
  assert.throws(() => compileManifest({ id: "L2-4", steps: [{ kind: "payoff", words: ["nazara"], roundHints: { nazir: "Listen again." } }] }), /roundHints names nazir/);
  // Beat 9: the owner's line, verbatim (النَّاظِر as its token).
  assert.equal(m[8].onCorrect, "Nice work—even with {al} at the front and {alif} in the middle, the core {root:nzr} root is right there inside {definiteref:nazir}.");
});

test("Rubric: describe the Arabic, not the UI paint (no highlight colors narrated in any right-answer line)", () => {
  for (const [id, manifest] of Object.entries(LESSON_MANIFESTS)) {
    manifest.steps.forEach((st, i) => assert.doesNotMatch(st.onCorrect ?? "", /\b(gold|golden|green)\b/i, `${id} beat ${i + 1}`));
  }
});


/* ---------- Mini-passages: the 6-beat progressive story with the Root lens (SPEC §12T) ---------- */

/** A read-along chunk's highlight roles (the reader colors each of its words by the shared rule). */
const chunkRoles = (chunk: PhraseChunk) => chunk.words.flatMap((w) => phraseTokenRoles(w.token));

const L2P_STORY = [
  { text: "النَّاظِر فِي المَعْلَم", english: "The observer is at the landmark.", keys: ["al_nazir", "glue_fi", "passage_L2-P_s2_w2"] },
  { text: "الكِتَاب مَحْفُوظ فِي المَعْلَم", english: "The book is protected at the landmark.", keys: ["passage_L1-P_s2_w0", "mahfuz", "glue_fi", "passage_L2-P_s2_w2"] },
  { text: "فَتَحَ النَّاظِر وَ الكَاتِب الكِتَاب", english: "The observer and the writer opened the book.", keys: ["fataha", "al_nazir", "wa_al_katib", "passage_L1-P_s2_w0"] },
] as const;

/** The story part of a mini-passage: its framing card, its sentence beats, its victory read and its summary. */
function storyBeats(lessonId: "L1-P" | "L2-P") {
  const steps = compileLesson(lessonId).steps;
  const frame = steps.findIndex((st) => st.kind === "story" && st.display.type === "roots");
  return { steps, frame, story: steps.slice(frame) };
}

test("L2-P: the exact 6-beat progressive story, the owner's copy verbatim, nothing auto-taught and nothing graded", () => {
  const m = LESSON_MANIFESTS["L2-P"].steps;
  assert.deepEqual(m.map((st) => st.kind), ["preview", "sentence_read", "sentence_read", "sentence_read", "story_read", "family_compare"]);
  assert.deepEqual(m.map((st) => st.note), [
    "Read a three-sentence Chapter 2 scene one line at a time, with the Root lens if you want a hint. Answer two quick checks, then reveal the English for the whole scene.",
    "Read the first line from right to left. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
    "Read the next line from right to left to see what happens next. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
    "Read the final line from right to left to see how the scene ends. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
    "Read the full scene from start to finish. Listen straight through, toggle the Root lens, or reveal the English to double-check every line.",
    "Chapter 2 complete—you just read a connected Arabic passage built from roots and patterns you can now break down on sight.",
  ]);
  const compiled = compileLesson("L2-P");
  assert.equal(compiled.steps.length, 6);
  assert.deepEqual(compiled.autoTaught, []);
  assert.equal(compiled.steps.filter(isGradedStep).length, 0, "a reading lesson grades nothing (no FSRS signal, nothing re-queued)");
  assert.deepEqual(compiled.steps.map((st) => (st.kind === "story" ? `story:${st.display.type}` : st.kind === "story_sentence" ? `beat:${st.index}${st.check ? "+check" : ""}` : st.kind)), [
    "story:roots", "beat:0+check", "beat:1", "beat:2+check", "story:story", "story:families",
  ]);
  // Beat 1 names the three Chapter 2 roots (needs them, teaches nothing) and shows no word of the story.
  const opener = compiled.steps[0];
  assert.ok(opener.kind === "story" && opener.display.type === "roots");
  assert.deepEqual(opener.display.rootIds, ["alm", "hfz", "nzr"]);
  assert.deepEqual(stepConcepts(opener), { teaches: [], requires: ["root:alm", "root:hfz", "root:nzr"] });
  // Beats 2–4: one story sentence each, in order, with their eyebrows; a light check under the first and the last.
  compiled.steps.slice(1, 4).forEach((st, i) => {
    assert.ok(st.kind === "story_sentence" && st.index === i && st.lessonId === "L2-P", `beat ${i + 2}`);
    assert.equal(st.kind === "story_sentence" && st.eyebrow, `Sentence ${i + 1} of 3`);
  });
  const [, q1, , q2] = compiled.steps;
  assert.ok(q1.kind === "story_sentence" && q1.check && q2.kind === "story_sentence" && q2.check);
  assert.equal(q1.check.choices[q1.check.correctIndex], "At the landmark");
  assert.equal(q2.check.choices[q2.check.correctIndex], "The observer and the writer");
  assert.deepEqual([copyText(q1.check.copy.prompt!), copyText(q2.check.copy.prompt!)], ["Where does this first line take place?", "Who opened the book?"]);
});

test("L2-P story: three vetted sentences, every word unlocked in Chapters 1–2, every clip already on disk, وَ never a tile of its own", () => {
  assert.deepEqual(STORIES["L2-P"]!.sentences.map((s) => [s.text, s.english]), L2P_STORY.map((s) => [s.text, s.english]));
  const known = conceptsAfter("L2-4");
  // Every word only from L1-1..L2-4 (with الـ taught in L1-2, glue فِي in L1-2, وَ in L2-1, and the an-nāẓir blend in L2-4).
  const pathWords = new Set(LESSONS.filter((l) => l.id !== "L2-P").flatMap((l) => l.wordIds));
  for (const { text } of L2P_STORY) {
    for (const token of splitArabicTokens(text)) {
      const glue = Object.values(GLUE_WORDS).find((g) => g.text === token);
      const { stem } = splitDefiniteArticle(token);
      const word = WORD_IDS.find((id) => WORDS[id].voweled.replace(/ّ/gu, "") === stem.replace(/ّ/gu, ""));
      assert.ok(glue ? known.has(`glue:${glue.id}`) : word && pathWords.has(word) && known.has(`word:${word}`), `${token} is unlocked by L2-4`);
      if (hasDefiniteArticle(token)) assert.ok(known.has("article") && (!isSunLetterArticle(token) || known.has("article:sun")), `${token}: الـ (and its sun-letter blend) taught`);
    }
  }
  assert.equal(L2P_STORY[0].text.split(" ")[0], definiteForm("nazir"), "النَّاظِر keeps its shadda + fatha, exactly as vetted");
  // Every word plays an existing clip; the joined وَالكَاتِب plays its own natural clip, never a lone وَ.
  for (const { text, keys } of L2P_STORY) {
    const chunks = phraseChunks(phraseWords(text));
    assert.ok(chunks.every((c) => c.text !== GLUE_WORDS.wa.text), `${text}: no standalone وَ tile`);
    assert.deepEqual(chunkPlayback(chunks).map((w) => w.key), [...keys]);
    for (const key of keys) assert.ok(AUDIO_CLIPS_BY_KEY.has(key) && existsSync(`public/audio/${key}.mp3`), `${key} is an existing clip`);
  }
  const joined = phraseChunks(phraseWords(L2P_STORY[2].text))[2];
  assert.deepEqual([joined.text, joined.key, joined.words.map((w) => w.token)], [`${GLUE_WORDS.wa.text}الكَاتِب`, "wa_al_katib", [GLUE_WORDS.wa.text, "الكَاتِب"]]);
  // The story adds no clip: النَّاظِر keeps `al_nazir` (definite forms are keyed before story words).
  assert.equal(definiteAudioKey("nazir"), "al_nazir");
  assert.ok(!AUDIO_CLIPS.some((c) => c.key.startsWith("story_L2-P")), "no new story clip");
  assert.deepEqual([...CLIPS_AWAITING_VOICE], []);
});

test("Mini-passage playback: each sentence beat plays its sentence word 0 → last (shown rightmost first); the victory read plays every sentence in order", async () => {
  for (const id of ["L1-P", "L2-P"] as const) {
    const { story } = storyBeats(id);
    const sentences = STORIES[id]!.sentences;
    const beats = story.filter((st) => st.kind === "story_sentence");
    assert.deepEqual(beats.map((st) => st.kind === "story_sentence" && st.index), sentences.map((_, i) => i), `${id}: one beat per sentence, in order`);
    for (const st of beats) {
      if (st.kind !== "story_sentence") continue;
      const words = phraseWords(sentences[st.index].text);
      assert.equal(words.map((w) => w.token).join(" "), sentences[st.index].text, "never reversed for layout");
      const chunks = phraseChunks(words);
      assert.ok(chunks.every((c) => c.text !== GLUE_WORDS.wa.text), `${id} sentence ${st.index + 1}: no standalone وَ tile`);
      const played: string[] = [];
      const marks: Array<number | null> = [];
      await playPhrase(chunkPlayback(chunks), { play: async (key) => (played.push(key), "ended"), pause: async () => {}, alive: () => true, onWord: (n) => marks.push(n) });
      assert.deepEqual(played, chunkPlayback(chunks).map((w) => w.key), `${id} beat ${st.index + 2}: word 0 first`);
      if (id === "L2-P") assert.deepEqual(played, [...L2P_STORY[st.index].keys]);
      assert.deepEqual(marks.at(-1), null);
      assert.deepEqual(marks.slice(0, -1), [...marks.slice(0, -1)].sort((a, b) => (a ?? 0) - (b ?? 0)), "marks run in reading order");
    }
  }
  const victory = storyBeats("L2-P").story.find((st) => st.kind === "story" && st.display.type === "story");
  assert.ok(victory?.kind === "story" && victory.display.type === "story" && victory.display.fullPassage && victory.display.rootLens);
  const played: string[] = [];
  const marks: Array<{ sentence: number; index: number } | null> = [];
  const pauses: number[] = [];
  const how = await playPassage(
    STORIES["L2-P"]!.sentences.map((s) => chunkPlayback(phraseChunks(phraseWords(s.text)))),
    { play: async (key) => (played.push(key), "ended"), pause: async (ms) => void pauses.push(ms), alive: () => true, onWord: (mark) => marks.push(mark) },
  );
  assert.equal(how, "done");
  assert.deepEqual(played, L2P_STORY.flatMap((s) => [...s.keys]));
  assert.deepEqual(marks.slice(0, 3), [{ sentence: 0, index: 0 }, { sentence: 0, index: 1 }, { sentence: 0, index: 2 }]);
  assert.equal(marks.at(-1), null);
  assert.equal(pauses.filter((ms) => ms === SENTENCE_GAP_MS).length, 2, "a pause between sentences");
  // A cut-off clip stops the whole passage and clears the mark.
  const stopped: string[] = [];
  const cut = await playPassage([[{ index: 0, token: "x", key: "a" }], [{ index: 0, token: "y", key: "b" }]], { play: async (key) => (stopped.push(key), "aborted"), pause: async () => {}, alive: () => true, onWord: () => {} });
  assert.deepEqual([cut, stopped], ["cancelled", ["a"]]);
});

test("Mini-passages: the 6-beat progressive story in both L1-P and L2-P, no full-sentence English before the victory read", () => {
  for (const id of ["L1-P", "L2-P"] as const) {
    const { story } = storyBeats(id);
    const count = STORIES[id]!.sentences.length;
    // Framing → one beat per sentence → the victory read → the root-to-family summary.
    assert.deepEqual(
      story.map((st) => (st.kind === "story" ? st.display.type : st.kind)),
      ["roots", ...Array.from({ length: count }, () => "story_sentence"), "story", "families"],
      id,
    );
    const beats = story.filter((st): st is Extract<LessonStep, { kind: "story_sentence" }> => st.kind === "story_sentence");
    // Two light checks as the scene unfolds: under the first line and under the last; the lines between breathe.
    assert.deepEqual(beats.map((b) => Boolean(b.check)), beats.map((_, i) => i === 0 || i === count - 1), `${id}: checks on the first and last line only`);
    // Every beat is ungraded and its prompt points to tap-to-hear and the Root lens.
    for (const b of beats) {
      assert.ok(!isGradedStep(b));
      assert.match(copyText(b.copy), /Tap any word to hear it, or toggle the Root lens if you want a nudge\.$/, `${id} beat ${b.index + 2}`);
    }
    // Beat 1 tells the learner what to expect in two short sentences: line by line, the optional lens, two checks, the English reveal.
    const frame = story[0];
    assert.ok(frame.kind === "story");
    assert.match(copyText(frame.copy), /^Read a (three|four)-sentence Chapter \d scene one line at a time, with the Root lens if you want a hint\. Answer two quick checks, then reveal the English for the whole scene\.$/);
    assert.ok(copyText(frame.copy).split(/\s+/).length <= 32, `${id}: the framing stays short`);
    assert.equal(copyText(frame.copy).includes(count === 4 ? "four-sentence" : "three-sentence"), true, `${id}: the framing names the right length`);
  }
  // Rendering: a sentence beat never shows English or an English toggle; the victory read starts with English hidden.
  const src = readFileSync("src/components/lesson/ReadAlong.tsx", "utf8");
  const beat = src.slice(src.indexOf("function StoryContext"), src.indexOf("/* ---------- The whole story (story_read)"));
  assert.ok(beat.includes("export function StoryBeat") && beat.includes("function StoryQuestion"));
  assert.doesNotMatch(beat, /EnglishToggle|\.english\b|setEnglish|showEnglish/);
  const plate = src.slice(src.indexOf("function SentencePlate"), src.indexOf("function WordPair"));
  assert.doesNotMatch(plate, /EnglishToggle|english|setShown/);
  assert.match(src, /const \[english, setEnglish\] = useState\(false\);/);
  // Earlier lines are dimmed above the active one, as plain text (not more buttons to tap).
  const context = src.slice(src.indexOf("function StoryContext"), src.indexOf("export function StoryBeat"));
  assert.match(context, /opacity-70/);
  assert.doesNotMatch(context, /CeramicButton|onClick/);
  assert.match(src, /const context = sentences\.slice\(0, step\.index\)/);
  assert.deepEqual([LESSON_UI.hearStorySentence, LESSON_UI.hearPassage, LESSON_UI.showEnglish, LESSON_UI.hideEnglish], ["Hear the sentence", "Hear the whole story", "Show English", "Hide English"]);
});

test("Root lens: off at first everywhere, gold roots + green patterns and the “● Root ● Pattern” key only while on, a tapped word peeks at its root (never its English)", () => {
  const src = readFileSync("src/components/lesson/ReadAlong.tsx", "utf8");
  const lens = src.slice(src.indexOf("function useRootLens"), src.indexOf("export function RootLensToggle"));
  assert.match(lens, /const \[on, setOn\] = useState\(false\);/, "the lens starts off");
  assert.match(lens, /if \(on\) setPeek/, "a tap peeks only while the lens is on");
  // The pill: aria-pressed, a stable accessible name, the Off / On chip.
  const pill = src.slice(src.indexOf("export function RootLensToggle"), src.indexOf("export function RootLetterRow"));
  assert.match(pill, /aria-pressed=\{on\}/);
  assert.match(pill, /aria-label=\{LESSON_UI\.rootLens\}/);
  assert.deepEqual([LESSON_UI.rootLens, LESSON_UI.rootLensOff, LESSON_UI.rootLensOn], ["Root lens", "Off", "On"]);
  // Colors, the key and the nudge render only under the lens; the key only where both colors show.
  assert.equal((src.match(/<RootLensPanel/g) ?? []).length, 2, "one panel per story screen (sentence beat, victory read)");
  assert.match(src, /\{lens\.on \? <RootLensPanel peek=\{lens\.peek\} showKey=\{showsRootAndPattern\(\[\.\.\.context\.flat\(\), \.\.\.chunks\]\)\} \/> : null\}/);
  assert.match(src, /\{rootLens && lens\.on \? <RootLensPanel peek=\{lens\.peek\} showKey=\{showsRootAndPattern\(chunks\.flat\(\)\)\} \/> : null\}/);
  assert.equal((src.match(/highlight=\{lens\.on\}/g) ?? []).length, 2);
  assert.match(src, /\{showKey \? <RoleKey \/> : null\}/);
  assert.equal((src.match(/<RoleKey/g) ?? []).length, 2, "one key for the word pair, one in the Root lens panel");
  // The nudge shows the root's letters and core idea from the vetted root table, never a word's English.
  const panel = src.slice(src.indexOf("function RootLensPanel"), src.indexOf("/* ---------- A progressive story beat"));
  assert.match(panel, /ROOTS\[peek\.rootId\]\.core/);
  assert.doesNotMatch(panel, /english|WORDS\[/i);
  assert.equal(copyText(LESSON_UI.rootLensTap), "Tap any word to peek at its root.");
  // Every story screen under the lens draws both colors, so the key is there exactly when the lens is on.
  for (const id of ["L1-P", "L2-P"] as const) {
    const sentences = STORIES[id]!.sentences.map((s) => phraseChunks(phraseWords(s.text)));
    sentences.forEach((_, i) => {
      const roles = new Set(sentences.slice(0, i + 1).flat().flatMap(chunkRoles).map((r) => r.role));
      assert.ok(roles.has("root") && roles.has("pattern"), `${id} beat ${i + 2}: both colors under the lens`);
    });
  }
  // The nudge's root comes from the tapped word: a definite word, a joined وَ word, and none for a glue word or بَاب.
  assert.equal(phraseTokenWord("النَّاظِر"), "nazir");
  assert.equal(phraseTokenWord("الكَاتِب"), "katib");
  assert.equal(phraseTokenWord(GLUE_WORDS.fi.text), null);
  assert.equal(WORDS[phraseTokenWord("البَاب")!].rootId, null, "بَاب has no root");
  // Roles under the lens: roots gold, patterns green, الـ and glue words plain, a joined وَ plain.
  const nazir = chunkRoles(phraseChunks(phraseWords(L2P_STORY[0].text))[0]);
  assert.deepEqual(nazir.map((r) => r.role), ["prefix", "prefix", "root", "pattern", "root", "root"]);
  assert.deepEqual(chunkRoles(phraseChunks(phraseWords(L2P_STORY[0].text))[1]).map((r) => r.role), ["plain", "plain"], "فِي stays plain");
  const waKatib = chunkRoles(phraseChunks(phraseWords(L2P_STORY[2].text))[2]);
  assert.deepEqual(waKatib.map((r) => r.role), ["plain", "prefix", "prefix", "root", "pattern", "root", "root"], "a joined وَ stays plain");
  assert.equal(waKatib.map((r) => r.text).join(""), `${GLUE_WORDS.wa.text}الكَاتِب`, "the colored word is the joined text, unchanged");
});

test("Story checks: plain-English questions, no spoiler before Check, one Root lens clue after a miss, a why that keeps the sentence's own Arabic", () => {
  for (const id of ["L1-P", "L2-P"] as const) {
    const sentences = STORIES[id]!.sentences;
    const specs = LESSON_MANIFESTS[id].steps.filter((st) => st.kind === "sentence_read" && st.check);
    assert.equal(specs.length, 2, `${id}: two light checks`);
    for (const st of storyBeats(id).story) {
      if (st.kind !== "story_sentence" || !st.check) continue;
      const q = st.check;
      const spec = specs.find((s) => s.kind === "sentence_read" && s.sentence === st.index);
      assert.ok(spec?.kind === "sentence_read" && spec.check);
      assert.equal(q.choices[q.correctIndex], spec.check.choices[0], "the first listed choice is the answer");
      // Before Check: no word popover in the prompt or the choices, and no choice is the sentence's own English.
      for (const line of [q.copy.prompt!, ...q.choices]) assert.deepEqual(wordRefIds(line), [], line);
      assert.ok(!q.choices.some((c) => `${c}.` === sentences[st.index].english), `${id}: no choice is the full English translation`);
      // After a wrong answer: one clue. The hint sends the learner to the word in the Root lens and lets them infer
      // the answer: it never names the root letters, and never glosses the word the answer rests on.
      assert.match(q.copy.wrongHint!, /^Turn on the Root lens and tap /);
      assert.deepEqual(rootTokens(q.copy.wrongHint!), [], q.copy.wrongHint);
      assert.doesNotMatch(copyText(q.copy.wrongHint!), /comes from|names the|describes|marks a/, q.copy.wrongHint);
      // After a right answer: every Arabic word is a popover showing the exact form the sentence writes (الكَاتِب,
      // المَعْلَم, a joined وَالكَاتِب), never a bare stem or a stranded وَ.
      const shown = phraseChunks(phraseWords(sentences[st.index].text)).map((c) => c.text);
      const arabic = resolveCopy(q.copy.onCorrect!).filter((part) => part.lang === "ar");
      assert.ok(arabic.length > 0, q.copy.onCorrect);
      for (const part of arabic) assert.ok(part.lang === "ar" && part.wordRef && shown.includes(part.text), `${id}: "${part.text}" is written as the sentence writes it`);
      assert.ok(!glossaryTerms(q.copy.onCorrect!).some((t) => t.termId === "wa"), "no stranded وَ");
      // After a right answer: every known Arabic word is a popover; no UI paint, no filler.
      assert.doesNotMatch(q.copy.onCorrect!, /\b(gold|golden|green|highlight)/i);
      for (const line of [q.copy.wrongHint!, q.copy.onCorrect!]) assert.deepEqual(bareArabicWordErrors(line, { postCheck: true }), [], line);
      for (const line of [q.copy.prompt!, q.copy.wrongHint!, q.copy.onCorrect!, ...q.choices]) {
        assert.deepEqual([...vagueCopyErrors(line), ...uiColorNarrationErrors(line), ...transliterationQuoteErrors(line), ...parentheticalGlossErrors(line), ...gameTermErrors(line)], [], line);
      }
      assert.deepEqual(wordRefSpoilers(st), [], st.id);
    }
  }
  // The question renders through CopyText, its feedback through the shared guided feedback (CopyText → GlossaryText).
  const src = readFileSync("src/components/lesson/ReadAlong.tsx", "utf8");
  const question = src.slice(src.indexOf("function StoryQuestion"), src.indexOf("/* ---------- The whole story (story_read)"));
  assert.match(question, /<CopyText line=\{check\.copy\.prompt/);
  assert.match(question, /feedback=\{guidedFeedback\(check\.copy, ex\.correct\)\}/);
  assert.match(src, /<CopyText line=\{line\} \/>/, "every choice is a copy line");
  // The validator walks a beat's check like any answer box: a bare word in its why-line fails.
  const before = validateContent().errors.length;
  checkCopyStrings("story-check", { onCorrect: `Right, ${WORDS.kitab.voweled} is in the office.` }, "check", true, false);
  assert.ok(validateContent().errors.slice(before).some((e) => /bare Arabic word "كِتَاب"/.test(e)));
});

test("Chapter 3: zero untaught glyphs — every Arabic letter a lesson shows (steps, options, copy, glossary popovers, the story) is taught by then", () => {
  // Base letters only: harakat and the tatweel of a display shape (الـ, ـْ) are not letters.
  const letters = (text: string) => text.match(/[\u0621-\u063A\u0641-\u064A]/g) ?? [];
  const isWord = (v: string): v is WordId => (WORD_IDS as readonly string[]).includes(v);
  const known = new Set<string>();
  for (const id of LESSON_IDS) {
    for (const st of buildLessonPlan(id).steps) for (const c of stepConcepts(st).teaches) known.add(c);
    if (LESSONS.find((l) => l.id === id)!.chapter !== 3) continue;
    // Taught by the end of this lesson: letter concepts, the article's ا ل, and every glue word met so far.
    const allowed = new Set<string>([...letters(DEFINITE_PREFIX.text)]);
    for (const c of known) if (c.startsWith("letter:")) allowed.add(c.slice("letter:".length));
    for (const g of Object.values(GLUE_WORDS)) if (known.has(`glue:${g.id}`)) for (const x of letters(g.text)) allowed.add(x);
    const shown: string[] = [];
    const walk = (v: unknown): void => {
      if (typeof v === "string") {
        if (isWord(v)) return void shown.push(WORDS[v].voweled);
        shown.push(v);
        if (!v.includes("{")) return;
        try {
          shown.push(copyText(v));
          for (const { termId } of glossaryTerms(v)) shown.push(GLOSSARY[termId].arabicSymbol ?? "", ...GLOSSARY[termId].example.arabic);
        } catch {
          // Not a copy line (an id or a template slot).
        }
      } else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(compileLesson(id));
    walk(LESSONS.find((l) => l.id === id)!.story ?? null);
    const untaught = [...new Set(shown.flatMap(letters))].filter((g) => !allowed.has(g));
    assert.deepEqual(untaught, [], `${id} shows untaught letters`);
  }
  // ة is taught in L3-2 and خ in L3-4: neither shows before then.
  for (const [id, glyph] of [["L3-1", "ة"], ["L3-3", "خ"]] as const) assert.ok(!JSON.stringify(compileLesson(id)).includes(glyph), `${id} never shows ${glyph}`);
});

test("Chapter 3 copy rules (QA-64): no mark ambush, task-first prompts, a calm human voice, Root Spotter hints that never name the root", () => {
  const ch3 = LESSONS.filter((l) => l.chapter >= 3).map((l) => l.id);
  const UNGRADED = new Set(["preview", "family_compare", "story_read", "phrase_read"]);
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
  for (const id of ch3) {
    const steps = LESSON_MANIFESTS[id].steps;
    steps.forEach((st, i) => {
      const where = `${id} step ${i + 1} (${st.kind})`;
      // Task-first scannability: the lead sentence is at most 12 words, everything after it at most 20.
      if (!UNGRADED.has(st.kind) && !st.kind.startsWith("teach_")) {
        const line = (("prompt" in st && st.prompt) || ("note" in st && st.note) || "").replace(/\{[^}]*\}/g, "X");
        const [lead = "", ...rest] = line.split(/(?<=[.?!])\s+/);
        assert.ok(words(lead) <= 12, `${where}: lead line over 12 words`);
        assert.ok(rest.reduce((n, s) => n + words(s), 0) <= 20, `${where}: supporting note over 20 words`);
      }
      // Human voice: no cheerleader opener and no em-dash in feedback; a lone short line ("Nice ear!") is fine.
      const feedback = [("onCorrect" in st && st.onCorrect) || "", ("hint" in st && st.hint) || "", ("reveal" in st && st.reveal) || ""];
      if (st.kind === "sentence_read" && st.check) feedback.push(st.check.onCorrect, st.check.hint);
      for (const line of feedback.filter(Boolean)) {
        assert.doesNotMatch(line, /^(Right|Exactly|Nice|Sharp|Spot on|Great|Perfect|Correct)\b[^!]*[—:,]/, `${where}: cheerleader opener: ${line}`);
        assert.doesNotMatch(line, /—/, `${where}: em-dash in feedback: ${line}`);
      }
      // A Root Spotter hint gives one clue and never names the root's own letters.
      if (st.kind === "root_spot") {
        const root = ROOTS[WORDS[st.wordId].rootId!].letters as readonly string[];
        const named = glossaryTerms(st.hint ?? "").map((t) => GLOSSARY[t.termId].arabicSymbol).filter((g) => g && root.includes(g));
        assert.deepEqual(named, [], `${where}: the hint names root letters`);
        // No mark ambush: a sun-letter الـ (silent ل + shadda) gets its own no-test beat earlier in the lesson.
        if (st.definite && isSunLetterArticle(definiteForm(st.wordId)!)) {
          assert.ok(steps.slice(0, i).some((s) => s.kind === "teach_sun_letter" && s.wordId === st.wordId), `${where}: ${st.wordId}'s blend is never introduced first`);
          assert.doesNotMatch(st.note ?? "", /blend|silent|ad-/, `${where}: the Root Spotter prompt stays task-only`);
        }
      }
    });
  }
  // L3-1: the sukun callout is one sentence, the الدَّارِس beat shows the shadda on its own, both analogies name both changes.
  const l31 = LESSON_MANIFESTS["L3-1"].steps;
  const dars = l31.find((s) => s.kind === "word_build" && s.wordId === "dars");
  assert.ok(dars?.kind === "word_build" && dars.callout && dars.callout.text.split(/(?<=[.?!])\s+/).length === 1);
  const blend = l31.find((s) => s.kind === "teach_sun_letter");
  assert.ok(blend?.kind === "teach_sun_letter" && blend.wordId === "daris" && blend.fromBare && blend.points?.some((p) => p.label.includes("{vowel:shadda}") && p.text.includes("{shadda}")));
  assert.equal(copyText("{vowel:shadda}"), "ـّ");
  assert.doesNotMatch(JSON.stringify(blend), /assimilat|sun letter|geminat/i, "no grammar jargon");
  for (const lesson of ["L3-1", "L3-5"] as const) {
    const mirror = LESSON_MANIFESTS[lesson].steps.find((s) => s.kind === "analogy_mirror")!;
    // L3-5 (its 2026-12-16 audit): the prompt names the letter to place, the hint the gap, and the why both changes.
    const lines = lesson === "L3-5" ? [mirror.onCorrect!] : [mirror.note!, mirror.hint!, mirror.onCorrect!];
    for (const line of lines) assert.match(line, /long ā[\s\S]*\{kasra\}/, `${lesson} analogy names the long ā and the kasra`);
  }
});

test("L3-1 / L3-2 review (QA-66): gold Root Spotter picks, per-card letter shapes, the الدَّارِس pair card, top key, compact callout, trusted vowel terms", () => {
  const src = (f: string) => readFileSync(f, "utf8");
  // A Root Spotter pick shows at once in gold chrome (edge, tint, ring) and, live (QA-71), in gold inside the word above.
  const spotter = src("src/components/lesson/exercises/RootSpotter.tsx");
  assert.match(spotter, /state === "selected" && "-translate-y-0\.5 border-2 border-gold! bg-gold-tint! ring-4 ring-gold\/25 shadow-\[var\(--raise-sh\)\]"/);
  assert.match(spotter, /const tone = checked \? ROLE_TONE\[s\.role\] : selected\.includes\(i\) \? ROLE_TONE\.root : undefined;/);
  // letter_spot mirrors picks live: gold only for a root-letter hunt, otherwise the pick stays ink and the rest quiets.
  const letterSpot = src("src/components/lesson/GuidedSteps.tsx");
  assert.match(letterSpot, /const rootHunt = !spot && step\.targets\.every\(\(t\) => roles\[t\]\?\.role === "root"\);/);
  assert.match(letterSpot, /picked\.includes\(i\) \? \(rootHunt \? "gold" : "ink"\) : picked\.length > 0 && !rootHunt \? "muted" : undefined/);
  const spotL32 = compileLesson("L3-2").steps[3];
  assert.ok(spotL32.kind === "letter_spot" && spotL32.targets.every((t) => wordLetterRoles(spotL32.wordId)[t].role !== "root"), "L3-2 Beat 4 (ة) is not a root hunt, so its live pick is never gold");
  // L3-1 Beat 2: each letter's joined shapes under its own card; ة's card reads "At the end of a word".
  const l31 = compileLesson("L3-1").steps;
  const letters = l31.find((s) => s.kind === "teach" && s.card.topic === "letters");
  assert.ok(letters?.kind === "teach" && letters.card.topic === "letters");
  assert.deepEqual(letters.card.cardForms, { [LETTERS.dal.glyph]: ["end"], [LETTERS.sin.glyph]: ["start", "middle", "end"] });
  assert.doesNotMatch(LESSON_MANIFESTS["L3-1"].steps[1].kind === "teach_letter" ? JSON.stringify(LESSON_MANIFESTS["L3-1"].steps[1].cards) : "", /clean break/);
  assert.ok(LETTERS.ta_marbuta.finalOnly && LESSON_UI.atWordEnd === "At the end of a word");
  // L3-1 Beat 10: the pair on top (دَارِس → الدَّارِس), its own eyebrow and title, two labeled lines; L2-4 keeps the template.
  const blend = l31.find((s) => s.kind === "teach" && s.card.topic === "sun_letter");
  assert.ok(blend?.kind === "teach" && blend.card.topic === "sun_letter" && blend.card.fromBare);
  assert.equal(blend.text.eyebrow, "Sound & mark note");
  assert.equal(copyText(blend.text.title), `How ${DEFINITE_PREFIX.text} sounds before ${LETTERS.dal.glyph}`);
  assert.deepEqual(blend.card.points?.map((p) => copyText(p.label)), [`Silent ${LETTERS.lam.glyph}`, `Shadda (ـّ)`]);
  assert.equal(blend.text.body, undefined, "the labeled points replace the template body (no an-nāẓir line, no lone “l”)");
  const l24 = buildLessonPlan("L2-4").steps.find((s) => s.kind === "teach" && s.card.topic === "sun_letter");
  assert.ok(l24?.kind === "teach" && l24.card.topic === "sun_letter" && l24.text.eyebrow === "Sound note" && !l24.card.fromBare, "L2-4 keeps the shared template");
  // L3-2 Beat 1: every preview tile reads "New word".
  const preview = compileLesson("L3-2").steps[0];
  assert.ok(preview.kind === "story" && preview.display.type === "words");
  assert.deepEqual(preview.display.hideGloss, ["madrasa", "maktaba", "katiba", "alima_f"]);
  // L3-2 Beat 2: the example word is named by its sound, never its meaning (it is deduced in Beat 3).
  assert.match(src("src/components/lesson/TeachBeat.tsx"), /<HearWord wordId=\{wordId\} ariaLabel=\{uiText\(UI_COPY\.common\.hear, \{ what: wordTransliteration\(wordId\) \}\)\} \/>/);
  // The wrap-up key sits once at the top of the stack; the vowel callout is a compact, muted card.
  const callout = src("src/components/lesson/VowelCallout.tsx");
  assert.match(callout, /text-\[13px\] leading-snug font-medium text-ink-muted lg:text-sm/);
  // Chapter 3: no "Nice ear!" and no inline re-explanation next to an underlined vowel term.
  for (const l of LESSONS.filter((x) => x.chapter >= 3)) {
    const json = JSON.stringify(LESSON_MANIFESTS[l.id]);
    assert.doesNotMatch(json, /Nice ear|soft a/, l.id);
    assert.doesNotMatch(json, /\{(kasra|fatha|damma)\}, a short [aiu]/, `${l.id}: trust the glossary term`);
  }
});

test("L3-2 owner review (QA-65): ة taught with its joined shape, no letter-spot card spoiler, female glosses, layout fixes", () => {
  // A letter's glossary terms are found by glyph, so a term id that differs from the letter id (tamarbuta / ta_marbuta)
  // still stays plain until Check in a Letter Spot prompt.
  assert.deepEqual(letterGlossaryIds("ta_marbuta"), ["tamarbuta"]);
  assert.deepEqual(letterGlossaryIds("kaf"), ["kaf"]);
  const guided = readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8");
  assert.match(guided, /return id \? letterGlossaryIds\(id\) : \[\];/);
  // ة's card shows the letter and its joined end shape, and says what it does without "quiet ending".
  const teach = LESSON_MANIFESTS["L3-2"].steps[1];
  assert.ok(teach.kind === "teach_letter" && teach.forms?.ta_marbuta?.includes("end"));
  assert.doesNotMatch(JSON.stringify(LESSON_MANIFESTS["L3-2"]), /quiet ending|\(female\)|makes that person female/);
  assert.equal(LETTERS.ta_marbuta.soundLabel, '"-a" ending');
  assert.deepEqual([WORDS.katiba.english, WORDS.alima_f.english], ["Female writer", "Female scholar"]);
  // Deduction prompts leave the work to the comparison cards.
  for (const i of [2, 4, 6]) assert.equal(LESSON_MANIFESTS["L3-2"].steps[i].note?.replace(/\{word:\w+\}/, "X"), "What does X mean? Compare the two words.");
  // The key sits under the colored comparison words, before the arrow to the still-plain new word.
  const decode = guided.slice(guided.indexOf("export function Decode"), guided.indexOf("/* ---------- Meaning → word"));
  assert.ok(decode.indexOf("<PatternLegend showRoot />") < decode.indexOf('name="arrowRight"'), "key above the arrow");
  assert.match(decode, /className="px-2! lg:px-6!"/, "tighter choice padding on a phone");
  // An empty analogy gap has a visible outline.
  assert.match(guided, /filled \? "border-transparent" : "well border-faint"/);
});

test("L2-P summary: the three Chapter 2 families as one single-column root-to-family stack (no grid, no overflow), every word tap-to-hear", () => {
  const spec = LESSON_MANIFESTS["L2-P"].steps.at(-1)!;
  assert.ok(spec.kind === "family_compare" && spec.stack && typeof spec.stack.subtitle === "object");
  assert.deepEqual(spec.families.map((f) => f.rootId), ["alm", "hfz", "nzr"]);
  // Every Chapter 2 path word has a row (مِنْظَار left the path in L2-4).
  const ch2 = LESSONS.filter((l) => l.chapter === 2).flatMap((l) => l.wordIds);
  assert.deepEqual(spec.families.flatMap((f) => f.wordIds).sort(), [...ch2].sort());
  for (const id of ch2) assert.ok(spec.stack.rows[id] && AUDIO_CLIPS_BY_KEY.has(wordAudioKey(id)), id);
  assert.equal(spec.stack.rows.nazir?.definite, true);
  // The L2-3 / L2-4 rows keep their own labels.
  for (const id of ["hafiza", "hafiz", "mahfuz"] as const) assert.deepEqual(spec.stack.rows[id], (LESSON_MANIFESTS["L2-3"].steps[11] as { stack: { rows: Record<string, unknown> } }).stack.rows[id]);
  for (const id of ["nazara", "nazir", "manzar"] as const) assert.deepEqual(spec.stack.rows[id], (LESSON_MANIFESTS["L2-4"].steps[11] as { stack: { rows: Record<string, unknown> } }).stack.rows[id]);
  const story = compileLesson("L2-P").steps.at(-1)!;
  assert.ok(story.kind === "story" && story.display.type === "families" && story.display.stack === spec.stack);
  // A multi-family stack needs one subtitle per root.
  assert.throws(() => compileManifest({ id: "L2-P", steps: [{ kind: "family_compare", families: [{ rootId: "alm", wordIds: ["alima"] }, { rootId: "hfz", wordIds: ["hafiza"] }], stack: { subtitle: "One line", rows: { alima: { role: "Action", gloss: "He knew" }, hafiza: { role: "Action", gloss: "He guarded" } } }, note: "Done." }] }), /no subtitle for alm/);
  // One column at every width: stacked sections, full-width rows that can shrink, one key under all of them, then any everyday words.
  const src = readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8");
  const view = src.slice(src.indexOf("function FamilyStackView"), src.indexOf("function EverydayWords"));
  assert.doesNotMatch(view, /\bgrid\b|grid-cols|gridTemplateColumns/);
  assert.match(view, /className=\{cn\("flex w-full max-w-xl min-w-0 flex-col items-stretch"/);
  assert.match(view, /className="h-auto min-h-22 w-full min-w-0 justify-between! gap-3 px-4! py-2"/);
  assert.equal((view.match(/<RoleKey/g) ?? []).length, 1);
  assert.match(view, /\{extras \? <EverydayWords extras=\{extras\} \/> : null\}/);
  // L1-P's summary is the same stack, with its everyday words under it.
  const l1 = compileLesson("L1-P").steps.at(-1)!;
  assert.ok(l1.kind === "story" && l1.display.type === "families" && l1.display.stack && l1.display.extras);
  // The completion handoff: L3-P is the last lesson, so its summary offers Back to Learn (and Home for the daily review).
  assert.equal(LESSONS.at(-1)!.id, "L3-P");
  assert.equal(LESSON_MANIFESTS["L2-P"].wrapUp, "That's Chapter 2 done. Keep every word fresh with a quick daily review.");
  assert.equal(LESSON_MANIFESTS["L3-P"].wrapUp, "That's Chapter 3 done. Keep every word fresh with a quick daily review.");
});

test("Mini-passage review fixes: no spoiler before a check, sentence-true feedback, neutral playback marks, readable line breaks, keys and root lookups where they're needed", () => {
  const read = (f: string) => readFileSync(f, "utf8");
  const l1 = LESSON_MANIFESTS["L1-P"].steps;
  // L1-P step 2: the prompt never points at the one choice with ي before the learner listens.
  const listen = l1[1];
  assert.ok(listen.kind === "listen_pick");
  assert.equal(listen.prompt, "Listen and choose the word you hear.");
  // L1-P step 3: the pair tiles are named by their Arabic (no aria-label with the English the check asks for).
  const along = read("src/components/lesson/ReadAlong.tsx");
  const pair = along.slice(along.indexOf("function WordPair"), along.indexOf("/** English answer choices"));
  assert.doesNotMatch(pair, /aria-label|english/i);
  // …and its copy names the whole shared pattern, never one alif (كِتَاب has an alif too).
  const transfer = l1[2];
  assert.ok(transfer.kind === "read_check");
  assert.match(transfer.hint!, /\{alif\} after the first \{root\} letter and a \{kasra\} under the second/);
  assert.equal(transfer.onCorrect, "{wordref:katib} and {wordref:fatih} both name the person who does the action.");
  // L1-P step 4: teach هٰذَا, then hide the card before the check (two phases on one step), and no raw gloss in the hint.
  const hatha = l1[3];
  assert.ok(hatha.kind === "listen_pick" && hatha.introduces?.includes("hatha"));
  assert.doesNotMatch(hatha.hint!, /\('|\("/, "no raw (gloss) in the hint");
  const view = read("src/components/lesson/StepView.tsx");
  const intro = view.slice(view.indexOf("function StepWithIntro"), view.indexOf("function StepBody"));
  assert.match(intro, /if \(sightTaught\) return <StepBody \{\.\.\.props\} \/>;/, "the check shows alone once the word is taught");
  assert.match(intro, /onContinue=\{\(\) => setSightTaught\(true\)\}/);
  assert.equal((intro.match(/<SightWordCard/g) ?? []).length, 1, "the sight card lives only in the teach phase");
  // L1-P step 6: the why names the first word, not a word-order rule, and shows الكَاتِب as the sentence writes it.
  const s1 = l1[5];
  assert.ok(s1.kind === "sentence_read" && s1.check);
  assert.equal(copyText(s1.check.onCorrect), "الكَاتِب follows فَتَحَ and tells you who opened the door.");
  // L2-P step 4: the joined وَالكَاتِب stays joined in the why ({waref:katib}), never وَ + a bare كَاتِب.
  assert.equal(joinedWaForm("katib"), `${GLUE_WORDS.wa.text}الكَاتِب`);
  assert.equal(joinedWaForm("kitab"), null, "no vetted text joins وَ to كِتَاب");
  assert.throws(() => resolveCopy("{waref:kitab}"), /no vetted joined/);
  assert.deepEqual(resolveCopy("{waref:katib}"), [{ text: joinedWaForm("katib")!, lang: "ar", wordRef: "katib", wordForm: "wa" }]);
  assert.deepEqual(wordRefIds("{waref:katib}"), ["katib"]);
  // L3-1 review (QA-60): a definite or وَ-joined popover keeps the form it shows: its sound, transliteration and meaning.
  assert.deepEqual(resolveCopy("{definiteref:daris}"), [{ text: definiteForm("daris")!, lang: "ar", wordRef: "daris", wordForm: "definite" }]);
  const adDaris = wordRefInfo("daris", undefined, "definite");
  assert.deepEqual([adDaris.voweled, adDaris.transliteration, adDaris.meaning, adDaris.audioKey], [definiteForm("daris"), "ad-dāris", "the learner", "al_daris"]);
  const alKitab = wordRefInfo("kitab", undefined, "definite");
  assert.deepEqual([alKitab.transliteration, alKitab.meaning, alKitab.audioKey], ["al-kitāb", "the book", definiteAudioKey("kitab")]);
  assert.notEqual(alKitab.audioKey, wordAudioKey("kitab"), "الكِتَاب plays its own definite clip, not the bare كِتَاب");
  const waKatib = wordRefInfo("katib", undefined, "wa");
  assert.deepEqual([waKatib.voweled, waKatib.transliteration, waKatib.meaning, waKatib.audioKey], [joinedWaForm("katib"), "wa-l-kātib", "and the writer", "wa_al_katib"]);
  for (const id of WORD_IDS) {
    if (!definiteForm(id)) continue;
    const info = wordRefInfo(id, undefined, "definite");
    // A definite form with no clip of its own (الحَافِظ) falls back to the bare word, so sound and text still match.
    if (!definiteAudioKey(id)) {
      assert.deepEqual(info, wordRefInfo(id), `${id}: no definite clip, bare popover`);
      continue;
    }
    assert.ok(AUDIO_CLIPS_BY_KEY.has(info.audioKey) && info.audioKey === definiteAudioKey(id), `${id}: a definite popover plays its definite clip`);
    assert.ok(info.meaning.startsWith("the ") && !/^the (?:a|an|the) /.test(info.meaning), `${id}: "${info.meaning}"`);
  }
  // A phrase card looks up a sun-letter token (الدَّارِس) despite its added shadda, and keeps its الـ.
  const phraseSrc = readFileSync(new URL("../src/lib/phraseLookup.ts", import.meta.url), "utf8");
  assert.match(phraseSrc, /bareStem = stem\.replace\(\/\\u0651\/gu, ""\)/, "phrase lookups ignore a sun letter's shadda");
  assert.match(readFileSync(new URL("../src/components/lesson/GuidedSteps.tsx", import.meta.url), "utf8"), /<WordRef wordId=\{lookup\} form=\{form\}/, "a definite phrase token opens its definite popover");
  // Color rules (QA-60): a standalone vowel mark is ink; Root Spotter picks turn gold in the word as they are tapped (QA-71 replaces "never gold before Check").
  assert.doesNotMatch(readFileSync(new URL("../src/components/lesson/VowelCallout.tsx", import.meta.url), "utf8"), /text-learn/);
  assert.match(readFileSync(new URL("../src/components/lesson/exercises/RootSpotter.tsx", import.meta.url), "utf8"), /checked \? ROLE_TONE\[s\.role\] : selected\.includes\(i\) \? ROLE_TONE\.root : undefined/);
  assert.doesNotMatch(readFileSync(new URL("../src/components/lesson/exercises/JoinOrBreak.tsx", import.meta.url), "utf8"), /ArabicSegments/, "the joining drill's example word is plain ink");
  // Root lens: بَاب and the glue words are words the learner met whole; the nudge never claims they have no root.
  assert.equal(LESSON_UI.rootLensNoRoot, "You learned this as a whole word.");
  assert.doesNotMatch(JSON.stringify(LESSON_UI), /no 3-letter/i);
  // Playback is an outline and a sand tile, never a text color (gold and green mean root and pattern).
  const buttons = along.slice(along.indexOf("export function ChunkButtons"), along.indexOf("export function EnglishToggle"));
  assert.match(along, /export const PLAYING = "bg-surface! outline-2 outline-offset-2 outline-ink";/);
  assert.doesNotMatch(buttons, /text-learn|var\(--learn\)/);
  assert.match(buttons, /on && PLAYING/);
  const guided = read("src/components/lesson/GuidedSteps.tsx");
  const plate = guided.slice(guided.indexOf("function PhrasePlate"), guided.indexOf("export function LetterSpot"));
  assert.doesNotMatch(plate, /text-learn|var\(--learn\)/, "phrase cards mark playback the same way");
  // Line breaks: a glue word stays with the word after it; rows start on the right like running text.
  const groups = (text: string) => chunkLineGroups(phraseChunks(phraseWords(text))).map((g) => g.length);
  assert.deepEqual(groups(L2P_STORY[0].text), [1, 2], "النَّاظِر · فِي المَعْلَم");
  assert.deepEqual(groups(L2P_STORY[1].text), [1, 1, 2], "الكِتَاب · مَحْفُوظ · فِي المَعْلَم");
  assert.deepEqual(groups(L2P_STORY[2].text), [1, 1, 1, 1], "a joined وَالكَاتِب is one chunk already");
  assert.deepEqual(groups(STORIES["L1-P"]!.sentences[1].text), [2, 1], "هٰذَا البَاب · مَفْتُوح");
  assert.match(along, /const SENTENCE_ROW = "mx-auto flex w-fit max-w-full flex-wrap justify-start";/);
  assert.equal((along.match(/chunkLineGroups\(/g) ?? []).length, 2, "the active sentence and the dimmed context");
  // L1-P step 1: three stacked rows on a phone, three columns from sm up.
  assert.match(read("src/components/lesson/VowelPairCard.tsx"), /grid grid-cols-1 gap-2 sm:grid-cols-3/);
  assert.equal(copyText(l1[0].note!), "You've already seen فِي in phrases—here's how its long 'ī' works. Tap each speaker to hear the difference.");
  // Family stacks: one key, once, at the top of the stack (QA-66), only when some row shows both colors; each root plate opens the root popover.
  const stackView = guided.slice(guided.indexOf("function FamilyStackView"), guided.indexOf("function EverydayWords"));
  assert.match(stackView, /const showKey = families\.some\(\(f\) => stackRowIds\(f\.wordIds\)\.some\(twoColors\)\);/);
  assert.ok(stackView.indexOf('data-qa="family-key"') < stackView.indexOf("{families.map((f) => ("), "the key comes before the first family");
  assert.doesNotMatch(stackView, /keyAfter/);
  assert.match(stackView, /<RootRef rootId=\{rootId\} heading trigger=\{<RootLetterRow rootId=\{rootId\} \/>\} \/>/);
  // Both summaries have two-color rows, so both show the key (the person pattern is row 2 of the first family).
  for (const id of ["L1-P", "L2-P"] as const) {
    const fam = LESSON_MANIFESTS[id].steps.at(-1)!;
    assert.ok(fam.kind === "family_compare");
    const first = familyPatternRows([{ wordIds: fam.families[0].wordIds }]).flatMap((r) => r.cells.filter((w): w is WordId => w !== null));
    const both = (w: WordId) => new Set(wordLetterRoles(w).map((c) => c.role)).has("pattern");
    assert.equal(first.findIndex(both), 1, `${id}: row 2 shows both colors`);
  }
  // Preview roots and family headings mark the popover under the whole line (no underline through the letters).
  assert.equal((guided.match(/<RootRef [^>]*\bheading\b/g) ?? []).length, 3, "preview roots, grid headings, stack plates");
  assert.match(read("src/components/ui/RootRef.tsx"), /heading && "inline-block border-b-\[1\.5px\] border-dotted border-ink-muted pb-0\.5 no-underline! hover:border-learn"/);
});

/* ---------- Journey ---------- */

test("Journey sky: every chapter lays out on one arc with zero label collisions, from 600 to 1100 px wide, at every stage of progress", () => {
  const chapters = [...new Set(LESSONS.map((l) => l.chapter))];
  let checked = 0;
  for (const ch of chapters) {
    const lessons = LESSONS.filter((l) => l.chapter === ch);
    // nextIdx = lessons.length: the whole chapter finished; -1: Dev Mode, every star open.
    for (let nextIdx = -1; nextIdx <= lessons.length; nextIdx += 1) {
      for (const [width, height] of [[600, 380], [700, 430], [838, 464], [948, 560], [1100, 620]]) {
        const nodes = lessons.map((l, i) => {
          const s = nextIdx < 0 ? "done" : i < nextIdx ? "done" : i === nextIdx ? "next" : "locked";
          const r = l.kind === "passage" ? NODE_R.cap : s === "done" ? NODE_R.done : s === "next" ? NODE_R.next : NODE_R.quiet;
          // A generous width estimate for "3-6 · Morning at the Library" at 13px bold, two lines tall.
          const text = `${l.id.slice(1)} · ${NODE_LABELS[l.id]}`;
          return { r, label: { w: Math.ceil(text.length * 7.2) + 2, h: 38 } };
        });
        const input = { width, height, top: 30, nodes };
        const lay = skyLayout(input);
        assert.equal(lay.points.length, lessons.length, `chapter ${ch}: one star per lesson`);
        assert.deepEqual(layoutProblems(lay, input), [], `chapter ${ch}, next ${nextIdx}, ${width}×${height}`);
        checked += 1;
      }
    }
  }
  assert.ok(checked > 60);
  // The unboxed sky and the scalable switcher: no chapter clusters or "View lessons" drawers, no root pills on the
  // sky, one layoutId indicator for the selected chapter, and a crossfading stage.
  const timeline = readFileSync("src/components/workspace/JourneyTimeline.tsx", "utf8");
  const workspace = readFileSync("src/components/workspace/Workspace.tsx", "utf8");
  for (const src of [timeline, workspace]) assert.ok(!/ChapterCluster|chapter-toggle|viewLessons|hideLessons/.test(src), "the old chapter widgets are gone");
  assert.ok(!/<RootChip\b/.test(timeline) && !/<RootChip\b/.test(workspace), "no root pills on the Constellation");
  assert.match(timeline, /layoutId="chapter-pill-indicator"/);
  assert.match(workspace, /<AnimatePresence initial=\{false\}>/);
  assert.ok(!/autoPlay|useEffect\(\(\) => \{\s*void play/.test(readFileSync("src/components/workspace/LessonDock.tsx", "utf8")), "dock letters are tap-to-hear only");
});

/**
 * "Zero inline component micro-copy" (CLAUDE.md): lesson components show English only from `src/data/uiCopy.ts`
 * (or a copy line). Fails on JSX text with words, a literal copy attribute (eyebrow, label, title, aria-label, …) and
 * an English phrase typed as a string or template literal anywhere in `src/components/lesson/`.
 */
export function inlineMicroCopy(): string[] {
  const root = "src/components/lesson";
  const files = [root, `${root}/exercises`].flatMap((dir) => readdirSync(dir).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`));
  const COPY_ATTR = /^(eyebrow|title|label|aria-label|ariaLabel|aria-description|placeholder|alt|caption|continueLabel|headline)$/;
  const NOT_COPY_ATTR = /^(className|arClassName|key|variant|size|dir|type|role|tone|padding|id|href|mode|initial|animate|exit|layoutId|custom|lang|inputMode|autoComplete|qa|data-.*)$/;
  const notCopy = (n: ts.Node): boolean => {
    for (let p: ts.Node | undefined = n.parent; p; p = p.parent) {
      if (ts.isJsxAttribute(p)) return NOT_COPY_ATTR.test(p.name.getText());
      if (ts.isCallExpression(p) && /^(cn|useLessonKeys|playAudio)$/.test(p.expression.getText())) return true;
      if (ts.isImportDeclaration(p) || ts.isCaseClause(p)) return true;
      if (ts.isVariableDeclaration(p) && /CLASS|TILE|^PLAYING|STYLE/.test(p.name.getText())) return true;
      if (ts.isBinaryExpression(p) && /^[!=]==$/.test(p.operatorToken.getText())) return true;
      if (ts.isPropertyAssignment(p) && /^(kind|type|zone|tone|role|qa|className|variant)$/.test(p.name.getText())) return true;
    }
    return false;
  };
  const found: string[] = [];
  for (const file of files) {
    const src = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const at = (n: ts.Node) => `${file}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
    const visit = (n: ts.Node) => {
      if (ts.isJsxText(n) && /[A-Za-z]{2,}/.test(n.text)) found.push(`${at(n)} JSX text "${n.text.trim()}"`);
      else if (ts.isJsxAttribute(n) && n.initializer && ts.isStringLiteral(n.initializer) && COPY_ATTR.test(n.name.getText()) && /[A-Za-z]{2,}/.test(n.initializer.text))
        found.push(`${at(n)} ${n.name.getText()}="${n.initializer.text}"`);
      else if (
        (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n)) &&
        !ts.isJsxAttribute(n.parent) &&
        /^[A-Z“"][a-z]|[a-z]{2,} [a-z]{2,}/.test(n.text) &&
        !/^[a-z-]+(:[a-z-]+)?( [a-z0-9:[\]()_./%!-]+)*$/.test(n.text) &&
        !notCopy(n)
      )
        found.push(`${at(n)} string "${n.text}"`);
      ts.forEachChild(n, visit);
    };
    visit(src);
  }
  return found;
}

test("UI copy: lesson components type no English inline; every label lives in src/data/uiCopy.ts", () => {
  assert.deepEqual(inlineMicroCopy(), [], "move these strings into UI_COPY (or delete the slot if it adds nothing)");
  // Deleted filler labels stay deleted.
  const all = [...Object.values(UI_COPY).flatMap((g) => Object.values(g)), ...Object.values(LESSON_UI)] as string[];
  for (const gone of ["Dot family", "your dots", "Your target"]) assert.ok(!all.includes(gone), `"${gone}" is deleted, not reworded`);
  assert.ok(!/dot-caption[\s\S]{0,200}current \?/.test(readFileSync("src/components/lesson/exercises/DotPlacer.tsx", "utf8")), "no caption under the live preview before Check");
});

const KHA_CUE = "Start to say k, but leave a tiny gap at the back of your tongue. Breathe out through it.";

test("QA-79 L3-4 audit: dot-family card, plain dot prompt, authored feedback replaces the generic line, noun pairs stay together, فِي in / at", () => {
  const steps = LESSON_MANIFESTS["L3-4"].steps;
  const teach = steps[1];
  assert.ok(teach.kind === "teach_letter" && teach.familyRow && teach.forms?.kha?.join() === "start,middle", "Step 2: the family row and the joined Start / Middle shapes");
  assert.equal(teach.kind === "teach_letter" ? teach.cards?.kha : "", KHA_CUE, "Step 2: the khāʼ cue");
  assert.equal(LETTERS.kha.sound, KHA_CUE, "the letter card says the same");
  assert.ok(GLOSSARY.kha.shortDef.startsWith(KHA_CUE), "the glossary popover says the same");
  // Step 6 teaches دَاخِل directly (a pattern note next to جَالِس); Steps 7 and 10 check it.
  const note = steps[5];
  assert.ok(note.kind === "pattern_intro" && note.compare && note.eyebrow === undefined && note.prompt === "Tap both words to hear them." && note.wordIds.join() === "jalis,dakhil", "Step 6: no eyebrow, a tap-to-hear heading");
  assert.equal(note.kind === "pattern_intro" ? note.compareGloss : undefined, undefined, "Step 6: جَالِس reads its own gloss, Seated");
  assert.equal(WORDS.jalis.english, "Seated");
  // One State arc: L3-3 seated, L3-4 inside (L3-5's outside comes with its audit).
  const l33 = LESSON_MANIFESTS["L3-3"].steps;
  const decodeJalis = l33.find((s) => s.kind === "decode_word" && s.wordId === "jalis");
  assert.ok(decodeJalis?.kind === "decode_word" && decodeJalis.answer === "Seated" && decodeJalis.choices?.join() === "A lounge,Seated,He sat", "L3-3 Step 5 keeps its quiz");
  assert.equal(decodeJalis?.kind === "decode_word" ? decodeJalis.onCorrect : "", "{wordref:jalis} means seated. The same {pattern} that names a person (writer, learner) also describes the state they're in.");
  const wrap33 = l33.at(-1);
  assert.deepEqual(wrap33?.kind === "family_compare" ? wrap33.stack?.rows?.jalis : undefined, { role: "State", gloss: "Seated" });
  assert.equal(wordRefInfo("jalis").patternNote?.words.map((w) => w.wordId).join(), "katib");
  assert.equal(wordRefInfo("jalis").patternNote?.after, "to describe a state: seated.");
  assert.equal(note.note, "{wordref:dakhil} has the same {pattern} as {wordref:jalis}. Here, it means inside.");
  assert.ok(!steps.some((s) => s.kind === "decode_word" && s.wordId === "dakhil"), "no quiz asks for دَاخِل's meaning");
  assert.ok(steps.some((s) => s.kind === "vowel_contrast" && s.wordId === "dakhil") && steps.some((s) => s.kind === "payoff" && (s.words ?? []).includes("dakhil")), "Steps 7 and 10 still check it");
  const compiled = compileLesson("L3-4").steps.find((s) => s.kind === "story" && s.display.type === "pattern");
  assert.ok(compiled && compiled.kind === "story" && compiled.eyebrow === "" && compiled.title === "Tap both words to hear them." && compiled.display.type === "pattern" && compiled.display.compare, "compiled: no eyebrow, the prompt is the heading and the note sits under it");
  assert.equal(WORDS.dakhil.english, "Inside");
  const wrap = steps[11];
  assert.deepEqual(wrap.kind === "family_compare" ? wrap.stack?.rows?.dakhil : undefined, { role: "State", gloss: "Inside" }, "Step 12: State · Inside");
  const decodeMadkhal = steps[7];
  assert.deepEqual(decodeMadkhal.kind === "decode_word" ? decodeMadkhal.choices : [], ["Inside", "He entered", "An entrance"]);
  // The popover explains the pattern instead of labeling inside a person.
  const info = wordRefInfo("dakhil");
  assert.ok(!info.patternTag && info.patternNote?.words.map((w) => w.wordId).join() === "jalis" && info.patternNote.after === "to describe where someone is: inside.", "دَاخِل's popover note");
  assert.equal(wordRefInfo("daris").patternTag, "Pattern: Person", "person words keep their tag");
  // A letter card with its own copy in a dot family is the full card (with where its dots go); the row shows every member.
  const teachSrc = readFileSync("src/components/lesson/TeachBeat.tsx", "utf8");
  assert.match(teachSrc, /data-qa="dot-family-row"/);
  // The Dot-Placer keeps the target letter's term plain until Check, and never names a wrong shape as the target.
  const dots = readFileSync("src/components/lesson/exercises/DotPlacer.tsx", "utf8");
  assert.match(dots, /!ex\.checked && targetTerms\.length > 0 \? <CopyScopeProvider/);
  assert.match(dots, /const glyph = ex\.checked \? step\.letter : \(placedMember\?\.letter \?\? family\.base\);/, "after Check: the right letter; before: the live preview");
  assert.match(dots, /const drawn = !ex\.checked && current && !placedMember \? current : null;/, "dots that make no letter are drawn on the base");
  // Root Spotter: the lesson's own feedback replaces "Root found" / "The root of this word is".
  assert.match(readFileSync("src/components/lesson/exercises/RootSpotter.tsx", "utf8"), /checked && isGuidedFeedback\(feedback\?\.\(correct\)\)/);
  // A bare noun before a word with الـ stays with it on a phrase card; stories keep their own groups.
  const chunks = phraseChunks(phraseWords(WORDS.madkhal.phraseVoweled));
  assert.deepEqual(chunkLineGroups(chunks, { joinedLeads: true, nounPairs: true }).map((g) => g.length), [1, 1, 2], "الدَّارِس · فِي · مَدْخَل المَكْتَبَة: two rows on a phone, the noun pair together");
  assert.deepEqual(chunkLineGroups(chunks).map((g) => g.length), [1, 2, 1], "without nounPairs, as before");
  assert.deepEqual(chunkLineGroups(phraseChunks(phraseWords(WORDS.dakhala.phraseVoweled)), { joinedLeads: true, nounPairs: true }).map((g) => g.length).reduce((a, b) => a + b), phraseWords(WORDS.dakhala.phraseVoweled).length);
  // فِي: its lookup follows the phrase's English.
  assert.equal(glueGloss("fi", WORDS.madkhal.phraseEnglish), "at");
  assert.equal(glueGloss("fi", "The writer is in the office"), "in");
  assert.equal(glueGloss("fi"), "in");
  // Arabic tokens separated only by spaces read as one right-to-left run.
  assert.match(readFileSync("src/components/ui/GlossaryText.tsx", "utf8"), /<bdi key=\{i\} dir="rtl" className="whitespace-nowrap \[unicode-bidi:isolate\]" data-qa="arabic-run">/);
});

test("L3-4 second re-audit: one-line letter heading, start-shape why, no eyebrow on the pattern note, answered decode gloss, article letters in popovers", () => {
  const steps = LESSON_MANIFESTS["L3-4"].steps;
  const copy = (i: number) => steps[i] as { note?: string; prompt?: string; hint?: string; onCorrect?: string };
  assert.equal(copy(1).note, "Tap {letter:kha} to hear {kha}.", "Step 2: one-line heading");
  assert.equal(copy(2).onCorrect, "{dal|Dāl} leaves a gap, so {kha} uses its starting shape and joins the {lam} after it.", "Step 3: start shape, no middle");
  assert.equal(copy(3).hint, "{kha|Khāʼ} has one dot above.", "Step 4: no jīm comparison for a dot count no letter has");
  assert.equal(copy(6).onCorrect, "The {alif} in {wordref:dakhil} makes the first vowel longer.");
  assert.equal(copy(7).hint, "Like {wordref:maktab} and {wordref:majlis}, {wordref:madkhal} starts with {cluster:madkhal:0} because it names a place.");
  assert.equal(copy(8).hint, "Skip {cluster:madkhal:0}. It marks the place {pattern}.");
  const payoff = steps[9];
  assert.equal(payoff.kind === "payoff" ? payoff.roundHints?.dakhala : "", "Listen for the rough kh in the middle of da-kha-la.");
  assert.equal(copy(10).note, "In the last two words, only the second starts with {al}.");
  const wrap = steps[11];
  assert.deepEqual(wrap.kind === "family_compare" ? Object.values(wrap.stack?.rows ?? {}).map((r) => r.role) : [], ["Action", "State", "Place"]);
  assert.equal(copy(11).note, "Next, you'll see {letter:kha} and {letter:jim} in one {root}.");
  assert.match(LESSON_MANIFESTS["L3-5"].steps.map((s) => (s as { hint?: string }).hint ?? "").join("\n"), /\{wordref:dakhil\} means inside\. Look for its opposite\./);
  // Shared renderers: the dot line shows once (the family row), the dot-placer names what a wrong pick makes.
  const all = [...Object.values(UI_COPY).flatMap((g) => Object.values(g)), ...Object.values(LESSON_UI)] as string[];
  assert.ok(!all.some((s) => /your dots/i.test(s)), "no “Your dots” line anywhere");
  assert.equal(UI_COPY.dots.madeNone.replace("{{name}}", LETTERS.hha.name), "With no dots, you get ḥāʼ.");
  assert.equal(UI_COPY.dots.madeOne.replace("{{dots}}", "One dot below").replace("{{name}}", LETTERS.jim.name), "One dot below makes jīm.");
  // The glossary card puts a letter's own clip beside its heading, never beside an example word it doesn't say.
  assert.match(readFileSync("src/components/ui/GlossaryTerm.tsx", "utf8"), /const ownClip = audioKey && entry\.audioOf === "letter" \? audioKey : null;/);
  assert.equal(GLOSSARY.fi.englishName, "fī");
  // A definite or وَ-joined popover spells the letters it adds in front, in neutral ink.
  const strip = (id: WordId, form: "definite" | "wa") => wordRefInfo(id, undefined, form).letters.map((l) => `${l.glyph}${l.label}:${l.role}`).join(" ");
  assert.equal(strip("maktaba", "definite").split(" ").slice(0, 2).join(" "), "اa:prefix لl:prefix", "al-maktaba");
  assert.equal(strip("daris", "definite").split(" ").slice(0, 3).join(" "), `اa:prefix ل${UI_COPY.common.silentLetter}:prefix دd:root`, "ad-dāris: a silent lām");
  assert.equal(strip("katib", "wa").split(" ").slice(0, 3).join(" "), `وw:prefix ا${UI_COPY.common.silentLetter}:prefix لl:prefix`, "wa-l-kātib");
  assert.equal(ROLE_TONE.prefix, undefined, "prefix letters stay ink");
});

test("L3-5 audit: خَارِج reads Outside everywhere, Action / State / Place rows, the مِنَ card and clip, whole-phrase clips, RTL analogy gaps, a played payoff round", () => {
  // One gloss for خَارِج: the lexicon (decode answer, payoff reveal, root popover, Root Codex), the stacks and its popover note.
  assert.equal(WORDS.kharij.english, "Outside");
  assert.equal(WORDS.makhraj.phraseEnglish, "The learner left through the library exit");
  assert.ok(rootRefInfo("khrj").wordIds.includes("kharij") && rootRefInfo("khrj").wordIds.every((id) => !/leaving \//i.test(WORDS[id].english)), "the خ-ر-ج root popover never shows the old gloss");
  const note = wordRefInfo("kharij").patternNote;
  assert.deepEqual(note?.words, [{ wordId: "jalis", gloss: "seated" }, { wordId: "dakhil", gloss: "inside" }]);
  assert.equal(note?.after, "to describe a state: outside.");
  const steps = LESSON_MANIFESTS["L3-5"].steps;
  for (const id of ["L3-5", "L3-P"] as const) {
    const wrap = LESSON_MANIFESTS[id].steps.find((s) => s.kind === "family_compare");
    const rows = wrap?.kind === "family_compare" ? wrap.stack?.rows : undefined;
    assert.deepEqual([rows?.kharaja, rows?.kharij, rows?.makhraj], [{ role: "Action", gloss: "He left" }, { role: "State", gloss: "Outside" }, { role: "Place", gloss: "An exit" }], `${id}: Action / State / Place`);
    assert.ok(!JSON.stringify(rows).includes("Place pattern") && !JSON.stringify(rows).includes("Leaving /"), `${id}: no stale row labels`);
  }
  // Short decode prompts (the comparison cards already show what to compare) and the requested lines.
  const decodes = steps.filter((s) => s.kind === "decode_word");
  assert.deepEqual(decodes.map((s) => s.note), ["What does {word:kharij} mean?", "What does {word:makhraj} mean?"]);
  assert.equal(decodes[0].onCorrect, "{wordref:kharij} means outside, the opposite of {wordref:dakhil}.");
  assert.equal(steps[0].note, "Tap each word to hear the {root:khrj} family. You'll work out what all three mean next.");
  // مِنَ: its own glossary card (name, symbol, clip, example) and the phrase tile that reads it opens that card.
  assert.equal(GLOSSARY.mina.arabicSymbol, GLUE_WORDS.min.variants?.[0]);
  assert.equal(copyText(GLOSSARY.min.shortDef), "مِنْ means from. مِنْ becomes مِنَ when the next word starts with الـ.");
  const guided = readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8");
  assert.match(readFileSync("src/lib/phraseLookup.ts", "utf8"), /const term = variantClip && isGlossaryId\(variantClip\) \? variantClip : glue && isGlossaryId\(glue\) \? glue : null;/);
  // Step 9 (the only phrase step since the second one was cut): a compact two-level header, "Hear phrase" plays the
  // connected recording, and an active comprehension check (no English before Check): a fill-in-the-blank line and
  // three short pair choices; the tested words (خَرَجَ, مَخْرَج) stay play-only, the older words are peek tiles.
  assert.equal(steps.length, 10);
  const phrases = steps.filter((s) => s.kind === "phrase_read");
  assert.deepEqual(phrases.map((s) => [s.wordId, s.wholeClip, s.prompt]), [["makhraj", true, "Complete the translation."]]);
  assert.equal(phrases[0].note, "New word: {min} means from.");
  assert.equal(phrases[0].blankTemplate, "The learner _____ through the library _____.");
  assert.deepEqual(phrases[0].lockedWordIndices, [0, 3]);
  const phraseTokens = phraseWords(WORDS.makhraj.phraseVoweled).map((w) => w.token);
  assert.deepEqual([0, 3].map((i) => phraseTokens[i]), [WORDS.kharaja.voweled, WORDS.makhraj.voweled], "the locked tiles are the lesson's own words");
  assert.equal(phrases[0].hint, "Look for the {root:khrj} {root} in the first and fourth words.");
  assert.equal(copyText(phrases[0].onCorrect ?? ""), `${WORDS.makhraj.phraseVoweled} means: the learner left through the library exit.`);
  const compiled = compileLesson("L3-5").steps.filter((s) => s.kind === "story" && s.display.type === "phrase");
  assert.deepEqual(compiled.map((s) => (s.kind === "story" && s.display.type === "phrase" ? [s.id, s.display.wholeClip, Boolean(s.title), s.teaches] : null)), [["L3-5:phrase:makhraj", true, true, ["glue:min"]]]);
  const check = compiled[0].kind === "story" && compiled[0].display.type === "phrase" ? compiled[0].display.check : undefined;
  assert.ok(check, "the phrase step is a comprehension check");
  assert.deepEqual([...check.choices].sort(), ["entered · entrance", "left · entrance", "left · exit"]);
  assert.equal(check.choices[check.correctIndex], "left · exit");
  assert.ok(check.copy.wrongHint && check.copy.onCorrect);
  assert.deepEqual(check.lockedWords, [0, 3]);
  // The right choice fills the template into the phrase's own English.
  const parts = blankTemplateParts(check.blankTemplate ?? "");
  const fills = blankFills(check.choices[check.correctIndex]);
  assert.equal(parts.map((p, i) => p + (fills[i] ?? "")).join(""), `${WORDS.makhraj.phraseEnglish}.`);
  // The compiler refuses a blank template a choice can't fill, and locked words outside the phrase.
  const bad = (extra: object) => () => compileManifest({ id: "L3-5", steps: [{ ...LESSON_MANIFESTS["L3-5"].steps[8], ...extra } as StepSpec] });
  assert.throws(bad({ choices: ["left", "entered · entrance"], answer: "left" }), /fills each blank once/);
  assert.throws(bad({ lockedWordIndices: [9] }), /lockedWordIndices/);
  // Every phrase step in the course is an active check (the rollout test pins each one's copy).
  for (const id of LESSON_IDS) {
    for (const step of compileLesson(id).steps) {
      if (step.kind === "story" && step.display.type === "phrase") assert.ok(step.display.check?.lockedWords?.length && step.display.wholeClip, `${step.id} is an active check`);
    }
  }
  // The check's card: no lookups or Show English before Check, glosses after; the passive card keeps both by default.
  assert.match(guided, /<PhrasePlate wordId=\{display\.wordId\} wholeClip=\{display\.wholeClip\} glosses=\{ex\.checked\} englishToggle=\{false\} lockedWords=\{ex\.checked \? undefined : check\.lockedWords\} \/>/);
  assert.match(guided, /function PhrasePlate\(\{ wordId, wholeClip, glosses = true, englishToggle = true, lockedWords \}/);
  // Before Check: a locked tile (or every tile when the check names none) only plays; a peek tile plays and opens its popover.
  assert.match(readFileSync("src/lib/phraseLookup.ts", "utf8"), /return playable\.length > 0 && Boolean\(lookup \|\| term\) && !chunk\.words\.some\(\(w\) => lockedWords\.includes\(w\.index\)\);/);
  assert.match(guided, /if \(!isPeekTile\(chunk, lockedWords\)\) return tile;/);
  assert.match(guided, /onTap: play,/);
  // A peek tile opens only on a tap (never hover or focus), and each tap also plays the word.
  const popover = readFileSync("src/components/ui/InlinePopover.tsx", "utf8");
  assert.match(popover, /if \(e\.pointerType === "mouse" && !tile\) show\("hover"\);/);
  assert.match(popover, /onFocus=\{\(\) => !tile && show\("focus"\)\}/);
  assert.match(popover, /tile\?\.onTap\(\);\n\s*setOpenedBy\(\(current\) => \(current === "tap" \? null : "tap"\)\);/);
  // The blank line: the picked choice fills it, the right answer after Check; one fixed width per blank.
  assert.match(guided, /const shown = ex\.checked \? check\.correctIndex : ex\.selected;/);
  assert.match(guided, /min-w-\[5\.5em\]/);
  assert.equal(UI_COPY.read.blank, "Blank");
  // Step 1: all three words show the `?` badge, never a meaning.
  const preview = compileLesson("L3-5").steps[0];
  assert.ok(preview.kind === "story" && preview.display.type === "words" && preview.display.mystery === true);
  assert.deepEqual(preview.kind === "story" && preview.display.type === "words" ? preview.display.hideGloss : [], ["kharaja", "kharij", "makhraj"]);
  assert.equal(LESSON_UI.mysteryMark, "?");
  assert.match(guided, /wholeClip \? runs\.playWord\(phraseAudioKey\(wordId\)\) : runs\.playAll\(0, chunkPlayback\(chunks\)\)/);
  for (const key of ["makhraj_phrase", "kharaja_phrase", "glue_mina"]) assert.ok(AUDIO_CLIPS_BY_KEY.has(key) && existsSync(`public/audio/${key}.mp3`), `${key} exists`);
  // An Arabic-named term joins a quoted Arabic run (مِنَ المَكْتَبَة reads right to left).
  assert.match(readFileSync("src/components/ui/GlossaryText.tsx", "utf8"), /part\.lang === "term" && ARABIC\.test\(part\.text\)/);
  // Every inline Arabic run, and every lone Arabic token, is its own right-to-left isolate (<bdi dir="rtl">).
  assert.match(readFileSync("src/components/ui/GlossaryText.tsx", "utf8"), /<bdi key=\{i\} dir="rtl" className="\[unicode-bidi:isolate\]" data-qa="arabic-isolate">/);
  // Analogy gaps: numbered by position, right to left (aria-label and keys), at least 44px wide, one letter after Check.
  assert.match(guided, /const n = gapsRtl\.indexOf\(gap\) \+ 1;/);
  assert.match(guided, /aria-label=\{uiText\(UI_COPY\.decode\.putInGap, \{ n \}\)\}/);
  assert.match(guided, /const filled = state === "selected" \|\| state === "correct";/);
  assert.match(guided, /min-w-11 shrink-0/);
  // Payoff run: Check waits for the round's first play.
  assert.match(guided, /requirePlay\n\s*\/>/);
  assert.match(readFileSync("src/components/lesson/exercises/useChoiceExercise.ts", "utf8"), /if \(index === null \|\| checked \|\| \(requirePlay && !played\)\) return;/);
  assert.match(readFileSync("src/components/lesson/exercises/ExerciseParts.tsx", "utf8"), /disabled=\{ex\.selected === null \|\| ex\.needsPlay\}/);
  // A popover opened near the dock flips above it, never over Continue.
  assert.match(readFileSync("src/components/ui/InlinePopover.tsx", "utf8"), /const top = below \+ height <= floor/);
});

/* ---------- Report ---------- */

void Promise.all(pending).then(() => {
  if (failures.length) {
    console.error(failures.join("\n"));
    console.error(`\n${passed} passed, ${failures.length} failed`);
    process.exit(1);
  }
  console.log(`${passed} passed, 0 failed`);
});

test("Phrase-check rollout: every phrase step is an active check (locked targets, peek tiles, a blank or whole-phrase choices, the phrase's own clip)", () => {
  // `note: null`: the heading stands alone; `peek`: how many tiles open a popover before Check (the peek line's form).
  type Row = { id: string; locked: number[]; prompt: string; note: string | null; peek: number; template?: string; choices: string[]; answer: string; hint: string; onCorrect: string };
  const rows: Row[] = [
    { id: "L1-2:phrase:katib", locked: [0], prompt: "Complete the translation.", note: "New words: {al} at the front means the, and {fi} means in.", peek: 2, template: "The _____ is in the office.", choices: ["writer", "book", "door"], answer: "writer", hint: "The first word uses the {root:ktb} {root} in the person {pattern}.", onCorrect: "{definiteref:katib} {fi} {definiteref:maktab} means: the writer is in the office." },
    { id: "L1-3:phrase:maftuh", locked: [1], prompt: "What does this phrase mean?", note: null, peek: 1, choices: ["The door is open", "He opened the door", "The key to the door"], answer: "The door is open", hint: "The second word uses the {root:fth} {root} in the same {pattern} as {wordref:maktub}.", onCorrect: "{definiteref:bab} {wordref:maftuh} means “the door is open” even though Arabic leaves out “is” here." },
    { id: "L2-1:phrase:alima", locked: [0, 1], prompt: "Complete the translation.", note: "New word: {wa} means and.", peek: 1, template: "The _____ and the writer _____.", choices: ["scholar · knew", "scholar · wrote", "opener · knew"], answer: "scholar · knew", hint: "Both words before {wa} come from the {root:alm} {root}.", onCorrect: "{wordref:alima} {definiteref:alim} {waref:katib} means: the scholar and the writer knew." },
    { id: "L2-2:phrase:malam", locked: [1, 2], prompt: "Complete the translation.", note: null, peek: 1, template: "This is a _____ _____.", choices: ["known · landmark", "known · scholar", "written · book"], answer: "known · landmark", hint: "Both words after {hatha} come from the {root:alm} {root}.", onCorrect: "{hatha} {wordref:malam} {wordref:malum} means: this is a known landmark." },
    { id: "L2-3:phrase:mahfuz", locked: [1], prompt: "Complete the translation.", note: null, peek: 3, template: "The book is _____ in the office.", choices: ["protected", "written", "open"], answer: "protected", hint: "The word after {definiteref:kitab} uses the {root:hfz} {root}.", onCorrect: "{definiteref:kitab} {wordref:mahfuz} {fi} {definiteref:maktab} means: the book is protected in the office." },
    { id: "L2-4:phrase:manzar", locked: [1], prompt: "Complete the translation.", note: null, peek: 2, template: "This is a _____ we know.", choices: ["view", "landmark", "office"], answer: "view", hint: "The word after {hatha} uses the {root:nzr} {root}.", onCorrect: "{hatha} {wordref:manzar} {wordref:malum} means: this is a view we know." },
    { id: "L3-1:phrase:darasa", locked: [0, 1], prompt: "Complete the translation.", note: null, peek: 1, template: "The _____ _____ the book.", choices: ["learner · studied", "scholar · studied", "learner · wrote"], answer: "learner · studied", hint: "The first two words share the {root:drs} {root}.", onCorrect: "{wordref:darasa} {definiteref:daris} {definiteref:kitab} means: the learner studied the book." },
    { id: "L3-2:phrase:alima_f", locked: [0], prompt: "Complete the translation.", note: "New word: {maa} means with.", peek: 2, template: "The _____ is with the writer.", choices: ["scholar", "learner", "guardian"], answer: "scholar", hint: "The first word comes from the {root:alm} {root}.", onCorrect: "{definiteref:alima_f} {maa} {definiteref:katib} means: the scholar is with the writer." },
    { id: "L3-3:phrase:jalasa", locked: [0], prompt: "Complete the translation.", note: "{wa} is written joined to the word after it.", peek: 3, template: "The learner _____ and studied the book.", choices: ["sat", "looked", "wrote"], answer: "sat", hint: "The first word uses the {root:jls} {root}.", onCorrect: "{wordref:jalasa} {definiteref:daris} {waref:darasa} {definiteref:kitab} means: the learner sat and studied the book." },
    { id: "L3-4:phrase:madkhal", locked: [2], prompt: "Complete the translation.", note: "In the last two words, only the second starts with {al}.", peek: 3, template: "The learner is at the library _____.", choices: ["entrance", "lounge", "office"], answer: "entrance", hint: "The word before {definiteref:maktaba} uses the {root:dkhl} {root}.", onCorrect: "{definiteref:daris} {fi} {wordref:madkhal} {definiteref:maktaba} means: the learner is at the library entrance." },
    { id: "L3-5:phrase:makhraj", locked: [0, 3], prompt: "Complete the translation.", note: "New word: {min} means from.", peek: 3, template: "The learner _____ through the library _____.", choices: ["left · exit", "entered · entrance", "left · entrance"], answer: "left · exit", hint: "Look for the {root:khrj} {root} in the first and fourth words.", onCorrect: "{wordref:kharaja} {definiteref:daris} {min} {wordref:makhraj} {definiteref:maktaba} means: the learner left through the library exit." },
  ];
  // Each English word a choice names, and the vetted word it stands for: a choice only names what is already taught.
  const CHOICE_WORDS: Record<string, WordId> = {
    writer: "katib", "writer's": "katib", book: "kitab", door: "bab", wrote: "kataba", written: "maktub", office: "maktab",
    open: "maftuh", opened: "fataha", key: "miftah", opener: "fatih", scholar: "alim", knew: "alima", known: "malum",
    landmark: "malam", protected: "mahfuz", guardian: "hafiz", view: "manzar", looked: "nazara", learner: "daris",
    studied: "darasa", sat: "jalasa", lounge: "majlis", entered: "dakhala", entrance: "madkhal", left: "kharaja", exit: "makhraj",
  };
  const FUNCTION_WORDS = new Set(["the", "is", "he", "to", "a", "an"]);
  const compiled = LESSON_IDS.flatMap((id) => compileLesson(id).steps).filter((s) => s.kind === "story" && s.display.type === "phrase");
  assert.deepEqual(compiled.map((s) => s.id), rows.map((r) => r.id), "every phrase step in the course, in order");
  for (const row of rows) {
    const step = compiled.find((s) => s.id === row.id)!;
    assert.ok(step.kind === "story" && step.display.type === "phrase");
    if (step.kind !== "story" || step.display.type !== "phrase") continue;
    const check = step.display.check!;
    const word = WORDS[step.display.wordId];
    const lessonId = row.id.split(":")[0] as LessonId;
    assert.equal(step.display.wholeClip, true, `${row.id}: Hear phrase plays its own clip`);
    // The heading, then the note under it (or the heading alone); the peek line is the card's, never the manifest's.
    assert.equal(step.title ?? step.copy, row.prompt, `${row.id} heading`);
    assert.equal(step.title ? step.copy : null, row.note, `${row.id} note`);
    assert.doesNotMatch(`${step.title ?? ""} ${step.copy}`, /peek|underlined/i, `${row.id}: no peek line in the manifest`);
    assert.equal(peekableTiles(step.display.wordId, check.lockedWords ?? []), row.peek, `${row.id} peek tiles`);
    assert.deepEqual(check.lockedWords, row.locked, `${row.id} locked words`);
    assert.equal(check.blankTemplate, row.template, `${row.id} template`);
    assert.deepEqual([...check.choices].sort(), [...row.choices].sort(), `${row.id} choices`);
    assert.equal(check.choices[check.correctIndex], row.answer, `${row.id} answer`);
    assert.equal(check.copy.wrongHint, row.hint, `${row.id} hint`);
    assert.equal(check.copy.onCorrect, row.onCorrect, `${row.id} onCorrect`);
    // A blank template filled with the answer is the phrase's own English; whole-phrase choices name it outright.
    if (row.template) {
      const fills = blankFills(row.answer);
      assert.equal(blankTemplateParts(row.template).map((p, i) => p + (fills[i] ?? "")).join(""), `${word.phraseEnglish}.`, `${row.id} filled template`);
    } else assert.equal(row.answer, word.phraseEnglish, `${row.id} answer is the phrase's English`);
    // Locked words are this lesson's own words (the ones the check tests); every peek tile is older or glue.
    const tokens = splitArabicTokens(word.phraseVoweled);
    for (const i of row.locked) {
      const id = phraseTokenWord(tokens[i]);
      assert.ok(id && WORDS[id].lessonId === lessonId, `${row.id}: locked word ${i} (${tokens[i]}) is this lesson's word`);
    }
    assert.deepEqual(phraseCheckTargets(step.display.wordId, row.locked), row.locked.map((i) => phraseTokenWord(tokens[i])), `${row.id} hidden targets`);
    // Every content word a choice names is taught by the end of this lesson (the curriculum's own word lists).
    const taught = taughtThrough(lessonId);
    for (const c of row.choices) {
      for (const w of c.toLowerCase().split(/[\s·]+/).filter((x) => x && !FUNCTION_WORDS.has(x))) {
        const id = CHOICE_WORDS[w];
        assert.ok(id, `${row.id}: no vetted word for "${w}" (${c})`);
        assert.ok(taught.has(id), `${row.id}: "${w}" (${id}) is not taught yet`);
      }
    }
    // Locked Chapter 3 glosses: a choice never names a taught word by another sense.
    for (const c of row.choices) assert.doesNotMatch(c, /\b(desk|sitting room|sitting|outside of|inner)\b/i, `${row.id}: ${c}`);
  }
  // The peek line is shared copy, worded from the card's own count of peek tiles.
  assert.equal(UI_COPY.read.peekHelp, "Tap underlined words for help.");
  assert.equal(UI_COPY.read.peekHelpOne, "Tap the underlined word for help.");
  const guided = readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8");
  assert.match(guided, /const peekHelp = peekable === 0 \? null : peekable === 1 \? UI_COPY\.read\.peekHelpOne : UI_COPY\.read\.peekHelp;/);
  assert.match(guided, /if \(!isPeekTile\(chunk, lockedWords\)\) return tile;/, "the card and the count share one peek rule");
  // The phrase tiles' glosses and popovers read the taught sense: مَكْتَب is "office", never "desk".
  assert.equal(wordRefInfo("maktab").meaning, "office");
  assert.equal(wordRefInfo("maktab", undefined, "definite").meaning, "the office");
});

test("Phrase checks: no glossary example names a locked target before Check (مِنْ's example names مَخْرَج), and Check restores it", () => {
  // Every vetted word an example's Arabic holds (or sits in) is declared in `contains` or `wordIds`.
  for (const id of GLOSSARY_IDS) {
    const ex = GLOSSARY[id].example;
    const declared = new Set([...(ex.contains ?? []), ...(ex.wordIds ?? [])]);
    // A token is a vetted word bare, with الـ, or joined to its وَ (وَالكَاتِب).
    const tokenWord = (t: string) => phraseTokenWord(t) ?? WORD_IDS.find((w) => joinedWaForm(w) === t) ?? null;
    const found = [...ex.arabic, ex.inWord ?? ""].flatMap((a) => splitArabicTokens(a)).map(tokenWord).filter((w): w is WordId => w !== null);
    for (const w of found) assert.ok(declared.has(w), `${id}: its example holds ${w} but does not declare it`);
    for (const w of ex.contains ?? []) assert.ok(found.includes(w), `${id}: declares ${w}, which its example does not hold`);
  }
  assert.deepEqual(GLOSSARY.min.example.contains, ["makhraj"]);
  // L3-5 Step 9: the two locked words are hidden before Check, so مِنْ's card (the note's {min} and the tile) drops its example.
  const step = compileLesson("L3-5").steps.find((s) => s.id === "L3-5:phrase:makhraj")!;
  assert.ok(step.kind === "story" && step.display.type === "phrase" && step.display.check);
  if (step.kind !== "story" || step.display.type !== "phrase" || !step.display.check) return;
  const targets = new Set(phraseCheckTargets("makhraj", step.display.check.lockedWords));
  assert.deepEqual([...targets], ["kharaja", "makhraj"]);
  assert.ok(GLOSSARY.min.example.contains?.some((w) => targets.has(w)), "the example would spoil the check");
  // Across the course: every glossary card a phrase check can open before Check (its heading, note and glue tiles).
  for (const s of LESSON_IDS.flatMap((id) => compileLesson(id).steps)) {
    if (s.kind !== "story" || s.display.type !== "phrase" || !s.display.check) continue;
    const hidden = new Set(phraseCheckTargets(s.display.wordId, s.display.check.lockedWords));
    const terms = new Set([...glossaryTerms(`${s.title ?? ""} ${s.copy}`).map((t) => t.termId), ...phraseChunks(phraseWords(WORDS[s.display.wordId].phraseVoweled)).map((c) => chunkLookup(c).term).filter((t): t is GlossaryId => t !== null)]);
    for (const term of terms) {
      const ex = GLOSSARY[term].example;
      const leaks = [...(ex.contains ?? []), ...(ex.wordIds ?? [])].filter((w) => hidden.has(w));
      if (leaks.length) assert.ok((ex.contains ?? []).some((w) => hidden.has(w)) || (ex.wordIds ?? []).some((w) => hidden.has(w)), `${s.id}: {${term}} is blocked`);
    }
  }
  // The card drops the whole example (Arabic, caption, example clip) for a hidden contained word; the definition,
  // symbol and the term's own clip stay. The check's scope adds its targets only until Check.
  const card = readFileSync("src/components/ui/GlossaryTerm.tsx", "utf8");
  assert.match(card, /const blocked = \(entry\.example\.contains \?\? \[\]\)\.some\(\(id\) => hidden\?\.has\(id\)\);/);
  assert.match(card, /const example: GlossaryExample = blocked\s*\? \{ arabic: \[\] \}/);
  assert.match(card, /const exampleClip = audioKey && !ownClip && !\(spoils && example\.arabic\.length === 0\) \? audioKey : null;/);
  assert.match(card, /\{ownClip \? speaker\(ownClip\) : null\}/, "the term's own clip stays");
  const guided = readFileSync("src/components/lesson/GuidedSteps.tsx", "utf8");
  assert.match(guided, /const targets = phraseCheckTargets\(display\.wordId, check\.lockedWords\);/);
  assert.match(guided, /<CopyScopeProvider value=\{ex\.checked \? scope : preCheckScope\}>/);
  const check = guided.slice(guided.indexOf("function PhraseCheck("), guided.indexOf("function BlankTemplate("));
  assert.ok(check.indexOf("<CopyScopeProvider") < check.indexOf("<ExercisePrompt"), "the scope covers the heading and the note");
  assert.ok(check.indexOf("<PhrasePlate") < check.indexOf("</CopyScopeProvider>"), "…and the tiles");
});

test("Completion recap: taught words only (no retired مِنْظَار), locked teaching glosses as tile text and name, balanced rows", () => {
  // Families are cut from the curriculum's own word lists, so a lexicon word no lesson teaches never shows.
  assert.deepEqual(familySoFar("nzr", "L2-4").map((w) => w.id), ["nazara", "nazir", "manzar"]);
  const l2p = recapRoots("L2-P").flatMap((r) => familySoFar(r, "L2-P").map((w) => w.id));
  assert.equal(l2p.length, 10, `L2-P: ${l2p.join()}`);
  assert.ok(!l2p.includes("minzar"));
  for (const id of LESSON_IDS) {
    const taught = taughtThrough(id);
    for (const rootId of recapRoots(id)) {
      const words = familySoFar(rootId, id);
      assert.ok(!words.some((w) => w.id === "minzar"), `${id}: no مِنْظَار`);
      for (const w of words) assert.ok(taught.has(w.id), `${id}: ${w.id} is taught`);
      // Nothing taught disappears: every taught word of the root is there.
      assert.deepEqual(words.map((w) => w.id), wordsOfRoot(rootId).filter((w) => taught.has(w.id)).map((w) => w.id), `${id}/${rootId}`);
    }
  }
  // Locked standalone teaching glosses: the tile's visible gloss, and its accessible name is built from the same line.
  const locked: Partial<Record<WordId, string>> = { jalis: "Seated", dakhil: "Inside", kharij: "Outside", maktab: "An office", majlis: "A lounge", madkhal: "An entrance", makhraj: "An exit", nazir: "An observer" };
  for (const [id, gloss] of Object.entries(locked) as [WordId, string][]) assert.equal(copyText(wordGloss(WORDS[id])), gloss, id);
  assert.equal(teachingGloss("maktab"), "Office");
  assert.equal(teachingGloss("makhraj"), "An exit");
  assert.equal(teachingGloss("nazir"), "An observer");
  // Popovers: مَخْرَج is "an exit"; a bare نَاظِر "an observer", النَّاظِر "the observer"; المَكْتَب "the office".
  assert.equal(wordRefInfo("makhraj").meaning, "an exit");
  assert.equal(wordRefInfo("makhraj", undefined, "definite").meaning, "an exit", "no vetted definite مَخْرَج: the bare popover");
  assert.equal(wordRefInfo("nazir").meaning, "an observer");
  assert.equal(wordRefInfo("nazir", undefined, "definite").meaning, "the observer");
  const recap = readFileSync("src/components/mastery/FamilyRecap.tsx", "utf8");
  assert.match(recap, /aria-label=\{uiText\(UI_COPY\.common\.hearQuoted, \{ what: copyText\(wordGloss\(w\)\) \}\)\}/);
  assert.match(recap, /<CopyText line=\{wordGloss\(w\)\} \/>/);
  assert.match(recap, /onClick=\{\(\) => void play\(w\.id, \[wordAudioKey\(w\.id\)\]\)\}/, "a tile plays its own bare clip (نَاظِر plays nazir)");
  assert.doesNotMatch(recap, /stationHear|wordSlotLabel|w\.english/, "no role or lexicon meaning in a tile's name");
  // Rows: as few as possible, longest first, never more than one tile apart; centered; one tile width per card.
  assert.deepEqual(recapRows(3, 3), [3]);
  assert.deepEqual(recapRows(4, 3), [2, 2]);
  assert.deepEqual(recapRows(4, 4), [4]);
  assert.deepEqual(recapRows(5, 3), [3, 2]);
  assert.deepEqual(recapRows(5, 4), [3, 2]);
  assert.deepEqual(recapRows(7, 3), [3, 2, 2]);
  assert.deepEqual(recapRows(7, 4), [4, 3]);
  assert.deepEqual(recapRows(1, 3), [1]);
  assert.deepEqual(recapCols([3]), { base: 3, sm: 3 });
  assert.deepEqual(recapCols([2, 1]), { base: 2, sm: 3 }, "a short card never stretches its tiles");
  assert.deepEqual(recapCols([7, 4, 5]), { base: 3, sm: 4 });
  assert.match(recap, /className=\{cn\("h-0 basis-full", !desktop\.has\(end\) && "sm:hidden", !phone\.has\(end\) && "hidden sm:block"\)\}/);
  assert.doesNotMatch(recap, /RoleKey/, "no Root / Pattern legend on the card");
});

test("Capstones: a story check's why names what to notice, never the sentence's full English (that waits for the victory read)", () => {
  const why: Record<string, string> = {
    "L1-P:0": "{definiteref:katib} follows {wordref:fataha} and tells you who opened the door.",
    "L1-P:3": "{definiteref:maktub} describes the book just before it, {definiteref:kitab}.",
    "L2-P:0": "{definiteref:malam} tells you where the observer is.",
    "L2-P:2": "{definiteref:nazir} {waref:katib} names the two people who opened the book.",
    "L3-P:0": "{definiteref:maktaba} tells you which place the learner entered.",
    "L3-P:1": "The first word, {definiteref:alima_f}, identifies the scholar.",
    "L3-P:2": "{waref:darasa} tells you what the learner did after sitting down.",
    "L3-P:3": "{maa} {definiteref:alima_f} tells you who went with the learner.",
  };
  const seen: string[] = [];
  for (const id of ["L1-P", "L2-P", "L3-P"] as const) {
    const english = STORIES[id]!.sentences.map((x) => x.english.replace(/\.$/, "").toLowerCase());
    for (const spec of LESSON_MANIFESTS[id].steps) {
      if (spec.kind !== "sentence_read" || !spec.check) continue;
      const key = `${id}:${spec.sentence}`;
      seen.push(key);
      assert.equal(spec.check.onCorrect, why[key], key);
      assert.ok(!copyText(spec.check.onCorrect!).toLowerCase().includes(english[spec.sentence]), `${key}: no full translation`);
    }
    // The victory read still has every sentence's English (Show English), the Root lens and the whole story.
    const victory = LESSON_MANIFESTS[id].steps.find((s) => s.kind === "story_read");
    assert.ok(victory?.kind === "story_read" && victory.fullPassage && victory.rootLens, `${id} victory read`);
    assert.ok(STORIES[id]!.sentences.every((x) => x.english.length > 0));
  }
  assert.deepEqual(seen.sort(), Object.keys(why).sort());
  // L1-P's checks: the approved choices, the right one first in the manifest.
  const l1 = LESSON_MANIFESTS["L1-P"].steps.filter((s) => s.kind === "sentence_read" && s.check);
  assert.deepEqual(l1.map((s) => (s.kind === "sentence_read" ? s.check?.choices : null)), [["The writer", "The opener"], ["The written book", "The open book", "The writer's book"]]);
  const l3s3 = LESSON_MANIFESTS["L3-P"].steps.find((s) => s.kind === "sentence_read" && s.sentence === 3);
  assert.equal(l3s3?.kind === "sentence_read" ? l3s3.check?.hint : "", "Turn on the Root lens and tap the word after {maa}.");
  // The feedback sheet anchors on a story beat's check (its question and every choice clear the sheet), and reruns
  // when the stage resizes (the Root lens after an answer).
  const runner = readFileSync("src/components/lesson/LessonRunner.tsx", "utf8");
  assert.match(runner, /const story = stepEl\.querySelector\("\[data-qa=story-question\]"\);/);
  assert.match(runner, /const anchor = story \?\? stepEl;/);
  assert.match(runner, /const question = story \?\? stepEl\.querySelector\("\[data-qa=exercise-prompt\], h2, h1"\) \?\? stepEl;/, "other steps keep their question anchor");
  assert.match(runner, /observer\.observe\(stage\);/);
});
