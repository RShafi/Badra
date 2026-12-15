/**
 * Root Mastery + Daily Warm-Up verification (SPEC §13). Run: npx tsx scripts/test-mastery-warmup.ts
 * Pure Node: no browser, no timers. Exits non-zero on any failure.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WORDS } from "../src/data/mvpLexicon";
import { MASTERY_UI } from "../src/data/promptTemplates";
import type { RootId, WordId } from "../src/data/types";
import { Rating, State, createCardOnUnlock, type StoredCard } from "../src/engine/fsrsEngine";
import {
  completeLesson,
  completeWarmUp,
  createInitialState,
  devResetDailyBoost,
  devSeedOverdue,
  devSetBoost,
  devSimulateInactivity,
  recordWarmUpCard,
  unlockedWordIds,
} from "../src/engine/gameState";
import type { GameState, TransitionResult } from "../src/engine/gameTypes";
import { buildWarmUpSteps } from "../src/engine/lessonPlan";
import {
  DAY_MS,
  MASTERY,
  MINUTE_MS,
  awardRoot,
  boostRemainingMs,
  createMasteryState,
  decayFloor,
  earnDailyBoost,
  effectiveRoot,
  emptyRootMastery,
  formatBoostClock,
  formatBoostLeft,
  isBoostActive,
  lessonMasteryGains,
  lessonPracticeRoots,
  localDateKey,
  muscleMemoryActive,
  normalizeMastery,
  storyWordIds,
  summarizeSession,
  tierOf,
  tierProgress,
  type RootMastery,
} from "../src/engine/rootMastery";
import { createStepQueue, queueComplete } from "../src/engine/stepQueue";
import { FOCUS_ROOTS_MAX, focusRoots, rootChapterOf, type FocusRoot } from "../src/engine/focusRoots";
import { LESSON_IDS } from "../src/data/mvpCurriculum";
import { WARM_UP_MAX_CARDS, buildWarmUpQueue, nextReviewCue, resolveWarmUpEntry, warmUpFormats, warmUpGrade } from "../src/engine/warmUp";
import { normalizeState } from "../src/store/storage";
import { vagueCopyErrors, transliterationQuoteErrors, gameTermErrors } from "../src/data/copyLint";

let passed = 0;
const failures: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
  } catch (error) {
    failures.push(`${name}\n    ${(error as Error).message.split("\n").join("\n    ")}`);
  }
}
function must(result: TransitionResult): GameState {
  if (!result.ok) throw new Error(`transition refused: ${result.reason}`);
  return result.state;
}

const T0 = Date.UTC(2026, 11, 8, 12, 0, 0);
const DAY = "2026-12-08";
const iso = (ms: number) => new Date(ms).toISOString();
const root = (points: number, peakPoints = points, lastPracticedAt: number | null = T0): RootMastery => ({
  masteryPoints: points,
  currentTier: tierOf(points),
  peakPoints,
  peakTier: tierOf(peakPoints),
  lastPracticedAt: lastPracticedAt === null ? null : iso(lastPracticedAt),
});
const card = (dueOffsetMs: number, stability = 3): StoredCard => ({ ...createCardOnUnlock(T0 - 10 * DAY_MS), due: T0 + dueOffsetMs, stability });

/* ======================= Tiers ======================= */

test("Tiers: 0★ → 1★ → 2★ → 3★ at 100 / 250 / 450 points, with in-tier progress", () => {
  assert.deepEqual([0, 99, 100, 249, 250, 449, 450].map(tierOf), [0, 0, 1, 1, 2, 2, 3]);
  assert.deepEqual(tierProgress(175), { tier: 1, fraction: 0.5 });
  assert.deepEqual(tierProgress(450), { tier: 3, fraction: 1 });
  assert.equal(MASTERY.maxPoints, 450);
  assert.equal(awardRoot(root(440), 100, {}, T0).root.masteryPoints, 450, "points cap at 3★");
});

/* ======================= Daily Warm-Up queue ======================= */

