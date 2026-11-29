/**
 * Sprint 2 verification: audio manifest, lesson / review / placement plans, and lesson economy.
 * Run: npx tsx scripts/test-sprint2-lessons.ts — pure Node, no browser, exits non-zero on failure.
 */
import assert from "node:assert/strict";
import { AUDIO_CLIPS, AUDIO_KEY_PATTERN } from "../src/data/audioManifest";
import { DOT_FAMILIES, LESSONS, LESSON_IDS, LETTER_NOTES, PLACEMENT_GATE } from "../src/data/mvpCurriculum";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, GLUE_WORDS, PATTERNS, ROOTS, WORDS, WORD_IDS } from "../src/data/mvpLexicon";
import type { CousinOption, LessonId, WordId } from "../src/data/types";
import {
  NON_CONNECTORS,
  formBaseLetters,
  hasDefiniteArticle,
  isNonConnector,
  isSunLetterArticle,
  letterForms,
  matchesUnvoweled,
  segmentLetters,
  splitArabicTokens,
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
  isGradedStep,
  sunLetterToken,
  buildPlacementSteps,
  buildReviewSteps,
  letterPairs,
  phraseForStar,
  sameDots,
  stepConcepts,
  type LessonStep,
} from "../src/engine/lessonPlan";
import { seededShuffle } from "../src/engine/random";

const ONB = ["L1-1a", "L1-1b", "L1-1c"] as const;

let passed = 0;
const failures: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
  } catch (error) {
    failures.push(`✗ ${name}\n    ${error instanceof Error ? error.message : String(error)}`);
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
for (const l of LESSONS) corpus.push(...(l.focusLetters ?? []), l.passage?.text ?? "");
corpus.push(...Object.values(PATTERNS), ...DOT_FAMILIES.flatMap((f) => [f.base, ...f.members.map((m) => m.letter)]), ...Object.keys(LETTER_NOTES), [...NON_CONNECTORS].join(" "));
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
      return "letters" in step.card ? [...step.card.letters] : [];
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
    default:
      return [];
  }
}

function assertChoice(step: LessonStep) {
  if (!("correctIndex" in step)) return;
  const options = (step as { options: readonly unknown[] }).options;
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
  assert.equal(AUDIO_CLIPS.filter((c) => c.kind === "glue").length, Object.keys(GLUE_WORDS).length);
  assert.equal(AUDIO_CLIPS.filter((c) => c.kind === "duel").length, 8);
  assert.equal(AUDIO_CLIPS.filter((c) => c.kind === "passage").length, 2);
  for (const c of AUDIO_CLIPS) assertVetted(c.text, `clip ${c.key}`);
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

test("L1-1 is three short sub-lessons: 1a ب + ا → بَاب, ك + ت → كَتَبَ · 1b كِتَاب → reveal ك-ت-ب · 1c forge كَاتِب, مَكْتَب", () => {
  const all = (["L1-1a", "L1-1b", "L1-1c"] as const).flatMap((id) => buildLessonPlan(id).steps);
  const at = (pred: (s: LessonStep) => boolean, what: string) => {
    const i = all.findIndex(pred);
    assert.ok(i >= 0, `missing ${what}`);
    return i;
  };
  const teachLetters = (letters: string) => (s: LessonStep) => s.kind === "teach" && s.card.topic === "letters" && s.card.letters.join("") === letters;
  const build = (id: string) => (s: LessonStep) => s.kind === "word_build" && s.wordId === id;
  const forge = (id: string) => (s: LessonStep) => s.kind === "morph_craft" && s.wordId === id;
  assert.ok(teachLetters("با")(buildLessonPlan("L1-1a").steps[0]), "L1-1a opens by teaching ب + ا");
  const order = [
    at(teachLetters("با"), "teach ب ا"),
    at((s) => s.kind === "dot_placer" && s.letter === "ب", "dot-placer ب"),
    at(build("bab"), "build bab"),
    at(teachLetters("كت"), "teach ك ت"),
    at((s) => s.kind === "dot_placer" && s.letter === "ت", "dot-placer ت"),
    at(build("kataba"), "build kataba"),
    at(build("kitab"), "build kitab"),
    at((s) => s.kind === "root_reveal" && s.rootId === "ktb", "reveal ktb"),
    at(forge("katib"), "forge katib"),
    at(forge("maktab"), "forge maktab"),
  ];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), `out of order: ${order.join(",")}`);
  const blinds = all.filter((s) => s.kind === "blind_audio").map((s) => ("wordId" in s ? s.wordId : null));
  assert.deepEqual([...blinds].sort(), ["bab", "kataba", "katib", "kitab", "maktab"]);
  const hinges = all.filter((s) => s.kind === "join_or_break");
  assert.ok(hinges.some((h) => h.kind === "join_or_break" && h.joins) && hinges.some((h) => h.kind === "join_or_break" && !h.joins), "one join and one break");
  for (const id of ["L1-1a", "L1-1b", "L1-1c"] as const) {
    const n = buildLessonPlan(id).steps.length;
    assert.ok(n >= 6 && n <= 14, `${id} has ${n} steps (keep each sub-lesson ~3–5 min)`);
  }
});

