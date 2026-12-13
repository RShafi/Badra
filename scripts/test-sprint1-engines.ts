/**
 * Sprint 1 engine + content verification. Run: npx tsx scripts/test-sprint1-engines.ts
 * Pure Node: no browser, no timers. Exits non-zero on any failure.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LESSONS, LESSON_IDS, PLACEMENT_GATE } from "../src/data/mvpCurriculum";
import { FOUNDATIONAL_IDS, GLUE_WORDS, PATTERN_WORD_IDS, ROOTS, WORDS, WORD_IDS } from "../src/data/mvpLexicon";
import { CHARMS, VAULTS } from "../src/data/mvpVaults";
import type { WordId } from "../src/data/types";
import {
  NON_CONNECTORS,
  getRootLetterMask,
  letterClusters,
  isNonConnector,
  splitArabicTokens,
  stripHarakat,
} from "../src/engine/arabicUtils";
import {
  Rating,
  createCardOnUnlock,
  evaluateAscension,
  gradeAttempt,
  isCleanAttempt,
  type StoredCard,
} from "../src/engine/fsrsEngine";
import {
  completeLesson,
  createInitialState,
  currentClaimableInk,
  devForceDue,
  isLessonUnlocked,
  earlyCraft,
  finalize,
  passPlacement,
  recordReview,
  recordVaultClear,
  slotCharm,
  claimIdleInk,
  completeQuickReview,
} from "../src/engine/gameState";
import type { GameState, TransitionResult } from "../src/engine/gameTypes";
import { resolveHeroState } from "../src/engine/heroState";
import {
  HOUR_MS,
  baseRatePerHour,
  claimableInk,
  completedRootFamilyCount,
  completedRootsBonus,
  levelUpgradeCost,
} from "../src/engine/idleEconomy";
import { resolveUiTier } from "../src/engine/milestones";
import { getLabel, labelText } from "../src/lib/uiLabels";
import { VAULTS_PARKED } from "../src/lib/featureFlags";
import { canOpenLesson, lessonAccess } from "../src/engine/devAccess";
import { buildLessonPlan } from "../src/engine/lessonPlan";
import { createStepQueue, queueCanGoNext, queueCommitsProgress, queueJump } from "../src/engine/stepQueue";
import { buildDevFixture } from "../src/store/devFixtures";
import { useDevModeStore } from "../src/store/devMode";
import { useBadraStore } from "../src/store/useBadraStore";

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
function expectOk(result: TransitionResult): GameState {
  if (!result.ok) throw new Error(`transition refused: ${result.reason}`);
  return result.state;
}

const T0 = Date.UTC(2026, 10, 25, 12, 0, 0);
const DAY = 24 * HOUR_MS;

/* ======================= arabicUtils ======================= */

test("stripHarakat removes the dagger alif: هٰذَا → هذا", () => {
  assert.equal(stripHarakat("هٰذَا"), "هذا");
  assert.equal(stripHarakat("ٰ"), "");
});

test("stripHarakat removes every class in the locked range and nothing else", () => {
  const marks = ["ً", "َ", "ِ", "ّ", "ْ", "ٖ", "ٟ", "ؐ", "ؚ", "ۖ", "ۭ", "ٰ"];
  assert.equal(stripHarakat(`ب${marks.join("")}ت`), "بت");
  assert.equal(stripHarakat("ـ"), "ـ", "tatweel is a letter-extension, not a haraka");
  assert.equal(stripHarakat("آ إ"), "آ إ", "precomposed alif forms are letters");
});

test("stripHarakat(1★) equals the vetted 3★ form for all 21 words", () => {
  for (const id of WORD_IDS) assert.equal(stripHarakat(WORDS[id].voweled), WORDS[id].unvoweled, id);
});

test("NON_CONNECTORS is exactly ا د ذ ر ز و", () => {
  assert.deepEqual([...NON_CONNECTORS].sort(), ["ا", "د", "ذ", "ر", "ز", "و"].sort());
  for (const c of ["ا", "د", "ذ", "ر", "ز", "و", "رَ", "وّ"]) assert.ok(isNonConnector(c), c);
  for (const c of ["ب", "ت", "ك", "م", "ن", "ظ", "ع"]) assert.ok(!isNonConnector(c), c);
});