test("Warm-up cap: 12 overdue cards → 8, most overdue first, then lowest stability, then word ID", () => {
  const ids = ["kitab", "katib", "kataba", "maktab", "maktub", "bab", "fataha", "fatih", "miftah", "maftuh", "alima", "alim", "malam"] as WordId[];
  const entries = ids.map((wordId, i) => ({ wordId, card: card(i === 12 ? DAY_MS : -(12 - i) * DAY_MS, 10 - (i % 3)) }));
  const queue = buildWarmUpQueue(entries, T0);
  assert.equal(queue.length, WARM_UP_MAX_CARDS);
  assert.equal(WARM_UP_MAX_CARDS, 8);
  assert.deepEqual(queue, ids.slice(0, 8), "oldest due first; the not-yet-due card never appears");
  // Same due date: lowest stability first, then word ID.
  const tied = [
    { wordId: "maktab" as WordId, card: card(-DAY_MS, 5) },
    { wordId: "kitab" as WordId, card: card(-DAY_MS, 2) },
    { wordId: "bab" as WordId, card: card(-DAY_MS, 5) },
  ];
  assert.deepEqual(buildWarmUpQueue(tied, T0), ["kitab", "bab", "maktab"]);
  // Fewer than 8 due: all of them.
  assert.equal(buildWarmUpQueue(entries.slice(0, 3), T0).length, 3);
});

test("Warm-up formats rotate Ear Check → Meaning Recall → Quick Root Spot; a word with no root never gets a Root Spot", () => {
  assert.deepEqual(warmUpFormats(["kitab", "katib", "maktab", "maktub"]), ["ear", "meaning", "root_spot", "ear"]);
  assert.deepEqual(warmUpFormats(["kitab", "katib", "bab"]), ["ear", "meaning", "ear"], "bab has no root");
  const known: WordId[] = ["bab", "kataba", "kitab", "katib", "maktab", "maktub"];
  const steps = buildWarmUpSteps(["kitab", "katib", "maktab"], warmUpFormats(["kitab", "katib", "maktab"]), known, "t");
  assert.deepEqual(steps.map((s) => s.kind), ["blind_audio", "meaning_recall", "root_spotter"]);
  for (const step of steps) {
    if (step.kind === "blind_audio" || step.kind === "meaning_recall") {
      assert.equal(step.options.length, 3, "three choices");
      assert.ok(step.options.every((o) => known.includes(o)), "only unlocked words, never an untaught one");
      assert.equal(new Set(step.options.map((o) => WORDS[o].english)).size, 3, "three different meanings");
    }
  }
  const ear = steps[0];
  assert.ok(ear.kind === "blind_audio" && ear.copy?.wrongHint === "The word you heard was {wordref:kitab}. You get one more try with this card before the warm-up ends.");
});

/* ======================= Invisible grading ======================= */

test("Invisible grading: first try → Good, with the Root lens or a hint → Hard, missed → Again; no rating buttons", () => {
  assert.equal(warmUpGrade({ correct: true, assisted: false }), Rating.Good);
  assert.equal(warmUpGrade({ correct: true, assisted: true }), Rating.Hard);
  assert.equal(warmUpGrade({ correct: false, assisted: false }), Rating.Again);
  assert.equal(warmUpGrade({ correct: false, assisted: true }), Rating.Again);
  const s = must(completeLesson(createInitialState(), "L1-1", T0 - 20 * DAY_MS));
  const due = { ...s, unlockedWords: { ...s.unlockedWords, kitab: { ...s.unlockedWords.kitab!, fsrsCard: { ...s.unlockedWords.kitab!.fsrsCard, due: T0 - DAY_MS } } } };
  const good = must(recordWarmUpCard(due, "kitab", { correct: true, assisted: false, retry: false, boost: false }, T0)).unlockedWords.kitab!;
  const hard = must(recordWarmUpCard(due, "kitab", { correct: true, assisted: true, retry: false, boost: false }, T0)).unlockedWords.kitab!;
  const again = must(recordWarmUpCard(due, "kitab", { correct: false, assisted: false, retry: false, boost: false }, T0)).unlockedWords.kitab!;
  assert.ok(good.fsrsCard.due > hard.fsrsCard.due && hard.fsrsCard.due > again.fsrsCard.due, "Good schedules furthest out, Again soonest");
  assert.equal(again.fsrsCard.lapses, due.unlockedWords.kitab!.fsrsCard.lapses + 1);
  assert.ok(again.fsrsCard.state === State.Relearning || again.fsrsCard.state === State.Review);
  assert.equal(good.cleanReviews, due.unlockedWords.kitab!.cleanReviews + 1, "a plain right answer is a clean review");
  assert.equal(hard.cleanReviews, due.unlockedWords.kitab!.cleanReviews, "a helped answer is not");
  // The one retry after a miss never reviews the card a second time.
  const retried = must(recordWarmUpCard(due, "kitab", { correct: true, assisted: false, retry: true, boost: false }, T0)).unlockedWords.kitab!;
  assert.deepEqual(retried.fsrsCard, due.unlockedWords.kitab!.fsrsCard);
});

