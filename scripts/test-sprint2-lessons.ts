/**
 * Sprint 2 verification: audio manifest, lesson / review / placement plans, and lesson economy.
 * Run: npx tsx scripts/test-sprint2-lessons.ts — pure Node, no browser, exits non-zero on failure.
 */
import assert from "node:assert/strict";
import { AUDIO_CLIPS, AUDIO_KEY_PATTERN } from "../src/data/audioManifest";
import { DOT_FAMILIES, LESSONS, LESSON_IDS, PLACEMENT_GATE } from "../src/data/mvpCurriculum";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, GLUE_WORDS, PATTERNS, ROOTS, WORDS, WORD_IDS } from "../src/data/mvpLexicon";
import type { LessonId } from "../src/data/types";
import { NON_CONNECTORS, isNonConnector, matchesUnvoweled, splitArabicTokens, stripHarakat } from "../src/engine/arabicUtils";
import { Rating, type AttemptSignal } from "../src/engine/fsrsEngine";
import { completeLesson, completeQuickReview, createInitialState, passPlacement } from "../src/engine/gameState";
import type { GameState, TransitionResult } from "../src/engine/gameTypes";
import { buildLessonPlan, buildPlacementSteps, buildReviewSteps, letterPairs, phraseForStar, type LessonStep } from "../src/engine/lessonPlan";
import { seededShuffle } from "../src/engine/random";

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
corpus.push(...Object.values(PATTERNS), ...DOT_FAMILIES.flat(), [...NON_CONNECTORS].join(" "));
const corpusStripped = corpus.map(stripHarakat);
const ARABIC = /[؀-ۿ]/;

function assertVetted(text: string, where: string) {
  if (!ARABIC.test(text)) return;
  const ok = corpus.some((c) => c.includes(text)) || corpusStripped.some((c) => c.includes(stripHarakat(text)) && stripHarakat(text) === text);
  assert.ok(ok, `${where}: "${text}" is not a vetted string or substring`);
}