test("splitArabicTokens splits vetted phrases on whitespace", () => {
  assert.deepEqual(splitArabicTokens(" هذا  باب المكتب "), ["هذا", "باب", "المكتب"]);
});

test("Base-letter clusters: shadda + vowel in either order is one cluster, so root masks never shift (النَّاظِر)", () => {
  const vetted = splitArabicTokensForTest(WORDS.nazir.phraseVoweled)[0]; // النَّاظِر
  const shaddaFirst = vetted;
  const vowelFirst = vetted.replace("\u0651\u064E", "\u064E\u0651").replace("\u064E\u0651\u064E", "\u064E\u0651");
  for (const form of [shaddaFirst, vowelFirst]) {
    const clusters = letterClusters(form);
    assert.deepEqual(clusters.map((c) => c.base), ["ا", "ل", "ن", "ا", "ظ", "ر"], form);
    assert.equal(clusters.map((c) => c.text).join(""), form, "clusters rebuild the exact text");
    const mask = getRootLetterMask(form, ROOTS.nzr.letters);
    assert.deepEqual(mask.map((m) => m.isRoot), [false, false, true, false, true, true], form);
    assert.equal(mask[2].text.length, 3, "ن + shadda + fatha stay together");
  }
  // UTF-16 safety: a word is never indexed by code unit.
  assert.equal(letterClusters(WORDS.manzar.voweled).length, 4);
});

test("getRootLetterMask marks root letters across harakat without altering text", () => {
  const mask = getRootLetterMask("كَاتِب", ROOTS.ktb.letters);
  assert.deepEqual(mask.map((m) => m.isRoot), [true, false, true, true]);
  assert.deepEqual(mask.map((m) => m.text), ["كَ", "ا", "تِ", "ب"]);
  for (const id of WORD_IDS) {
    const w = WORDS[id];
    if (!w.rootId) continue;
    const m = getRootLetterMask(w.voweled, ROOTS[w.rootId].letters);
    assert.equal(m.map((s) => s.text).join(""), w.voweled, `${id}: segments rejoin to the original`);
    assert.equal(m.filter((s) => s.isRoot).length, 3, `${id}: exactly 3 root letters found`);
  }
});

/* ======================= Content vs SPEC.md ======================= */

const spec = readFileSync(join(__dirname, "..", "SPEC.md"), "utf8");
const cells = (line: string) => line.split("|").slice(1, -1).map((c) => c.trim().replace(/^`|`$/g, ""));
const specWordRows = spec.split(/\r?\n/).filter((l) => /^\| `\w+` \| `(\w+|null)` \|/.test(l)).map(cells);

test("SPEC §7B table parsed: 37 rows (21 through Chapter 2, 16 from Chapter 3)", () => assert.equal(specWordRows.length, 37));