test("A missed card re-queues once at the end of the batch (so the batch finishes on a win), never twice", () => {
  const steps = buildWarmUpSteps(["kitab", "katib"], ["ear", "meaning"], ["bab", "kitab", "katib", "kataba"], "q");
  const miss = { correct: false, latencyMs: 1, hintTaps: 0, audioReplays: 0 };
  const hit = { ...miss, correct: true };
  let q = createStepQueue(steps);
  q = queueComplete(q, miss);
  q = queueComplete(q, hit);
  assert.equal(q.items.length, 3);
  assert.ok(q.items[2].retry && q.items[2].step.id === steps[0].id);
  q = queueComplete(q, miss);
  assert.equal(q.items.length, 3, "no second retry");
  assert.equal(q.firstOutcomes.get(steps[0].id)?.correct, false, "only the first try grades");
});

test("Per-card persistence: each answer saves its FSRS card and root gain at once; only a finished batch earns the boost", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", T0 - 20 * DAY_MS));
  const before = s.mastery.roots.ktb!.masteryPoints;
  s = must(recordWarmUpCard(s, "kitab", { correct: true, assisted: false, retry: false, boost: false }, T0));
  assert.ok(s.unlockedWords.kitab!.fsrsCard.last_review === T0, "saved on answer");
  assert.equal(s.mastery.roots.ktb!.lastPracticedAt, iso(T0));
  assert.ok(s.mastery.roots.ktb!.masteryPoints > before, "the card's root grew right away");
  assert.equal(s.mastery.boostExpiresAt, null, "no boost before the batch is finished");
  const missed = must(recordWarmUpCard(s, "kataba", { correct: false, assisted: false, retry: false, boost: false }, T0));
  assert.deepEqual(missed.mastery, s.mastery, "a miss adds nothing and takes nothing");
  const won = must(recordWarmUpCard(missed, "kataba", { correct: true, assisted: false, retry: true, boost: false }, T0));
  assert.ok(won.mastery.roots.ktb!.masteryPoints > s.mastery.roots.ktb!.masteryPoints, "the retry win still counts (smaller)");
});

/* ======================= The 60-minute 2× Boost ======================= */

test("2× Boost: the first finished warm-up of a local day starts 60 minutes; later batches that day never restart or extend it", () => {
  const s = must(completeLesson(createInitialState(), "L1-1", T0 - 20 * DAY_MS));
  const first = must(completeWarmUp(s, { firstTryWordIds: ["kitab"], cleanRun: true, boost: false, localDate: DAY }, T0));
  assert.equal(first.mastery.boostExpiresAt, iso(T0 + 60 * MINUTE_MS));
  assert.equal(first.mastery.lastBoostEarnedDate, DAY);
  assert.ok(isBoostActive(first.mastery, T0 + 59 * MINUTE_MS));
  assert.ok(!isBoostActive(first.mastery, T0 + 60 * MINUTE_MS), "gone after an hour");
  // Anti-farming: a second batch 20 minutes later (and one after expiry) leaves the timer alone.
  const second = must(completeWarmUp(first, { firstTryWordIds: ["kitab"], cleanRun: true, boost: true, localDate: DAY }, T0 + 20 * MINUTE_MS));
  assert.equal(second.mastery.boostExpiresAt, first.mastery.boostExpiresAt);
  const late = must(completeWarmUp(first, { firstTryWordIds: [], cleanRun: false, boost: false, localDate: DAY }, T0 + 3 * 60 * MINUTE_MS));
  assert.equal(late.mastery.boostExpiresAt, first.mastery.boostExpiresAt);
  // ...but the extra cards still sharpen the roots.
  assert.ok(second.mastery.roots.ktb!.masteryPoints > first.mastery.roots.ktb!.masteryPoints);
  // A new local day earns it again.
  const tomorrow = must(completeWarmUp(late, { firstTryWordIds: [], cleanRun: false, boost: false, localDate: "2026-12-09" }, T0 + DAY_MS));
  assert.equal(tomorrow.mastery.boostExpiresAt, iso(T0 + DAY_MS + 60 * MINUTE_MS));
  assert.equal(earnDailyBoost(tomorrow.mastery, T0 + DAY_MS, "2026-12-09").earned, false);
});