test("Pacing: L1-1a through L2-4 never run the same graded mechanic more than 2 steps in a row", () => {
  for (const lesson of LESSONS) {
    if (lesson.kind === "passage") continue;
    const graded = buildLessonPlan(lesson.id).steps.filter(isGradedStep);
    let run = 1;
    for (let i = 1; i < graded.length; i += 1) {
      run = graded[i].kind === graded[i - 1].kind ? run + 1 : 1;
      assert.ok(run <= MAX_SAME_MECHANIC_RUN, `${lesson.id}: ${run}× ${graded[i].kind} in a row`);
    }
  }
});

test("Dot-Placer ت: “two dots above” is an explicit option and the correct answer", () => {
  const step = buildLessonPlan("L1-1a").steps.find((s) => s.kind === "dot_placer" && s.letter === "ت");
  assert.ok(step && step.kind === "dot_placer");
  if (step?.kind !== "dot_placer") return;
  assert.deepEqual(step.options[step.correctIndex], { zone: "above", count: 2 });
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
      const opts = step.options as readonly unknown[];
      const keyOf = (o: unknown) => JSON.stringify(o);
      assert.ok(opts.length >= 2, `${step.id}: ${opts.length} options`);
      assert.ok(step.correctIndex >= 0 && step.correctIndex < opts.length, `${step.id}: answer index`);
      assert.equal(new Set(opts.map(keyOf)).size, opts.length, `${step.id}: duplicate option`);
      if (step.kind === "phrase_fill") {
        const unvoweled = opts.map((o) => stripHarakat(o as string));
        assert.equal(new Set(unvoweled).size, opts.length, `${step.id}: two options read the same unvoweled`);
      }
      if (step.kind === "blind_audio" || step.kind === "deduce" || step.kind === "read_meaning") {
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

test("Sun letter: L2-4 teaches that ل blends into ن (النَّاظِر) before its first such phrase", () => {
  const steps = buildLessonPlan("L2-4").steps;
  const note = steps.findIndex((s) => s.kind === "teach" && s.card.topic === "sun_letter");
  const firstSunPhrase = steps.findIndex((s) => s.kind === "phrase_fill" && sunLetterToken(s.wordId) >= 0);
  assert.ok(note >= 0 && firstSunPhrase > note, `note ${note}, phrase ${firstSunPhrase}`);
  assert.ok(isSunLetterArticle(splitArabicTokens(WORDS.nazir.phraseVoweled)[0]));
  assert.ok(!isSunLetterArticle("الكَاتِب"));
});

test("3-form strips: Start / Middle / End built only with the zero-width joiner (no added letters)", () => {
  for (const letter of ["ك", "ع", "ه", "ب"]) {
    const f = letterForms(letter);
    for (const form of [f.start, f.middle, f.end]) assert.equal(formBaseLetters(form), letter, `${letter}: ${[...form].map((c) => c.codePointAt(0)!.toString(16))}`);
  }
  assert.equal(letterForms("ا").start, "ا", "non-connectors have no distinct start form");
  for (const [letter, note] of Object.entries(LETTER_NOTES)) assert.ok(/^[a-z]+$/.test(note.audioId), `${letter} audio id`);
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
    ["maktub", [...ONB]],
    ["miftah", [...ONB, "L1-2", "L1-3"]],
    ["maftuh", [...ONB, "L1-2", "L1-3"]],
    ["malam", [...ONB, "L1-2", "L1-3", "L1-4", "L1-P", "L2-1"]],
    ["malum", [...ONB, "L1-2", "L1-3", "L1-4", "L1-P", "L2-1"]],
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
  assert.ok(buildCraftSteps("maktub", [...ONB]).some((s) => s.kind === "teach" && s.card.topic === "pattern"), "maktub before L1-2 teaches مَفْعُول");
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
  assert.ok(seen >= 5, `dot-placers across L1-1, L1-3, L2-1, L2-3 (saw ${seen})`);
});

test("Word Builder tiles are a scrambled permutation of the word's own letter clusters; Forge tray = 3 root letters + look-alikes", () => {
  for (const lessonId of LESSON_IDS) {
    for (const step of buildLessonPlan(lessonId).steps) {
      if (step.kind === "word_build") {
        const clusters = segmentLetters(WORDS[step.wordId].voweled);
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
  for (const lessonId of ["L1-2", "L1-3", "L1-4"] as LessonId[]) {
    const index = LESSON_IDS.indexOf(lessonId);
    const known = new Set(LESSONS.slice(0, index + 1).flatMap((l) => l.wordIds));
    for (const step of buildLessonPlan(lessonId).steps) {
      if (step.kind !== "blind_audio") continue;
      for (const id of step.options) assert.ok(known.has(id), `${lessonId}: foil ${id} is not known yet`);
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

test("Beat 3 follows featured exercises: duels in L1-3/L2-1, cousins in L1-2/L2-2, seal-word spotting in L1-4/L2-2", () => {
  const kinds = (id: LessonId) => buildLessonPlan(id).steps.map((s) => s.kind);
  assert.ok(kinds("L1-3").includes("acoustic_duel"));
  assert.ok(kinds("L2-1").includes("acoustic_duel"));
  assert.ok(kinds("L1-2").includes("cousin"));
  assert.equal(buildLessonPlan("L2-2").steps.filter((s) => s.kind === "cousin").length, 2);
  const spot = (id: LessonId) => buildLessonPlan(id).steps.find((s) => s.kind === "root_spotter");
  assert.equal(spot("L1-4")?.kind === "root_spotter" && spot("L1-4")?.wordId, "maftuh");
  assert.equal(spot("L2-2")?.kind === "root_spotter" && spot("L2-2")?.wordId, "malum");
  assert.ok(kinds("L2-3").includes("dot_placer") && kinds("L2-3").includes("deduce"));
  assert.ok(kinds("L2-4").includes("join_or_break") && kinds("L2-4").includes("root_spotter"));
});

test("cousin sets: true cousin shares the anchor's root; impostors never do", () => {
  assert.deepEqual(
    COUSIN_FOIL_SETS.map((c) => c.id),
    ["L1-2-ktb", "L2-2-alm-1", "L2-2-alm-2"],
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
  for (const id of ["L1-2", "L2-2"] as LessonId[]) {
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
  for (const step of buildLessonPlan("L1-3").steps) {
    if (step.kind !== "acoustic_duel") continue;
    assert.deepEqual([...step.options], [...ACOUSTIC_DUELS[step.duelId].pairs[step.pair]]);
    assert.equal(step.correctIndex, step.playSide);
  }
});

test("passages: passage text verbatim, then 2 / 3 phrase taps", () => {
  const l1 = buildLessonPlan("L1-P").steps;
  const l2 = buildLessonPlan("L2-P").steps;
  assert.equal(l1[0].kind === "passage" && l1[0].text, LESSONS.find((l) => l.id === "L1-P")!.passage!.text);
  assert.equal(l1.filter((s) => s.kind === "phrase_fill").length, 2);
  assert.equal(l2.filter((s) => s.kind === "phrase_fill").length, 3);
  const starred = buildLessonPlan("L2-P", { starOf: () => 2 }).steps.find((s) => s.kind === "phrase_fill");
  assert.equal(starred?.kind === "phrase_fill" && starred.star, 2);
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
  assert.equal(letters.length, 14);
  for (const clip of letters) {
    const [letter, note] = Object.entries(LETTER_NOTES).find(([, n]) => `letter_${n.audioId}` === clip.key)!;
    assert.equal(clip.text, note.tts, clip.key);
    assert.ok(letter === "ا" ? clip.text === "آ" : clip.text === `${letter}\u064E`, `${clip.key}: ${clip.text}`);
  }
});

/* ---------- Lesson economy & state ---------- */

function onboarded() {
  let s = createInitialState();
  for (const id of ONB) s = must(completeLesson(s, id, T0));
  return s;
}

test("full Learn path: sequential, all 21 words at 1★, lesson Ink 25×10 + 40 + 60 = 350", () => {
  let s = createInitialState();
  for (const id of LESSON_IDS) {
    const attempts = Object.fromEntries(buildLessonPlan(id).steps.flatMap((st) => (st.kind === "blind_audio" ? [[st.wordId, CLEAN]] : [])));
    s = must(completeLesson(s, id, T0, attempts));
  }
  assert.equal(Object.keys(s.unlockedWords).length, 21);
  assert.equal(s.ink, 350);
  assert.ok(Object.values(s.unlockedWords).every((w) => w?.starTier === 1));
  assert.equal(must(completeLesson(s, "L1-1a", T0)).ink, 360, "replay pays +10");
});

test("locked lessons are refused (no deep-link bypass)", () => {
  assert.equal(completeLesson(createInitialState(), "L1-3", T0).ok, false);
});

test("blind-audio miss → first FSRS grade is Again; L1-1a–L1-1c → Milestone 1 with the maktab charm slotted", () => {
  let s = must(completeLesson(createInitialState(), "L1-1a", T0, { bab: { correct: false, latencyMs: 4000, hintTaps: 0, audioReplays: 0 } }));
  assert.equal(s.milestone, 0, "M1 waits for the whole first root (L1-1c)");
  s = must(completeLesson(s, "L1-1b", T0));
  s = must(completeLesson(s, "L1-1c", T0));
  assert.equal(s.milestone, 1);
  assert.deepEqual(s.charms, ["maktab"]);
  assert.ok(s.unlockedWords.bab!.fsrsCard.due < s.unlockedWords.kataba!.fsrsCard.due, "missed word is due sooner");
});

test("placement pass: L1-1a–L1-1c + L1-2 done, 6 words, +60 Ink, 2 charms slotted, Milestone 2, next node L1-3", () => {
  const s = must(passPlacement(createInitialState(), 4, T0));
  assert.deepEqual(s.completedLessonIds, ["L1-1a", "L1-1b", "L1-1c", "L1-2"]);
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
  s = { ...s, unlockedWords: { ...s.unlockedWords, maktub: { ...s.unlockedWords.katib!, source: "craft", cleanReviews: 0 } } };
  const before = s.unlockedWords.maktub!;
  const after = must(completeLesson(s, "L1-2", T0 + 1000, { maktub: CLEAN })).unlockedWords.maktub!;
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

/* ---------- Report ---------- */

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(`\n${passed} passed, ${failures.length} failed`);
  process.exit(1);
}
console.log(`${passed} passed, 0 failed`);