test("Lexicon matches SPEC §7B verbatim (every Arabic field, craft cost, target index)", () => {
  for (const row of specWordRows) {
    const [id, root, role, voweled, partial, unvoweled, english, phrase, phraseEnglish, , craft, tts, phrasePartial, target] = row;
    const w = WORDS[id as WordId];
    assert.ok(w, `missing ${id}`);
    assert.equal(w.rootId ?? "null", root, `${id}.rootId`);
    assert.equal(w.role, role.split(" ")[0].replace(/`/g, ""), `${id}.role`);
    assert.equal(w.voweled, voweled, `${id}.voweled`);
    assert.equal(w.partial, partial, `${id}.partial`);
    assert.equal(w.unvoweled, unvoweled, `${id}.unvoweled`);
    assert.equal(w.english, english, `${id}.english`);
    assert.equal(w.phraseVoweled, phrase, `${id}.phraseVoweled`);
    assert.equal(w.phraseEnglish, phraseEnglish, `${id}.phraseEnglish`);
    assert.equal(String(w.craftInkCost), craft, `${id}.craftInkCost`);
    assert.equal(w.ttsOverride, tts, `${id}.ttsOverride`);
    assert.equal(w.phrasePartial, phrasePartial, `${id}.phrasePartial`);
    assert.equal(String(w.phraseTargetIndex), target, `${id}.phraseTargetIndex`);
  }
});

test("phraseUnvoweled is derived (stripHarakat) and target index aligns across all 3 phrase forms", () => {
  for (const id of WORD_IDS) {
    const w = WORDS[id];
    assert.equal(w.phraseUnvoweled, stripHarakat(w.phraseVoweled), id);
    const forms = [w.phraseVoweled, w.phrasePartial, w.phraseUnvoweled].map(splitArabicTokens);
    assert.ok(forms.every((t) => t.length === forms[0].length), `${id}: token counts differ`);
    const target = stripHarakat(splitArabicTokens(w.phraseVoweled)[w.phraseTargetIndex]);
    assert.ok(target.endsWith(w.unvoweled), `${id}: token ${w.phraseTargetIndex} is not the word`);
  }
});

test("Pattern words vs Foundational words: 25 / 12 (Chapter 3 adds 11 / 5); the 9 Chapter 1–2 place / tool / ward words are the Workbench Charms", () => {
  assert.equal(PATTERN_WORD_IDS.length, 25);
  assert.deepEqual([...FOUNDATIONAL_IDS].sort(), ["alima", "bab", "dakhala", "darasa", "dars", "fataha", "hafiza", "jalasa", "kataba", "kharaja", "kitab", "nazara"]);
  // The Vaults are parked (§11E): Chapter 3's place words are hand tiles, never charms.
  const vaultEra = (id: WordId) => LESSONS.find((l) => l.id === WORDS[id].lessonId)!.chapter <= 2;
  const charmWords = WORD_IDS.filter((id) => vaultEra(id) && ["place", "tool", "ward"].includes(WORDS[id].role));
  assert.equal(charmWords.length, 9);
  assert.deepEqual(CHARMS.map((c) => c.wordId).sort(), [...charmWords].sort());
});

test("craftInkCost is non-null only on maktub 45, miftah 55, maftuh 55, malam 60, malum 60", () => {
  const priced = Object.fromEntries(WORD_IDS.filter((id) => WORDS[id].craftInkCost !== null).map((id) => [id, WORDS[id].craftInkCost]));
  assert.deepEqual(priced, { maktub: 45, miftah: 55, maftuh: 55, malam: 60, malum: 60 });
});

test("Every word is taught by exactly the lesson it names; lessons cover 36 of the 37 words (minzar is parked with the Vaults)", () => {
  const taught = LESSONS.flatMap((l) => l.wordIds.map((w) => [w, l.id] as const));
  assert.equal(taught.length, 36);
  assert.deepEqual(WORD_IDS.filter((id) => !taught.some(([w]) => w === id)), ["minzar"], "the L2-4 blueprint drops مِنْظَار from the path");
  for (const [w, l] of taught) assert.equal(WORDS[w].lessonId, l, w);
  assert.deepEqual(LESSON_IDS, ["L1-1", "L1-2", "L1-3", "L1-P", "L2-1", "L2-2", "L2-3", "L2-4", "L2-P", "L3-1", "L3-2", "L3-3", "L3-4", "L3-5", "L3-P"]);
  assert.deepEqual(LESSONS.map((l) => l.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
});

test("Plain-English copy (titles, summaries, glosses) contains no Arabic script", () => {
  const ARABIC = /[؀-ۿ]/;
  for (const l of LESSONS) {
    assert.ok(!ARABIC.test(l.title), `${l.id}.title`);
    assert.ok(!ARABIC.test(l.summary), `${l.id}.summary`);
  }
  for (const id of WORD_IDS) {
    assert.ok(!ARABIC.test(WORDS[id].english), `${id}.english`);
    assert.ok(!ARABIC.test(WORDS[id].phraseEnglish), `${id}.phraseEnglish`);
  }
  for (const v of VAULTS) assert.ok(!ARABIC.test(v.name), `${v.id}.name`);
});

test("Passages match SPEC §7C verbatim", () => {
  for (const id of ["L1-P", "L2-P"] as const) {
    const p = LESSONS.find((l) => l.id === id)!.passage!.text;
    assert.ok(spec.includes(`\`${p}\``), `${id} passage drifted from SPEC`);
  }
  // Chapter 3's story (no old passage): every sentence as SPEC §7C lists it.
  for (const st of LESSONS.find((l) => l.id === "L3-P")!.story!.sentences) assert.ok(spec.includes(`\`${st.text}\``), `L3-P sentence drifted from SPEC: ${st.text}`);
});