test("Local calendar day: computed from the timezone offset, so the boost resets at the learner's midnight", () => {
  const lateUtc = Date.UTC(2026, 11, 8, 23, 30);
  assert.equal(localDateKey(lateUtc, 0), "2026-12-08");
  assert.equal(localDateKey(lateUtc, -60), "2026-12-09", "UTC+1 is already past midnight");
  assert.equal(localDateKey(Date.UTC(2026, 11, 9, 3, 0), 300), "2026-12-08", "UTC−5 is still the evening before");
});

test("Graceful mid-lesson expiry: a boost running when a lesson starts still doubles it after the timer runs out", () => {
  const start = devSetBoost(createInitialState(), T0, 15_000, DAY);
  const finishAt = T0 + 5 * MINUTE_MS;
  assert.ok(!isBoostActive(start.mastery, finishAt), "the timer ran out mid-lesson");
  const plain = must(completeLesson(createInitialState(), "L1-1", finishAt));
  const boosted = must(completeLesson(start, "L1-1", finishAt, {}, { cleanRun: false, rootLensCount: 0, boostActiveAtStart: true }));
  const expired = must(completeLesson(start, "L1-1", finishAt, {}, { cleanRun: false, rootLensCount: 0, boostActiveAtStart: false }));
  assert.equal(plain.mastery.roots.ktb!.masteryPoints, 100, "L1-1: 60 + 2 new ktb words × 20");
  assert.equal(boosted.mastery.roots.ktb!.masteryPoints, 200, "2× for the in-progress lesson");
  assert.equal(expired.mastery.roots.ktb!.masteryPoints, 100, "a lesson started after expiry gets no boost");
});

test("Boost countdown text: minutes, then seconds under a minute; the handoff clock reads 60:00", () => {
  assert.equal(formatBoostLeft(54 * MINUTE_MS), "54m left");
  assert.equal(formatBoostLeft(53 * MINUTE_MS + 1), "54m left");
  assert.equal(formatBoostLeft(42_000), "42s left");
  assert.equal(formatBoostClock(60 * MINUTE_MS), "60:00");
  assert.equal(formatBoostClock(65_000), "1:05");
  const m = { ...createMasteryState(), boostExpiresAt: iso(T0 + 30_000) };
  assert.equal(boostRemainingMs(m, T0), 30_000);
  assert.equal(boostRemainingMs(m, T0 + 60_000), 0);
});

/* ======================= Gentle decay & Muscle Memory ======================= */

test("Decay: zero inside the 7-day grace period, then a slow drift, never below the floor", () => {
  const r = root(300, 300, T0);
  assert.equal(effectiveRoot(r, T0 + 7 * DAY_MS).masteryPoints, 300, "a week away costs nothing");
  assert.equal(effectiveRoot(r, T0 + 14 * DAY_MS).masteryPoints, 300 - 7 * MASTERY.decayPerDay, "14 days away: 7 days of slow drift");
  assert.equal(effectiveRoot(r, T0 + 400 * DAY_MS).masteryPoints, 100, "a 2★ peak never falls below 1★");
  assert.equal(decayFloor(root(450)), 250, "a 3★ peak never falls below 2★");
  assert.equal(effectiveRoot(root(450, 450, T0), T0 + 400 * DAY_MS).currentTier, 2);
  assert.equal(effectiveRoot(root(120, 120, T0), T0 + 400 * DAY_MS).masteryPoints, 100, "1★ stays 1★");
  assert.equal(effectiveRoot(root(60, 60, T0), T0 + 400 * DAY_MS).masteryPoints, 0, "a root that never reached 1★ has no floor");
  assert.deepEqual(effectiveRoot(r, T0 + 30 * DAY_MS).peakPoints, 300, "decay never lowers the peak");
  assert.equal(effectiveRoot(emptyRootMastery(), T0).masteryPoints, 0);
});

