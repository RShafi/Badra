/**
 * Sprint 1 engine + content verification. Run: npx tsx scripts/test-sprint1-engines.ts
 * Pure Node: no browser, no timers. Exits non-zero on any failure.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LESSONS, LESSON_IDS, PLACEMENT_GATE } from "../src/data/mvpCurriculum";
import { BATTLE_TILE_IDS, FOUNDATIONAL_IDS, GLUE_WORDS, ROOTS, WORDS, WORD_IDS } from "../src/data/mvpLexicon";
import { STAGES } from "../src/data/mvpStages";
import type { WordId } from "../src/data/types";
import {
  NON_CONNECTORS,
  getRootLetterMask,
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
  deployUnit,
  devForceDue,
  earlyCraft,
  equipTool,
  finalize,
  passPlacement,
  recordReview,
  recordStageClear,
  setWard,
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

test("SPEC §7B table parsed: 21 rows", () => assert.equal(specWordRows.length, 21));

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

test("Battle tiles vs Foundational words: 14 / 7, baseStats only on tiles", () => {
  assert.equal(BATTLE_TILE_IDS.length, 14);
  assert.deepEqual([...FOUNDATIONAL_IDS].sort(), ["alima", "bab", "fataha", "hafiza", "kataba", "kitab", "nazara"]);
  for (const id of WORD_IDS) assert.equal(WORDS[id].baseStats !== undefined, BATTLE_TILE_IDS.includes(id), id);
  for (const id of BATTLE_TILE_IDS) assert.equal(WORDS[id].baseStats!.kind, WORDS[id].role, id);
});

test("craftInkCost is non-null only on maktub 45, miftah 55, maftuh 55, malam 60, malum 60", () => {
  const priced = Object.fromEntries(WORD_IDS.filter((id) => WORDS[id].craftInkCost !== null).map((id) => [id, WORDS[id].craftInkCost]));
  assert.deepEqual(priced, { maktub: 45, miftah: 55, maftuh: 55, malam: 60, malum: 60 });
});

test("Unit stats match SPEC (HP / ATK / Ticks)", () => {
  const expected: Record<string, [number, number, number]> = {
    katib: [110, 22, 5], fatih: [115, 20, 5], alim: [105, 14, 5], hafiz: [165, 15, 6], nazir: [100, 24, 4],
  };
  for (const [id, [hp, atk, ticks]] of Object.entries(expected)) {
    const s = WORDS[id as WordId].baseStats!;
    assert.ok(s.kind === "unit" && s.hp === hp && s.atk === atk && s.ticks === ticks, id);
  }
});

test("Every word is taught by exactly the lesson it names; lessons cover all 21 words", () => {
  const taught = LESSONS.flatMap((l) => l.wordIds.map((w) => [w, l.id] as const));
  assert.equal(taught.length, 21);
  for (const [w, l] of taught) assert.equal(WORDS[w].lessonId, l, w);
  assert.deepEqual(LESSON_IDS, ["L1-1", "L1-2", "L1-3", "L1-4", "L1-P", "L2-1", "L2-2", "L2-3", "L2-4", "L2-P"]);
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
  for (const s of STAGES) assert.ok(!ARABIC.test(s.name), `${s.id}.name`);
});

test("Passages match SPEC §7C verbatim", () => {
  for (const id of ["L1-P", "L2-P"] as const) {
    const p = LESSONS.find((l) => l.id === id)!.passage!.text;
    assert.ok(spec.includes(`\`${p}\``), `${id} passage drifted from SPEC`);
  }
});

test("Glue words match SPEC §7C", () => {
  for (const g of Object.values(GLUE_WORDS)) assert.ok(spec.includes(`\`${g.text}\` (*${g.english}*)`), g.id);
});

test("Stages match SPEC §7E (index, HP/ATK/Ticks totals, rewards, seals)", () => {
  const rows = spec.split(/\r?\n/).filter((l) => /^\| `\d+` \| `[12]-\d` \|/.test(l)).map(cells);
  assert.equal(rows.length, 10);
  for (const row of rows) {
    const [index, id, , roster, , reward] = row;
    const stage = STAGES.find((s) => s.id === id)!;
    assert.equal(String(stage.stageIndex), index, id);
    assert.ok(reward.startsWith(`+${stage.inkReward} Ink`), `${id} reward`);
    let expectedHp = 0;
    for (const m of roster.matchAll(/(?:(\d)× [^`]*?)?`(\d+) \/ (\d+) \/ (\d+)`?/g)) {
      expectedHp += Number(m[1] ?? 1) * Number(m[2]);
    }
    assert.equal(stage.enemies.reduce((s, e) => s + e.hp, 0), expectedHp, `${id} total HP`);
  }
  assert.deepEqual(STAGES.filter((s) => s.seal).map((s) => [s.id, s.seal!.wordId, s.seal!.counterRootId]), [
    ["1-5", "maftuh", "fth"],
    ["2-5", "malum", "alm"],
  ]);
});

/* ======================= idleEconomy ======================= */