test("Glue words match SPEC §7C", () => {
  for (const g of Object.values(GLUE_WORDS)) assert.ok(spec.includes(`\`${g.text}\` (*${g.english}*)`), g.id);
});

test("Vaults match SPEC §7E (index, lock, target, Forges / Redraw, Boss Lock, reward)", () => {
  const rows = spec.split(/\r?\n/).filter((l) => /^\| `\d+` \| `[12]-\d` \|/.test(l)).map(cells);
  assert.equal(rows.length, 10);
  const LOCK = { Meaning: "meaning", Whisper: "whisper", "Root Chain": "root_chain" } as const;
  const NAMES = { Meaning: "meaning", Whisper: "whisper", "Root Chain": "root_chain" } as const;
  for (const [index, id, name, lock, target, budget, boss, reward, perForge] of rows) {
    const vault = VAULTS.find((v) => v.id === id)!;
    assert.equal(String(vault.vaultIndex), index, id);
    assert.equal(vault.name, name.replace(/\*\*/g, "").replace(/^Boss: /, ""), `${id} name`);
    assert.equal(vault.lockKind, LOCK[lock as keyof typeof LOCK], `${id} lock`);
    assert.equal(String(vault.targetScore), target, `${id} target`);
    assert.equal(budget, `${vault.forges} / ${vault.redraws}`, `${id} budget`);
    assert.ok(reward.startsWith(`+${vault.inkReward} Ink`), `${id} reward`);
    assert.equal(boss === "—", vault.bossLock === undefined, `${id} boss`);
    assert.deepEqual(perForge.split(" · ").map((k) => NAMES[k as keyof typeof NAMES]), vault.lockKinds, `${id} lock per Forge`);
  }
  assert.deepEqual(VAULTS.filter((v) => v.bossLock).map((v) => [v.id, v.bossLock!.wordId, v.bossLock!.counterRootId]), [
    ["1-5", "maftuh", "fth"],
    ["2-5", "malum", "alm"],
  ]);
});

/* ======================= idleEconomy ======================= */

test("Idle rate formula and +5% per completed Root Family", () => {
  assert.equal(completedRootsBonus(2), 1.1);
  assert.equal(baseRatePerHour({ highestVaultCleared: 2, totalWordStars: 10, completedRootFamilyCount: 0 }), 12 + 8 + 30);
  assert.ok(Math.abs(baseRatePerHour({ highestVaultCleared: 0, totalWordStars: 0, completedRootFamilyCount: 1 }) - 12.6) < 1e-9);
});

test("Completed Root Family requires Foundational words too", () => {
  const ktbDerived = new Set<WordId>(["katib", "maktab", "maktub"]);
  assert.equal(completedRootFamilyCount(ktbDerived), 0);
  assert.equal(completedRootFamilyCount(new Set<WordId>([...ktbDerived, "kataba", "kitab"])), 1);
});

test("Claimable Ink caps at 12h", () => {
  const base = { lastClaimAt: T0, ratePerHour: 10, boostExpiresAt: null };
  assert.equal(claimableInk({ ...base, now: T0 + 6 * HOUR_MS }), 60);
  assert.equal(claimableInk({ ...base, now: T0 + 12 * HOUR_MS }), 120);
  assert.equal(claimableInk({ ...base, now: T0 + 30 * HOUR_MS }), 120);
  assert.equal(claimableInk({ ...base, now: T0 - HOUR_MS }), 0);
  assert.equal(claimableInk({ ...base, lastClaimAt: null, now: T0 }), 0);
});

test("2× Review Boost doubles while active, not after", () => {
  const base = { lastClaimAt: T0, ratePerHour: 10.5, now: T0 + 2 * HOUR_MS };
  assert.equal(claimableInk({ ...base, boostExpiresAt: T0 + 3 * HOUR_MS }), 42);
  assert.equal(claimableInk({ ...base, boostExpiresAt: T0 + HOUR_MS }), 21);
});

test("Ceramic level upgrade costs 40 × currentLevel, capped at Lv 5", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(levelUpgradeCost), [40, 80, 120, 160, null]);
});

/* ======================= fsrsEngine ======================= */