test("Muscle Memory: below the peak, gains win points back 1.5× faster until the peak, then normal speed", () => {
  const decayed = root(300, 300, T0 - 21 * DAY_MS); // 14 days past grace → 300 − 56 = 244 (1★)
  assert.equal(effectiveRoot(decayed, T0).masteryPoints, 244);
  assert.ok(muscleMemoryActive(decayed, T0));
  const small = awardRoot(decayed, 20, {}, T0);
  assert.equal(small.root.masteryPoints, 244 + 30, "20 × 1.5");
  assert.ok(small.muscleMemoryApplied);
  // 56 under the peak: 37.33 raw points close the gap at 1.5×, the rest is normal speed.
  const big = awardRoot(decayed, 60, {}, T0);
  assert.equal(big.root.masteryPoints, Math.round(244 + 56 + (60 - 56 / 1.5)));
  assert.ok(!muscleMemoryActive(big.root, T0), "back at the peak");
  assert.ok(!awardRoot(root(200), 20, {}, T0).muscleMemoryApplied, "no rebound at the peak");
});

test("Stacking: clean run × 2× Boost × Muscle Memory multiply, capped at 3× in total", () => {
  const decayed = root(300, 300, T0 - 21 * DAY_MS); // 244, 56 under the peak
  assert.equal(awardRoot(decayed, 10, { boost: true }, T0).gained, 30, "2 × 1.5 = 3×");
  assert.equal(awardRoot(decayed, 10, { boost: true, cleanRun: true }, T0).gained, 30, "1.2 × 2 × 1.5 = 3.6× is capped at 3×");
  assert.equal(awardRoot(root(0, 0), 10, { boost: true, cleanRun: true }, T0).gained, 24, "1.2 × 2 at full speed");
  assert.equal(MASTERY.maxMultiplier, 3);
});

/* ======================= Session summary ======================= */

test("Session summary: a clean run earns +20%; hints or the Root lens never subtract (standard progress)", () => {
  const plain = must(completeLesson(createInitialState(), "L1-1", T0, {}, { cleanRun: false, rootLensCount: 3, boostActiveAtStart: false }));
  const clean = must(completeLesson(createInitialState(), "L1-1", T0, {}, { cleanRun: true, rootLensCount: 0, boostActiveAtStart: false }));
  assert.equal(plain.mastery.roots.ktb!.masteryPoints, 100, "help used: the full base gain, no penalty");
  assert.equal(clean.mastery.roots.ktb!.masteryPoints, 120, "clean: +20%");
  const before = createMasteryState();
  const summary = summarizeSession(before, clean.mastery, { kind: "lesson", boostApplied: false, cleanRunNoHints: true, rootLensCount: 0 }, T0, T0);
  assert.equal(summary.roots.length, 1);
  const [ktb] = summary.roots;
  assert.deepEqual(
    { rootId: ktb.rootId, pointsBefore: ktb.pointsBefore, pointsAfter: ktb.pointsAfter, pointsGained: ktb.pointsGained, previousTier: ktb.previousTier, newTier: ktb.newTier, tieredUp: ktb.tieredUp, muscleMemoryApplied: ktb.muscleMemoryApplied },
    { rootId: "ktb", pointsBefore: 0, pointsAfter: 120, pointsGained: 120, previousTier: 0, newTier: 1, tieredUp: true, muscleMemoryApplied: false },
  );
  assert.equal(summary.cleanRunNoHints, true);
  assert.equal(summary.rootLensCount, 0);
  assert.equal(summary.kind, "lesson");
});