function arabicOf(step: LessonStep): string[] {
  switch (step.kind) {
    case "intro_letters":
      return [...step.letters];
    case "sound_dot_letter":
      return [...step.options];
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

test("L1-1 guided arc: letters → bab → kataba/kitab → ك-ت-ب reveal → forge katib/maktab → phrase + blind audio", () => {
  const kinds = buildLessonPlan("L1-1").steps.map((s) => s.kind);
  const steps = buildLessonPlan("L1-1").steps;
  assert.equal(kinds[0], "intro_letters");
  const reveal = kinds.indexOf("root_reveal");
  assert.ok(reveal > kinds.indexOf("imprint"));
  const forged = steps.filter((s) => s.kind === "morph_craft").map((s) => ("wordId" in s ? s.wordId : null));
  assert.deepEqual(forged, ["katib", "maktab"]);
  assert.ok(steps.findIndex((s) => s.kind === "morph_craft") > reveal);
  const blind = steps.filter((s) => s.kind === "blind_audio").map((s) => ("wordId" in s ? s.wordId : null));
  assert.deepEqual(blind, ["bab", "kataba", "kitab", "katib", "maktab"]);
  assert.ok(kinds.includes("sound_dot_letter") && kinds.includes("join_or_break") && kinds.includes("phrase_fill"));
});

test("sound_dot_letter: answer is the word's actual letter at that position, foils from its dot family", () => {
  for (const step of buildLessonPlan("L1-1").steps) {
    if (step.kind !== "sound_dot_letter") continue;
    const letters = [...stripHarakat(WORDS[step.wordId].voweled)];
    assert.equal(step.options[step.correctIndex], letters[step.position]);
    assert.ok(DOT_FAMILIES.some((f) => step.options.every((o) => f.includes(o))));
  }
});

test("join_or_break: answers follow the non-connector rule (ا د ذ ر ز و)", () => {
  for (const lessonId of LESSON_IDS) {
    for (const step of buildLessonPlan(lessonId).steps) {
      if (step.kind !== "join_or_break") continue;
      assert.equal(step.joins, !isNonConnector(step.letters[0]));
      assert.equal(step.correctIndex, step.joins ? 0 : 1);
      assert.ok(letterPairs(step.wordId).some((p) => p.letters.join("") === step.letters.join("")));
    }
  }
});

test("standard lessons: 5-beat loop once — imprint each word, forge derived, phrase + blind audio each word", () => {
  for (const lesson of LESSONS.filter((l) => l.kind === "standard")) {
    const steps = buildLessonPlan(lesson.id).steps;
    for (const id of lesson.wordIds) {
      assert.equal(steps.filter((s) => s.kind === "imprint" && s.wordId === id).length, 1, `${lesson.id} imprint ${id}`);
      assert.equal(steps.filter((s) => s.kind === "phrase_fill" && s.wordId === id).length, 1, `${lesson.id} phrase ${id}`);
      assert.equal(steps.filter((s) => s.kind === "blind_audio" && s.wordId === id).length, 1, `${lesson.id} blind ${id}`);
    }
    const lastImprintOrForge = Math.max(...steps.map((s, i) => (s.kind === "imprint" || s.kind === "morph_craft" ? i : -1)));
    const firstPhrase = steps.findIndex((s) => s.kind === "phrase_fill");
    assert.ok(lastImprintOrForge < firstPhrase, `${lesson.id}: Beats 1–2 cycle across all words before Beats 3–5`);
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
  assert.ok(kinds("L2-3").includes("sound_dot_word") && kinds("L2-3").includes("deduce"));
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

/* ---------- Lesson economy & state ---------- */

test("full Learn path: sequential, all 21 words at 1★, lesson Ink 25×8 + 40 + 60 = 300", () => {
  let s = createInitialState();
  for (const id of LESSON_IDS) {
    const attempts = Object.fromEntries(buildLessonPlan(id).steps.flatMap((st) => (st.kind === "blind_audio" ? [[st.wordId, CLEAN]] : [])));
    s = must(completeLesson(s, id, T0, attempts));
  }
  assert.equal(Object.keys(s.unlockedWords).length, 21);
  assert.equal(s.ink, 300);
  assert.ok(Object.values(s.unlockedWords).every((w) => w?.starTier === 1));
  assert.equal(must(completeLesson(s, "L1-1", T0)).ink, 310, "replay pays +10");
});

test("locked lessons are refused (no deep-link bypass)", () => {
  assert.equal(completeLesson(createInitialState(), "L1-3", T0).ok, false);
});

test("blind-audio miss → first FSRS grade is Again; L1-1 → Milestone 1 with katib + maktab deployed", () => {
  const s = must(completeLesson(createInitialState(), "L1-1", T0, { bab: { correct: false, latencyMs: 4000, hintTaps: 0, audioReplays: 0 } }));
  assert.equal(s.milestone, 1);
  assert.equal(s.squad.units[0], "katib");
  assert.equal(s.squad.frontTerrain, "maktab");
  assert.ok(s.unlockedWords.bab!.fsrsCard.due < s.unlockedWords.kataba!.fsrsCard.due, "missed word is due sooner");
});

test("placement pass: L1-1 + L1-2 done, 6 words, +60 Ink, 3 tiles deployed, Milestone 2, next node L1-3", () => {
  const s = must(passPlacement(createInitialState(), 4, T0));
  assert.deepEqual(s.completedLessonIds, ["L1-1", "L1-2"]);
  assert.equal(Object.keys(s.unlockedWords).length, 6);
  assert.equal(s.ink, 60);
  assert.deepEqual([s.squad.units[0], s.squad.frontTerrain, s.squad.ward], ["katib", "maktab", "maktub"]);
  assert.equal(s.milestone, 2);
  assert.equal(passPlacement(createInitialState(), 3, T0).ok, false);
});

test("Quick Review: +30 Ink, 12h 2× boost, clean 2★ phrase fill counts toward 3★", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", T0));
  s = { ...s, unlockedWords: { ...s.unlockedWords, katib: { ...s.unlockedWords.katib!, starTier: 2 } } };
  const r = must(completeQuickReview(s, [{ wordId: "katib", attempt: CLEAN, twoStarPhraseFill: true }, { wordId: "bab", attempt: CLEAN }], T0));
  assert.equal(r.ink, s.ink + 30);
  assert.equal(r.boostExpiresAt, T0 + 12 * 3600_000);
  assert.equal(r.unlockedWords.katib!.clean2StarPhraseFills, 1);
  assert.equal(r.unlockedWords.bab!.clean2StarPhraseFills, 0);
  assert.equal(r.unlockedWords.bab!.cleanReviews, 1);
});

test("Mastery Check: a crafted word reached by its lesson logs a review instead of re-unlocking", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", T0));
  s = { ...s, unlockedWords: { ...s.unlockedWords, maktub: { ...s.unlockedWords.katib!, source: "craft", cleanReviews: 0 } } };
  const before = s.unlockedWords.maktub!;
  const after = must(completeLesson(s, "L1-2", T0 + 1000, { maktub: CLEAN })).unlockedWords.maktub!;
  assert.equal(after.source, "craft");
  assert.equal(after.cleanReviews, before.cleanReviews + 1);
  assert.equal(Rating.Good, 3);
});

/* ---------- Report ---------- */

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(`\n${passed} passed, ${failures.length} failed`);
  process.exit(1);
}
console.log(`${passed} passed, 0 failed`);