test("Implicit grading from accuracy, latency and hint/audio taps", () => {
  assert.equal(gradeAttempt({ correct: false, latencyMs: 800 }), Rating.Again);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 6001 }), Rating.Hard);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 2000, hintTaps: 2, audioReplays: 1 }), Rating.Hard);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 6000 }), Rating.Good);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 1500 }), Rating.Good);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 1499 }), Rating.Easy);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 900, hintTaps: 1 }), Rating.Good);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 6000, hintTaps: 1 }), Rating.Good, "1 hint ≤ 6000ms → Good");
  assert.equal(gradeAttempt({ correct: true, latencyMs: 6001, hintTaps: 1 }), Rating.Hard);
  assert.equal(gradeAttempt({ correct: true, latencyMs: 900, hintTaps: 2 }), Rating.Hard, "2 hints at any latency → Hard");
  assert.equal(gradeAttempt({ correct: true, latencyMs: 900, audioReplays: 1 }), Rating.Good, "a replay rules out Easy");
  assert.equal(gradeAttempt({ correct: true, latencyMs: 2000, audioReplays: 3 }), Rating.Hard);
  assert.ok(isCleanAttempt({ correct: true, latencyMs: 9000 }));
  assert.ok(isCleanAttempt({ correct: true, latencyMs: 900, audioReplays: 1 }), "1 replay is still clean");
  assert.ok(!isCleanAttempt({ correct: true, latencyMs: 900, audioReplays: 2 }));
  assert.ok(!isCleanAttempt({ correct: true, latencyMs: 900, hintTaps: 1 }));
});

test("A freshly unlocked card is not due for at least a day (no minute-scale steps)", () => {
  const card = createCardOnUnlock(T0);
  assert.ok(card.due >= T0 + DAY, `due in ${(card.due - T0) / HOUR_MS}h`);
  assert.equal(JSON.parse(JSON.stringify(card)).due, card.due, "JSON-safe");
});

test("Star ascension thresholds (pure)", () => {
  const card = (stability: number): StoredCard => ({ ...createCardOnUnlock(T0), stability });
  const base = { cleanReviews: 2, clean2StarPhraseFills: 0 };
  assert.equal(evaluateAscension({ ...base, starTier: 1, card: card(5) }), 2);
  assert.equal(evaluateAscension({ ...base, starTier: 1, card: card(4.99) }), 1);
  assert.equal(evaluateAscension({ ...base, cleanReviews: 1, starTier: 1, card: card(30) }), 1);
  assert.equal(evaluateAscension({ starTier: 2, card: card(14), cleanReviews: 9, clean2StarPhraseFills: 2 }), 3);
  assert.equal(evaluateAscension({ starTier: 2, card: card(13.9), cleanReviews: 9, clean2StarPhraseFills: 2 }), 2);
  assert.equal(evaluateAscension({ starTier: 3, card: card(0.1), cleanReviews: 0, clean2StarPhraseFills: 0 }), 3, "never demotes");
});

test("Real FSRS schedule promotes 1★ → 2★ after clean reviews push stability ≥ 5 days", () => {
  let s = onboard(createInitialState(), T0);
  let now = T0;
  for (let i = 0; i < 6 && s.unlockedWords.katib!.starTier === 1; i++) {
    now = s.unlockedWords.katib!.fsrsCard.due;
    s = expectOk(recordReview(s, "katib", { correct: true, latencyMs: 2500 }, now));
  }
  const katib = s.unlockedWords.katib!;
  assert.equal(katib.starTier, 2, `stability ${katib.fsrsCard.stability.toFixed(2)}, clean ${katib.cleanReviews}`);
  assert.ok(katib.fsrsCard.stability >= 5);
  assert.equal(s.milestone, 4, "first 2★ promotion unlocks Milestone 4");
});

function splitArabicTokensForTest(phrase: string) {
  return phrase.trim().split(/\s+/u);
}

/* ======================= Game state & milestones ======================= */

/** Completes L1-1 + L1-2 (the whole first root family). */
function onboard(state: ReturnType<typeof createInitialState>, now: number) {
  let s = state;
  for (const id of ["L1-1", "L1-2"] as const) s = expectOk(completeLesson(s, id, now));
  return s;
}