test("Session summary flags Muscle Memory on a decayed root, and a warm-up's clean run gets its bonus at the end", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", T0 - 60 * DAY_MS));
  s = devSimulateInactivity(s, T0, 14);
  const start = s.mastery;
  assert.ok(muscleMemoryActive(start.roots.ktb!, T0));
  s = must(recordWarmUpCard(s, "kitab", { correct: true, assisted: false, retry: false, boost: false }, T0));
  const afterCards = s.mastery.roots.ktb!.masteryPoints;
  s = must(completeWarmUp(s, { firstTryWordIds: ["kitab"], cleanRun: true, boost: false, localDate: DAY }, T0));
  assert.ok(s.mastery.roots.ktb!.masteryPoints > afterCards, "clean-run bonus at the end");
  const helped = must(completeWarmUp({ ...s, mastery: { ...s.mastery, lastBoostEarnedDate: null } }, { firstTryWordIds: [], cleanRun: false, boost: false, localDate: DAY }, T0));
  assert.equal(helped.mastery.roots.ktb!.masteryPoints, s.mastery.roots.ktb!.masteryPoints, "no clean run: no bonus and no penalty");
  const summary = summarizeSession(start, s.mastery, { kind: "warmup", boostApplied: false, cleanRunNoHints: true, rootLensCount: 0 }, T0, T0);
  assert.ok(summary.roots[0].muscleMemoryApplied);
  assert.equal(summary.roots[0].peakTierBefore, 2);
});

/* ======================= Lessons and stories ======================= */

test("Lessons grow the roots they practice; mini-passages grow their story's roots; replays save nothing", () => {
  assert.deepEqual(lessonPracticeRoots("L1-1"), ["ktb"]);
  assert.deepEqual(lessonPracticeRoots("L1-P"), ["ktb", "fth"]);
  assert.ok(storyWordIds("L2-P").includes("nazir"), "النَّاظِر (sun-letter shadda) is found");
  assert.ok(storyWordIds("L2-P").includes("katib"), "وَالكَاتِب (joined وَ) is found");
  assert.deepEqual(lessonMasteryGains("L1-3", ["fataha", "fatih", "miftah", "maftuh"]), [{ rootId: "fth", base: 60 + 4 * 20 }]);
  assert.deepEqual(lessonMasteryGains("L1-P", []), [{ rootId: "ktb", base: 40 }, { rootId: "fth", base: 40 }]);
  let s = createInitialState();
  for (const id of ["L1-1", "L1-2", "L1-3", "L1-P"] as const) s = must(completeLesson(s, id, T0));
  assert.equal(s.mastery.roots.ktb!.currentTier, 2, "Chapter 1 carries ktb to 2★");
  assert.equal(s.mastery.roots.fth!.currentTier, 1);
  const replay = must(completeLesson(s, "L1-1", T0 + DAY_MS));
  assert.deepEqual(replay.mastery, s.mastery, "a replay saves nothing");
});

/* ======================= Entry states ======================= */

test("Home / Learn entry states: locked, ready, boost active, all caught up (and done for today with extras left)", () => {
  const m = createMasteryState();
  assert.deepEqual(resolveWarmUpEntry({ cards: [], mastery: m }, T0, DAY), { kind: "locked" });
  const due = [card(-DAY_MS), card(-2 * DAY_MS), card(3 * DAY_MS)];
  assert.deepEqual(resolveWarmUpEntry({ cards: due, mastery: m }, T0, DAY), { kind: "ready", cards: 2 });
  const many = Array.from({ length: 12 }, (_, i) => card(-(i + 1) * DAY_MS));
  assert.deepEqual(resolveWarmUpEntry({ cards: many, mastery: m }, T0, DAY), { kind: "ready", cards: 8 }, "the card says at most 8");
  const boosted = earnDailyBoost(m, T0 - 10 * MINUTE_MS, DAY).mastery;
  assert.deepEqual(resolveWarmUpEntry({ cards: due, mastery: boosted }, T0, DAY), { kind: "boost_active", remainingMs: 50 * MINUTE_MS, extraCards: 2 });
  const later = T0 + 2 * 60 * MINUTE_MS;
  assert.deepEqual(resolveWarmUpEntry({ cards: [card(3 * DAY_MS)], mastery: boosted }, later, DAY), { kind: "caught_up", extraCards: 0, nextDueAt: T0 + 3 * DAY_MS, boostUsedToday: true });
  assert.deepEqual(resolveWarmUpEntry({ cards: due, mastery: boosted }, later, DAY), { kind: "caught_up", extraCards: 2, nextDueAt: T0 + 3 * DAY_MS, boostUsedToday: true });
  assert.equal(resolveWarmUpEntry({ cards: due, mastery: boosted }, later, "2026-12-09").kind, "ready", "a new day: ready again");
  assert.equal(nextReviewCue(T0 + 3 * DAY_MS, T0), "in 3 days");
  assert.equal(nextReviewCue(T0 + 5 * 60 * MINUTE_MS, T0), "within a day");
});