test("Idle rate formula and +5% per completed Root Family", () => {
  assert.equal(completedRootsBonus(2), 1.1);
  assert.equal(baseRatePerHour({ highestStageCleared: 2, totalWordStars: 10, completedRootFamilyCount: 0 }), 12 + 8 + 30);
  assert.ok(Math.abs(baseRatePerHour({ highestStageCleared: 0, totalWordStars: 0, completedRootFamilyCount: 1 }) - 12.6) < 1e-9);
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
  let s = expectOk(completeLesson(createInitialState(), "L1-1", T0));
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

/* ======================= Game state & milestones ======================= */

test("L1-1 → 5 words at 1★, Milestone 1, +25 Ink, guided katib + maktab squad, hero → Next Lesson", () => {
  const s = expectOk(completeLesson(createInitialState(), "L1-1", T0));
  assert.deepEqual(Object.keys(s.unlockedWords).sort(), ["bab", "kataba", "katib", "kitab", "maktab"]);
  assert.equal(s.milestone, 1);
  assert.equal(s.ink, 25);
  assert.equal(s.squad.units[0], "katib");
  assert.equal(s.squad.frontTerrain, "maktab");
  assert.equal(s.lastInkClaimAt, null, "Idle Ink starts at Milestone 2");
  const hero = resolveHeroState(s, T0);
  assert.ok(hero.kind === "next_lesson" && hero.lessonId === "L1-2", JSON.stringify(hero));
});

test("Learn path is sequential; replays pay +10", () => {
  const s0 = createInitialState();
  assert.equal(completeLesson(s0, "L1-2", T0).ok, false);
  const s1 = expectOk(completeLesson(s0, "L1-1", T0));
  const s2 = expectOk(completeLesson(s1, "L1-1", T0 + HOUR_MS));
  assert.equal(s2.ink, 35);
  assert.equal(s2.completedLessonIds.length, 1);
});

test("Placement ≥ 4/5 → L1-1 + L1-2 complete, 6 words, +60 Ink only, auto-deploy, Milestone 2", () => {
  assert.equal(passPlacement(createInitialState(), 3, T0).ok, false);
  const s = expectOk(passPlacement(createInitialState(), 4, T0));
  assert.deepEqual(s.completedLessonIds, PLACEMENT_GATE.completesLessonIds);
  assert.equal(Object.keys(s.unlockedWords).length, 6);
  assert.equal(s.ink, 60);
  assert.equal(s.milestone, 2);
  assert.deepEqual([s.squad.units[0], s.squad.frontTerrain, s.squad.ward], ["katib", "maktab", "maktub"]);
  assert.equal(s.lastInkClaimAt, T0);
  assert.equal(resolveHeroState(s, T0).kind, "next_lesson");
});

test("Staggered equip slots: Ward refused at M1, Tool refused before M3", () => {
  let s = expectOk(completeLesson(createInitialState(), "L1-1", T0));
  s = { ...s, ink: 500, milestone: 2 };
  s = expectOk(earlyCraft(s, "maktub", T0));
  assert.equal(setWard({ ...s, milestone: 1 }, "maktub", T0).ok, false);
  s = expectOk(setWard(s, "maktub", T0));
  for (const id of ["L1-2", "L1-3"] as const) s = expectOk(completeLesson(s, id, T0));
  s = expectOk(earlyCraft(s, "miftah", T0));
  assert.equal(s.milestone, 3, "first Tool (miftah) unlocks Milestone 3");
  assert.equal(equipTool({ ...s, milestone: 2 }, 0, "miftah", T0).ok, false);
  s = expectOk(equipTool(s, 0, "miftah", T0));
  assert.equal(s.squad.tools[0], "miftah");
});

test("Early Craft: only priced words, root must be unlocked, Mastery Check on reaching its lesson", () => {
  let s = expectOk(passPlacement(createInitialState(), 5, T0));
  assert.equal(earlyCraft({ ...s, ink: 999 }, "fatih", T0).ok, false, "fatih has no craft price");
  assert.equal(earlyCraft({ ...s, ink: 999 }, "miftah", T0).ok, false, "fth root not unlocked yet");
  s = expectOk(completeLesson({ ...s, ink: 999 }, "L1-3", T0));
  s = expectOk(earlyCraft(s, "miftah", T0));
  assert.equal(s.unlockedWords.miftah!.source, "craft");
  const beforeInk = s.ink;
  s = expectOk(completeLesson(s, "L1-4", T0 + DAY));
  assert.equal(s.unlockedWords.miftah!.cleanReviews, 1, "Mastery Check logged a clean review");
  assert.equal(s.unlockedWords.miftah!.source, "craft", "no duplicate unlock");
  assert.equal(s.ink, beforeInk + 25, "lesson Ink still granted");
});

test("Max 4 active Units", () => {
  let s = expectOk(passPlacement(createInitialState(), 5, T0));
  const units: WordId[] = ["katib", "fatih", "alim", "hafiz", "nazir"];
  for (const id of units) s.unlockedWords[id] = s.unlockedWords.katib;
  s = { ...s, unlockedWords: { ...s.unlockedWords } };
  units.slice(0, 4).forEach((id, slot) => (s = expectOk(deployUnit(s, slot, id, T0))));
  assert.equal(deployUnit(s, 4, "nazir", T0).ok, false);
});

test("Idle claim after +6h at Milestone 2 (stage 1-1 cleared)", () => {
  let s = expectOk(completeLesson(createInitialState(), "L1-1", T0));
  s = expectOk(recordStageClear(s, 1, T0));
  assert.equal(s.milestone, 2);
  assert.equal(s.ink, 25 + 35);
  const rate = (12 + 4 * 1 + 3 * 5) * 1;
  assert.equal(currentClaimableInk(s, T0 + 6 * HOUR_MS), Math.floor(6 * rate));
  s = expectOk(claimIdleInk(s, T0 + 6 * HOUR_MS));
  assert.equal(s.ink, 60 + 186);
  assert.equal(currentClaimableInk(s, T0 + 6 * HOUR_MS), 0);
});

test("First FSRS review due → Milestone 3 and Quick Review hero; sprint grants +30 & 12h boost", () => {
  let s = expectOk(completeLesson(createInitialState(), "L1-1", T0));
  s = expectOk(recordStageClear(s, 1, T0));
  s = devForceDue(s, T0 + HOUR_MS, 6);
  assert.equal(s.milestone, 3);
  const hero = resolveHeroState(s, T0 + HOUR_MS);
  assert.ok(hero.kind === "quick_review" && hero.dueCount === 5, JSON.stringify(hero));
  const attempts = (["bab", "kataba", "kitab", "katib", "maktab"] as WordId[]).map((wordId) => ({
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
  assert.equal(labelText(getLabel("pattern", 1)), "Word Shape");
  assert.equal(labelText(getLabel("faail", 1)), "Doer (Unit)");
  assert.equal(labelText(getLabel("mifaal", 2)), "مِفْعَال · Tool");
  assert.equal(labelText(getLabel("mafool", 3)), "مَفْعُول");
  assert.equal(labelText(getLabel("review", 2)), "Quick Review (2× Boost)");
  assert.equal(labelText(getLabel("review", 3)), "مُرَاجَعَة (2× Boost)");
});

/* ======================= Report ======================= */

for (const f of failures) console.error(`✗ ${f}`);
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