test("Fresh state: current curriculum version, drills don't auto-play, hero starts L1-1", () => {
  const s = createInitialState();
  assert.equal(s.autoPlayDrills, false);
  assert.equal(s.curriculumVersion, 2);
  const hero = resolveHeroState(s, T0);
  assert.ok(hero.kind === "start_first_word" && hero.lessonId === "L1-1", JSON.stringify(hero));
});

test("L1-1 + L1-2 → 6 words at 1★, Milestone 1, +50 Ink (2 × 25), guided maktab charm, hero → L1-3", () => {
  const s1 = expectOk(completeLesson(createInitialState(), "L1-1", T0));
  assert.deepEqual(Object.keys(s1.unlockedWords).sort(), ["bab", "kataba", "kitab"]);
  assert.equal(s1.milestone, 0, "M1 waits for the whole first root family (L1-2)");
  const s = onboard(createInitialState(), T0);
  assert.deepEqual(Object.keys(s.unlockedWords).sort(), ["bab", "kataba", "katib", "kitab", "maktab", "maktub"]);
  assert.equal(s.milestone, 1);
  assert.equal(s.ink, 50);
  assert.deepEqual(s.charms, ["maktab"]);
  assert.equal(s.lastInkClaimAt, null, "Idle Ink starts at Milestone 2");
  const hero = resolveHeroState(s, T0);
  assert.ok(hero.kind === "next_lesson" && hero.lessonId === "L1-3", JSON.stringify(hero));
});

test("Learn path is sequential; replays pay +10", () => {
  const s0 = createInitialState();
  assert.equal(completeLesson(s0, "L1-2", T0).ok, false);
  assert.equal(completeLesson(s0, "L1-P", T0).ok, false);
  const s1 = onboard(s0, T0);
  const s2 = expectOk(completeLesson(s1, "L1-1", T0 + HOUR_MS));
  assert.equal(s2.ink, 60);
  assert.equal(s2.completedLessonIds.length, 2);
});

test("Completing L1-3 (the first Tool, miftah) reaches Milestone 3", () => {
  const s = expectOk(completeLesson(onboard(createInitialState(), T0), "L1-3", T0));
  assert.equal(s.milestone, 3);
  assert.ok(s.unlockedWords.miftah);
});

test("Placement ≥ 4/5 → L1-1 + L1-2 complete, 6 words, +60 Ink only, auto-slotted charms, Milestone 2", () => {
  assert.equal(passPlacement(createInitialState(), 3, T0).ok, false);
  const s = expectOk(passPlacement(createInitialState(), 4, T0));
  assert.deepEqual(s.completedLessonIds, PLACEMENT_GATE.completesLessonIds);
  assert.equal(Object.keys(s.unlockedWords).length, 6);
  assert.equal(s.ink, 60);
  assert.equal(s.milestone, 2);
  assert.deepEqual(s.charms, ["maktab", "maktub"]);
  assert.equal(s.lastInkClaimAt, T0);
  assert.equal(resolveHeroState(s, T0).kind, "next_lesson");
});

test("Staggered charm kinds: Ward refused at M1, Tool refused before M3", () => {
  let s = onboard(createInitialState(), T0);
  s = { ...s, ink: 500, milestone: 2 };
  assert.equal(slotCharm({ ...s, milestone: 1 }, "maktub", T0).ok, false);
  s = expectOk(slotCharm(s, "maktub", T0));
  s = expectOk(completeLesson(s, "L1-3", T0));
  assert.equal(s.milestone, 3, "first Tool (miftah) unlocks Milestone 3");
  assert.equal(slotCharm({ ...s, milestone: 2 }, "miftah", T0).ok, false);
  s = expectOk(slotCharm(s, "miftah", T0));
  assert.deepEqual(s.charms, ["maktab", "maktub", "miftah"]);
});

test("Early Craft: only priced words, root must be unlocked, Mastery Check on reaching its lesson", () => {
  let s = expectOk(completeLesson(createInitialState(), "L1-1", T0));
  s = { ...s, ink: 999, milestone: 2 };
  assert.equal(earlyCraft(s, "fatih", T0).ok, false, "fatih has no craft price");
  assert.equal(earlyCraft(s, "miftah", T0).ok, false, "fth root not unlocked yet");
  s = expectOk(earlyCraft(s, "maktub", T0));
  assert.equal(s.unlockedWords.maktub!.source, "craft");
  const beforeInk = s.ink;
  s = expectOk(completeLesson(s, "L1-2", T0 + DAY));
  assert.equal(s.unlockedWords.maktub!.cleanReviews, 1, "Mastery Check logged a clean review");
  assert.equal(s.unlockedWords.maktub!.source, "craft", "no duplicate unlock");
  assert.equal(s.ink, beforeInk + 25, "lesson Ink still granted");
});