/* ======================= Persistence & dev hooks ======================= */

test("Persistence: a pre-mastery save is seeded from its lessons; a garbled mastery block is cleaned, never a crash", () => {
  let s = createInitialState();
  for (const id of ["L1-1", "L1-2"] as const) s = must(completeLesson(s, id, T0));
  const { mastery: _drop, ...legacy } = s;
  void _drop;
  const seeded = normalizeState(legacy);
  assert.equal(seeded.mastery.roots.ktb!.masteryPoints, s.mastery.roots.ktb!.masteryPoints, "same tiers as if earned live");
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(s))).mastery, s.mastery, "round-trips through JSON");
  const junk = normalizeMastery({ roots: { ktb: { masteryPoints: 9999, peakPoints: "x", lastPracticedAt: "nope" }, zzz: {} }, boostExpiresAt: 5, lastBoostEarnedDate: "today" });
  assert.deepEqual(junk, { roots: { ktb: { masteryPoints: 450, currentTier: 3, peakPoints: 450, peakTier: 3, lastPracticedAt: null } }, boostExpiresAt: null, lastBoostEarnedDate: null });
  assert.deepEqual(normalizeMastery(null), createMasteryState());
});

test("Dev hooks: 12 overdue cards (cap check), reset today's boost lock, a 15s boost, 14 days away", () => {
  const seeded = devSeedOverdue(createInitialState(), T0, 12);
  const entries = unlockedWordIds(seeded).map((wordId) => ({ wordId, card: seeded.unlockedWords[wordId]!.fsrsCard }));
  assert.ok(entries.length >= 12);
  assert.equal(entries.filter((e) => e.card.due <= T0).length, 12);
  const queue = buildWarmUpQueue(entries, T0);
  assert.equal(queue.length, 8);
  assert.equal(queue[0], entries.reduce((a, b) => (a.card.due <= b.card.due ? a : b)).wordId, "most overdue first");
  const used = must(completeWarmUp(seeded, { firstTryWordIds: [], cleanRun: false, boost: false, localDate: DAY }, T0));
  assert.equal(devResetDailyBoost(used).mastery.lastBoostEarnedDate, null);
  assert.equal(boostRemainingMs(devSetBoost(seeded, T0, 15_000, DAY).mastery, T0), 15_000);
  const away = devSimulateInactivity(seeded, T0, 14);
  const rootId = Object.keys(away.mastery.roots)[0] as RootId;
  assert.ok(muscleMemoryActive(away.mastery.roots[rootId]!, T0));
  assert.ok(effectiveRoot(away.mastery.roots[rootId]!, T0).currentTier < away.mastery.roots[rootId]!.peakTier, "drifted below its 2★ peak");
});

/* ======================= Focus roots (the Journey rail) ======================= */