test("Max 3 Workbench Charms", () => {
  let s = expectOk(passPlacement(createInitialState(), 5, T0));
  s = { ...s, milestone: 3, unlockedWords: { ...s.unlockedWords, miftah: s.unlockedWords.maktub, maftuh: s.unlockedWords.maktub } };
  s = expectOk(slotCharm(s, "miftah", T0));
  assert.equal(slotCharm(s, "maftuh", T0).ok, false);
});

test("Idle claim after +6h at Milestone 2 (Vault 1-1 cracked)", () => {
  let s = onboard(createInitialState(), T0);
  s = expectOk(recordVaultClear(s, 1, T0));
  assert.equal(s.milestone, 2);
  assert.equal(s.ink, 50 + 35);
  // 6 words at 1★, Vault 1-1 cracked, and the whole K-T-B family (+5%).
  const rate = (12 + 4 * 1 + 3 * 6) * 1.05;
  assert.equal(currentClaimableInk(s, T0 + 6 * HOUR_MS), Math.floor(6 * rate));
  s = expectOk(claimIdleInk(s, T0 + 6 * HOUR_MS));
  assert.equal(s.ink, 85 + Math.floor(6 * rate));
  assert.equal(currentClaimableInk(s, T0 + 6 * HOUR_MS), 0);
});

test("First FSRS review due → Milestone 3 and Quick Review hero; sprint grants +30 & 12h boost", () => {
  let s = onboard(createInitialState(), T0);
  s = expectOk(recordVaultClear(s, 1, T0));
  s = devForceDue(s, T0 + HOUR_MS, 6);
  assert.equal(s.milestone, 3);
  const hero = resolveHeroState(s, T0 + HOUR_MS);
  assert.ok(hero.kind === "quick_review" && hero.dueCount === 6, JSON.stringify(hero));
  const attempts = (["bab", "kataba", "kitab", "katib", "maktab", "maktub"] as WordId[]).map((wordId) => ({
    wordId,
    attempt: { correct: true, latencyMs: 2000 },
  }));
  const after = expectOk(completeQuickReview(s, attempts, T0 + HOUR_MS));
  assert.equal(after.ink, s.ink + 30);
  assert.equal(after.boostExpiresAt, T0 + 13 * HOUR_MS);
});

test("Milestones never regress", () => {
  const s = finalize({ ...createInitialState(), milestone: 3 }, T0);
  assert.equal(s.milestone, 3);
});

/* ======================= uiLabels ======================= */

test("UI tier resolution: word count gated by milestone, override wins", () => {
  assert.equal(resolveUiTier(12, 2, null), 1, "Tier 2 waits for Milestone 3");
  assert.equal(resolveUiTier(12, 3, null), 2);
  assert.equal(resolveUiTier(21, 3, null), 2, "Tier 3 waits for Milestone 4");
  assert.equal(resolveUiTier(21, 4, null), 3);
  assert.equal(resolveUiTier(0, 0, 3), 3);
});

test("Labels per tier follow SPEC §4", () => {
  assert.equal(labelText(getLabel("root", 1)), "Root");
  assert.equal(labelText(getLabel("root", 2)), "Root (الجذر)");
  assert.deepEqual(getLabel("root", 3), { parts: [{ text: "الجذر", lang: "ar" }], hover: "Root" });
  assert.equal(labelText(getLabel("pattern", 1)), "Word pattern");
  assert.equal(labelText(getLabel("faail", 1)), "Doer");
  assert.equal(labelText(getLabel("mafal", 1)), "Place (Charm)");
  assert.equal(labelText(getLabel("mifaal", 2)), "مِفْعَال · Tool");
  assert.equal(labelText(getLabel("mafool", 3)), "مَفْعُول");
  // The 2× boost doubles Idle Ink, so the label names it only while the Vault game is live.
  const boost = VAULTS_PARKED ? "" : " (2× boost)";
  assert.equal(labelText(getLabel("review", 2)), `Quick Review${boost}`);
  assert.equal(labelText(getLabel("review", 3)), `مُرَاجَعَة${boost}`);
});

/* ======================= Dev Mode (opt-in, never touches progress) ======================= */

test("Dev Mode defaults to off, and toggles without touching the game store", () => {
  assert.equal(useDevModeStore.getState().devMode, false, "off by default");
  assert.equal(useDevModeStore.getState().toolsRevealed, false, "the QA drawer is hidden by default");
  // A learner with real progress: Chapter 1 + a Vault, FSRS cards and Ink.
  useBadraStore.setState(buildDevFixture(4, Date.UTC(2026, 0, 1)));
  const snapshot = (s: ReturnType<typeof useBadraStore.getState>) =>
    JSON.stringify({ c: s.completedLessonIds, w: s.unlockedWords, m: s.milestone, i: s.ink, ch: s.charms, v: s.highestVaultCleared });
  const before = snapshot(useBadraStore.getState());
  useDevModeStore.getState().setDevMode(true);
  assert.equal(useDevModeStore.getState().devMode, true);
  assert.equal(snapshot(useBadraStore.getState()), before, "turning Dev Mode on writes nothing to progress");
  useDevModeStore.getState().toggleDevMode();
  assert.equal(useDevModeStore.getState().devMode, false);
  useDevModeStore.getState().setDevMode(true);
  useDevModeStore.getState().exitDev();
  assert.deepEqual([useDevModeStore.getState().devMode, useDevModeStore.getState().toolsRevealed], [false, false], "Exit Dev turns both off");
  assert.equal(snapshot(useBadraStore.getState()), before, "completion, unlocked words, FSRS cards, milestone and Ink are unchanged");
  assert.ok(!("devMode" in useBadraStore.getState()), "Dev Mode is not part of the persisted game state");
});

test("Dev Mode opens every lesson; off, the learner's real locks are back exactly", () => {
  const fresh = createInitialState();
  const afterCh1 = buildDevFixture(4, Date.UTC(2026, 0, 1));
  for (const state of [fresh, afterCh1]) {
    for (const id of LESSON_IDS) {
      const real = state.completedLessonIds.includes(id) ? "done" : isLessonUnlocked(state, id) ? "next" : "locked";
      assert.equal(lessonAccess(state, id, false), real, `${id}: Dev Mode off is the normal lock`);
      assert.equal(lessonAccess(state, id, true), real === "locked" ? "dev" : real, `${id}: Dev Mode marks bypassed nodes "dev", never "done"`);
      assert.equal(canOpenLesson(state, id, true), true, `${id}: Dev Mode opens it`);
      assert.equal(canOpenLesson(state, id, false), real !== "locked");
    }
  }
  assert.equal(lessonAccess(fresh, "L2-1", false), "locked");
  assert.equal(lessonAccess(fresh, "L1-1", true), "next", "a learner's real next lesson stays 'next'");
  assert.equal(lessonAccess(afterCh1, "L1-P", true), "done", "real completion keeps its checkmark in Dev Mode");
});

test("Step jumper: free-navigation (ungraded) runs only, in range, and the run never commits progress", () => {
  const steps = buildLessonPlan("L2-1").steps;
  assert.equal(steps.length, 12);
  const preview = createStepQueue(steps, { replay: true });
  assert.equal(queueJump(preview, 11).index, 11, "jump straight to Beat 12");
  assert.equal(queueJump(preview, 1).index, 1, "Beat 2 (the ear contrast)");
  assert.equal(queueJump(preview, 12), preview, "out of range is ignored");
  assert.equal(queueJump(preview, -1), preview);
  assert.equal(queueCanGoNext(queueJump(preview, 11)), true, "Next (Finish) works on the last step");
  assert.equal(queueCommitsProgress(preview), false, "a dev preview saves nothing");
  const learner = createStepQueue(steps);
  assert.equal(queueJump(learner, 11), learner, "a normal graded run can't jump");
  assert.equal(queueCommitsProgress(learner), true);
});
/* ======================= Report ======================= */

for (const f of failures) console.error(`✗ ${f}`);
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