test("Focus roots: at most four, due first, then fading, then the chapter on stage, then the most recently practiced", () => {
  assert.deepEqual(focusRoots(createInitialState(), T0, 1), [], "no roots yet: an empty list");
  // Chapters 1–2 plus L3-1 and L3-2, one lesson a minute: no card is due and nothing has faded yet.
  let s = createInitialState();
  const path = LESSON_IDS.slice(0, LESSON_IDS.indexOf("L3-3"));
  path.forEach((id, i) => {
    s = must(completeLesson(s, id, T0 + i * MINUTE_MS));
  });
  const now = T0 + 60 * MINUTE_MS;
  const ids = (list: readonly FocusRoot[]) => list.map((f) => f.rootId);
  const ch1 = focusRoots(s, now, 1);
  assert.equal(ch1.length, FOCUS_ROOTS_MAX);
  assert.deepEqual(ids(ch1).slice(0, 2), ["ktb", "fth"], "the chapter on stage leads when nothing needs attention");
  assert.deepEqual(ch1.slice(0, 2).map((f) => f.reason), ["chapter", "chapter"]);
  assert.ok(ch1.slice(2).every((f) => f.reason === "recent"), "the rest is filled by the most recent practice");
  assert.ok(lessonPracticeRoots("L3-2").includes(ch1[2].rootId), `the newest practice fills first: ${ids(ch1).join(", ")}`);
  assert.deepEqual(ids(focusRoots(s, now, 2)).slice(0, 3).sort(), ["alm", "hfz", "nzr"].sort(), "chapter 2 on stage: its three roots first");
  // A root with words due jumps to the top, the most due first; a fading root comes next.
  const dueWords = unlockedWordIds(s).filter((w) => WORDS[w].rootId === "alm");
  const oneDue = unlockedWordIds(s).find((w) => WORDS[w].rootId === "nzr")!;
  const withDue: GameState = {
    ...s,
    unlockedWords: {
      ...s.unlockedWords,
      ...Object.fromEntries([...dueWords, oneDue].map((w) => [w, { ...s.unlockedWords[w]!, fsrsCard: { ...s.unlockedWords[w]!.fsrsCard, due: now - DAY_MS } }])),
    },
    mastery: { ...s.mastery, roots: { ...s.mastery.roots, hfz: root(260, 260, now - 30 * DAY_MS) } },
  };
  const urgent = focusRoots(withDue, now, 1);
  assert.deepEqual(ids(urgent), ["alm", "nzr", "hfz", "ktb"], "due (most first), fading, then the chapter on stage");
  assert.deepEqual(urgent.map((f) => f.reason), ["due", "due", "fading", "chapter"]);
  assert.equal(urgent[0].dueWords, dueWords.length);
  assert.ok(urgent[2].fadedPoints > 0);
  // Never more than the cap, never a root twice, never a locked root.
  for (const ch of [1, 2, 3]) {
    const list = focusRoots(withDue, now, ch);
    assert.ok(list.length <= FOCUS_ROOTS_MAX && new Set(ids(list)).size === list.length, `chapter ${ch}`);
    assert.ok(ids(list).every((r) => s.mastery.roots[r] !== undefined || unlockedWordIds(s).some((w) => WORDS[w].rootId === r)), `chapter ${ch}: unlocked roots only`);
  }
  assert.equal(focusRoots(withDue, now, 1, 2).length, 2, "a smaller cap is honoured");
  assert.equal(rootChapterOf("ktb"), 1);
  assert.equal(rootChapterOf("nzr"), 2);
  assert.equal(rootChapterOf("jls"), 3);
});

/* ======================= Copy ======================= */

test("Warm-up and mastery copy: everyday English, no rating or scheduler jargon, no game words, no quotes on ʿ / ḥ", () => {
  for (const [k, line] of Object.entries(MASTERY_UI)) {
    assert.ok(!/\b(Again|Hard|Good|Easy|FSRS|interval|stability|retrievability|coins?|battle|XP|streak)\b/.test(line), `${k}: "${line}"`);
    assert.deepEqual(vagueCopyErrors(line), [], k);
    assert.deepEqual(gameTermErrors(line), [], k);
    assert.deepEqual(transliterationQuoteErrors(line), [], k);
  }
  const components = ["src/components/lesson/DailyWarmUpModal.tsx", "src/components/mastery/DailyWarmUpCard.tsx", "src/components/mastery/RootMasteryPanel.tsx", "src/components/lesson/exercises/MeaningRecall.tsx"];
  for (const f of components) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/Again\/Hard|"Easy"|"Hard"|"Good"|FSRS interval/.test(src), f);
    assert.ok(!/autoPlay|useEffect\(\(\) => \{\s*void playAudio/.test(src), `${f}: tap-to-play only`);
  }
  // The micro-key only while the Root lens is on and the word shows both colors.
  assert.match(readFileSync("src/components/lesson/exercises/MeaningRecall.tsx", "utf8"), /\{lens && word\.rootId && both \? <RoleKey \/> : null\}/);
});

/* ======================= Report ======================= */

for (const f of failures) console.error(`✗ ${f}`);
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
