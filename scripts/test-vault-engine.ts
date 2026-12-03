/**
 * Word-Forge Vault engine verification (SPEC §10C). Run: npx tsx scripts/test-vault-engine.ts
 * Pure Node: no browser, no timers. Exits non-zero on any failure.
 */
import assert from "node:assert/strict";
import { CHARMS, PRACTICE_VAULT, PRACTICE_WORDS, VAULTS, charmSlotCount, lockKindFor, vaultByIndex, type VaultConfig } from "../src/data/mvpVaults";
import { TAB_MILESTONE } from "../src/engine/milestones";
import { WORDS } from "../src/data/mvpLexicon";
import type { LessonId, WordId } from "../src/data/types";
import * as game from "../src/engine/gameState";
import type { GameState, TransitionResult } from "../src/engine/gameTypes";
import { createRng, hashSeed } from "../src/engine/random";
import {
  GLAZE_LADDER,
  HAND_SIZE,
  bestPlay,
  commitForge,
  evaluateLock,
  lockAnswer,
  previewForge,
  redraw,
  startVault,
  tilePower,
  type HandTile,
  type VaultRun,
  type VaultSetup,
} from "../src/engine/vaultSim";
import { suggestCharms } from "../src/engine/workbench";
import { SCHEMA_VERSION, migratePersisted, migrateV1ToV2, normalizeState } from "../src/store/storage";

let passed = 0;
const failures: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (error) {
    failures.push(`${name}\n    ${error instanceof Error ? error.message : String(error)}`);
  }
}

const T0 = Date.UTC(2026, 10, 28, 9, 0, 0);
const must = (r: TransitionResult): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
function onboard(state: GameState): GameState {
  let s = state;
  for (const id of ["L1-1", "L1-2"] as LessonId[]) s = must(game.completeLesson(s, id, T0));
  return s;
}
const tiles = (ids: WordId[], star: 1 | 2 | 3 = 1, level = 1): HandTile[] => ids.map((wordId) => ({ wordId, star, level }));
const V = (i: number) => vaultByIndex(i)!;
function forge(setup: VaultSetup, run: VaultRun, ids: readonly WordId[]) {
  const r = commitForge(setup, run, ids);
  if (!r.ok) throw new Error(r.reason);
  return r;
}

/** A realistic save just before Vault `vaultIndex`: the lessons a path player would have done, all 1★ Lv1. */
function stateBefore(vaultIndex: number): GameState {
  let s = onboard(game.createInitialState());
  const ch2: LessonId[] = ["L2-1", "L2-2", "L2-3", "L2-4"];
  for (let i = 2; i <= vaultIndex; i += 1) {
    // v0.1.7 Chapter 1: L1-1 + L1-2 before Vault 1-1, L1-3 (the fth root, with the Key) before Vault 1-3.
    if (i === 3) s = must(game.completeLesson(s, "L1-3", T0));
    if (i === 6) s = must(game.completeLesson(s, "L1-P", T0));
    if (i >= 6 && i - 6 < ch2.length) s = must(game.completeLesson(s, ch2[i - 6], T0));
    s = must(game.recordVaultClear(s, i - 1, T0));
  }
  return s;
}

function setupFor(vault: VaultConfig, seed: string, sealCracked = false): VaultSetup {
  const s = stateBefore(vault.vaultIndex);
  const charms = suggestCharms(s, vault);
  return { vault, pool: game.vaultPool({ ...s, charms }), charms, sealCracked, seed };
}

type Strategy = (setup: VaultSetup, run: VaultRun, rng: () => number) => WordId[];
const reader: Strategy = (setup, run) => bestPlay(setup, run);
const randomClicker: Strategy = (_setup, run, rng) => {
  const n = 1 + Math.floor(rng() * 3);
  const hand = [...run.hand];
  const out: WordId[] = [];
  while (out.length < n && hand.length > 0) out.push(hand.splice(Math.floor(rng() * hand.length), 1)[0]);
  return out;
};

function crackRate(vault: VaultConfig, strategy: Strategy, runs = 300, sealCracked = true): number {
  let cracked = 0;
  for (let k = 0; k < runs; k += 1) {
    const setup = setupFor(vault, `${vault.id}:${k}`, sealCracked);
    const rng = createRng(hashSeed(`clicker:${k}`));
    let run = startVault(setup);
    while (run.status === "open") run = forge(setup, run, strategy(setup, run, rng)).run;
    if (run.status === "cracked") cracked += 1;
  }
  return cracked / runs;
}

/* ======================= Data ======================= */

test("10 Vaults 1-1..2-5: early 2 Forges (Meaning / Whisper only), 1-4+ 3 Forges + 1 Redraw + Root Chains; bosses keep their seal words", () => {
  assert.deepEqual(VAULTS.map((v) => v.id), ["1-1", "1-2", "1-3", "1-4", "1-5", "2-1", "2-2", "2-3", "2-4", "2-5"]);
  assert.deepEqual(VAULTS.map((v) => v.vaultIndex), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const v of VAULTS) {
    const early = v.vaultIndex <= 3;
    assert.ok(early ? v.forges === 2 && v.redraws === 0 : v.forges === 3 && v.redraws === 1, v.id);
    assert.ok(v.lockKinds.length >= v.forges, `${v.id} has a Lock per Forge`);
    if (early) assert.ok(v.lockKinds.every((k) => k === "meaning" || k === "whisper"), `${v.id} meaning / whisper only`);
    else assert.ok(v.lockKinds.includes("root_chain"), `${v.id} has a Root Chain`);
  }
  assert.deepEqual(VAULTS.filter((v) => v.bossLock).map((v) => [v.id, v.bossLock!.wordId, v.bossLock!.counterRootId]), [
    ["1-5", "maftuh", "fth"],
    ["2-5", "malum", "alm"],
  ]);
  for (let i = 1; i < VAULTS.length; i += 1) assert.ok(VAULTS[i].targetScore >= VAULTS[i - 1].targetScore, "targets never drop");
});

test("Charms: the 9 place / tool / ward words with the SPEC §10C.5 effects", () => {
  const byWord = Object.fromEntries(CHARMS.map((c) => [c.wordId, c]));
  assert.equal(CHARMS.length, 9);
  for (const c of CHARMS) assert.equal(WORDS[c.wordId].role, c.kind, c.wordId);
  assert.deepEqual(byWord.maktab.effect, { type: "root_power", rootId: "ktb", power: 25 });
  assert.deepEqual(byWord.malam.effect, { type: "root_power", rootId: "alm", power: 25 });
  assert.deepEqual(byWord.manzar.effect, { type: "root_power", rootId: "nzr", power: 25 });
  assert.deepEqual(byWord.miftah.effect, { type: "key", breaksRootId: "fth", multiplier: 1.5, rootIds: ["fth"], wordIds: ["bab"] });
  assert.deepEqual(byWord.minzar.effect, { type: "lens", power: 35, minStar: 2 });
  for (const id of ["mahfuz", "maktub"]) assert.equal(byWord[id].effect.type, "glaze_guard", id);
  for (const id of ["maftuh", "malum"]) assert.deepEqual(byWord[id].effect, { type: "lock_breaker", power: 30 }, id);
});

/* ======================= Tile power ======================= */

test("Tile power = base × star × level + charm power (Foundational 30, derived 40)", () => {
  assert.equal(tilePower({ wordId: "kitab", star: 1, level: 1 }, []).power, 30);
  assert.equal(tilePower({ wordId: "katib", star: 1, level: 1 }, []).power, 40);
  assert.equal(tilePower({ wordId: "katib", star: 2, level: 1 }, []).power, 58);
  assert.equal(tilePower({ wordId: "katib", star: 3, level: 3 }, []).power, Math.round(40 * 2 * 1.2), "+10% per level");
  assert.equal(tilePower({ wordId: "katib", star: 1, level: 5 }, []).power, 56, "Lv 5 = +40%");
  assert.equal(tilePower({ wordId: "kitab", star: 1, level: 5 }, []).power, 30, "Foundational words have no levels");
  assert.equal(tilePower({ wordId: "katib", star: 1, level: 1 }, ["maktab"]).power, 65, "Place: +25 per root word");
  assert.equal(tilePower({ wordId: "fatih", star: 1, level: 1 }, ["maktab"]).power, 40, "Place: other roots unchanged");
  assert.equal(tilePower({ wordId: "fatih", star: 1, level: 1 }, ["miftah"]).power, 60, "Key: ×1.5 on fth");
  assert.equal(tilePower({ wordId: "bab", star: 1, level: 1 }, ["miftah"]).power, 45, "Key: ×1.5 on bab");
  assert.equal(tilePower({ wordId: "katib", star: 2, level: 1 }, ["minzar"]).power, 93, "Lens: +35 on 2★");
  assert.equal(tilePower({ wordId: "katib", star: 1, level: 1 }, ["minzar"]).power, 40, "Lens: nothing at 1★");
});

/* ======================= Rules ======================= */

test("Deterministic: the same seed gives the same hand, locks and results", () => {
  const setup = setupFor(V(4), "det");
  const a = startVault(setup);
  const b = startVault(setup);
  assert.deepEqual(a, b);
  assert.deepEqual(forge(setup, a, bestPlay(setup, a)).run, forge(setup, b, bestPlay(setup, b)).run);
});

test("Hand holds up to 5 tiles; meaning / whisper targets are always in hand; root-chain roots always forgeable", () => {
  for (const vault of VAULTS) {
    for (let k = 0; k < 40; k += 1) {
      const setup = setupFor(vault, `hand:${k}`);
      let run = startVault(setup);
      while (run.status === "open") {
        assert.ok(run.hand.length <= HAND_SIZE && run.hand.length === Math.min(HAND_SIZE, setup.pool.length), `${vault.id} hand`);
        assert.equal(new Set(run.hand).size, run.hand.length, "no duplicate tiles");
        const lock = run.lock;
        if (lock.kind === "root_chain") {
          assert.ok(run.hand.filter((id) => WORDS[id].rootId === lock.rootId).length >= lock.minTiles, `${vault.id} chain`);
        } else {
          assert.ok(run.hand.includes(lock.wordId), `${vault.id} target in hand`);
        }
        run = forge(setup, run, bestPlay(setup, run)).run;
      }
    }
  }
});

test("Lock check: target required; chained tiles must share its root; root chain needs its minimum", () => {
  assert.deepEqual(evaluateLock({ kind: "meaning", wordId: "katib" }, ["katib"]), { hit: true, chain: false });
  assert.deepEqual(evaluateLock({ kind: "meaning", wordId: "katib" }, ["katib", "kitab"]), { hit: true, chain: true });
  assert.equal(evaluateLock({ kind: "meaning", wordId: "katib" }, ["kitab"]).miss, "no_target");
  assert.equal(evaluateLock({ kind: "whisper", wordId: "katib" }, ["katib", "fatih"]).miss, "off_target");
  assert.equal(evaluateLock({ kind: "whisper", wordId: "bab" }, ["bab", "kitab"]).miss, "off_target", "bab has no root to chain");
  assert.deepEqual(evaluateLock({ kind: "root_chain", rootId: "ktb", minTiles: 2 }, ["kitab", "katib"]), { hit: true, chain: true });
  assert.equal(evaluateLock({ kind: "root_chain", rootId: "ktb", minTiles: 2 }, ["kitab"]).miss, "too_few");
  assert.equal(evaluateLock({ kind: "root_chain", rootId: "ktb", minTiles: 2 }, ["kitab", "fatih"]).miss, "off_target");
});

test("Hit scores power × hidden lock ×2 × glaze; streak climbs ×1.0 → ×1.5 → ×2.5 (chain = +1 more step)", () => {
  const setup: VaultSetup = { vault: { ...V(1), targetScore: 1e9 }, pool: tiles(["bab", "kataba", "kitab", "katib"]), charms: [], sealCracked: false, seed: "glaze" };
  let run = startVault(setup);
  const single = forge(setup, run, bestPlay(setup, run).slice(0, 1));
  const power = previewForge(setup, run, single.result!.played).power;
  assert.ok(single.result!.hit);
  assert.equal(single.result!.score, power * 2 * 1);
  assert.equal(single.run.glazeStep, 1);
  run = single.run;
  const chain = forge(setup, run, bestPlay(setup, run));
  if (chain.result!.chain) assert.equal(chain.run.glazeStep, 2);
  assert.equal(chain.result!.glaze, GLAZE_LADDER[1]);
});

test("Miss burns the Forge (0 points) and resets the streak; a glaze-guard Ward absorbs one miss per Vault", () => {
  const pool = tiles(["bab", "kataba", "kitab", "katib", "fataha"]);
  const base: VaultSetup = { vault: { ...V(1), forges: 3, lockKinds: ["meaning", "meaning", "meaning"], targetScore: 1e9 }, pool, charms: [], sealCracked: false, seed: "miss" };
  const wrongFor = (run: VaultRun): WordId[] => {
    const want = lockAnswer({ lock: run.lock, hand: run.hand });
    return [run.hand.find((id) => !want.includes(id))!];
  };
  for (const charms of [[], ["maktub"]] as WordId[][]) {
    const setup = { ...base, charms };
    let run = startVault(setup);
    run = forge(setup, run, bestPlay(setup, run)).run;
    assert.ok(run.glazeStep >= 1);
    const missed = forge(setup, run, wrongFor(run));
    assert.equal(missed.result!.hit, false);
    assert.equal(missed.result!.score, 0);
    assert.equal(missed.run.forgesLeft, 1);
    if (charms.length === 0) assert.equal(missed.run.glazeStep, 0, "reset");
    else {
      assert.ok(missed.result!.guardUsed && missed.run.glazeStep === run.glazeStep, "guard kept the streak");
      assert.equal(missed.run.glazeGuardReady, false);
    }
  }
});

test("Vault cracks as soon as the target is reached; 3 misses → held, and a replay is free (just start again)", () => {
  const setup = setupFor(V(4), "crack");
  let run = startVault(setup);
  while (run.status === "open") run = forge(setup, run, bestPlay(setup, run)).run;
  assert.equal(run.status, "cracked");
  assert.ok(run.score >= V(4).targetScore);
  let held = startVault(setup);
  while (held.status === "open") {
    const want = lockAnswer({ lock: held.lock, hand: held.hand });
    held = forge(setup, held, [held.hand.find((id) => !want.includes(id)) ?? held.hand[0]]).run;
  }
  assert.equal(held.status, "held");
  assert.equal(commitForge(setup, held, [held.hand[0]]).ok, false);
  assert.equal(startVault(setup).status, "open");
});

test("Forge guardrails: 1–3 tiles from the hand, no duplicates", () => {
  const setup = setupFor(V(8), "guard");
  const run = startVault(setup);
  assert.equal(commitForge(setup, run, []).ok, false);
  assert.equal(commitForge(setup, run, run.hand.slice(0, 4)).ok, false);
  assert.equal(commitForge(setup, run, [run.hand[0], run.hand[0]]).ok, false);
  const outside = setup.pool.find((t) => !run.hand.includes(t.wordId))!.wordId;
  assert.equal(commitForge(setup, run, [outside]).ok, false);
});

test("Preview is structural only: no hit / lock multiplier fields before committing", () => {
  const setup = setupFor(V(8), "preview");
  const run = startVault(setup);
  const p = previewForge(setup, run, run.hand.slice(0, 2));
  assert.deepEqual(Object.keys(p).sort(), ["glaze", "power", "sealFactor", "tiles"]);
  for (const t of p.tiles) assert.ok(!("hit" in t) && !("lockMultiplier" in t));
});

test("Redraw: once per Vault, swaps tiles, and always draws a fresh Lock", () => {
  const setup = setupFor(V(9), "redraw");
  const run = startVault(setup);
  const swapped = redraw(setup, run, run.hand.slice(0, 2));
  assert.ok(swapped.ok);
  if (!swapped.ok) return;
  assert.equal(swapped.run.redrawsLeft, 0);
  assert.equal(swapped.run.hand.length, HAND_SIZE);
  assert.ok(swapped.run.draws > run.draws, "a new lock was drawn");
  assert.equal(redraw(setup, swapped.run).ok, false);
});

/* ======================= Boss Locks ======================= */

test("Boss Lock: sealed Forges score ×0.4; spotted seal or the Key opens it; a counter-root hit breaks it mid-Vault", () => {
  const vault = { ...V(5), targetScore: 1e9 };
  const pool = tiles(["bab", "kataba", "kitab", "katib", "fataha", "fatih"]);
  const sealed: VaultSetup = { vault, pool, charms: [], sealCracked: false, seed: "boss" };
  const run = startVault(sealed);
  assert.equal(run.bossLockActive, true);
  assert.equal(previewForge(sealed, run, [run.hand[0]]).sealFactor, 0.4);
  assert.equal(startVault({ ...sealed, sealCracked: true }).bossLockActive, false);
  assert.equal(startVault({ ...sealed, sealCracked: true }).lockBrokenBy, "crack");
  const keyed = startVault({ ...sealed, charms: ["miftah"] });
  assert.ok(!keyed.bossLockActive && keyed.lockBrokenBy === "key", "مِفْتَاح auto-breaks the fth lock");
  assert.equal(startVault({ ...sealed, vault: { ...V(10), targetScore: 1e9 }, charms: ["miftah"] }).bossLockActive, true, "but not the alm lock");
  // Find a seed whose first lock wants an fth tile, then hit it: the lock breaks and that Forge scores in full.
  for (let k = 0; k < 200; k += 1) {
    const setup = { ...sealed, seed: `boss:${k}`, charms: ["malum"] as WordId[] };
    const r0 = startVault(setup);
    const play = bestPlay(setup, r0);
    if (!play.some((id) => WORDS[id].rootId === "fth")) continue;
    const r = forge(setup, r0, play);
    assert.ok(r.result!.lockBroken && r.result!.sealFactor === 1);
    assert.equal(r.result!.breakBonus, 30, "مَعْلُوم: +30 when breaking a Boss Lock");
    assert.equal(r.run.score, r.result!.score + 30);
    assert.equal(r.run.lockBrokenBy, "counter_root");
    return;
  }
  assert.fail("no seed opened with an fth lock");
});

/* ======================= Anti-random calibration ======================= */

test("A careful reader cracks every Vault (≥ 90%; the final boss ≥ 80%) at 1★ Lv1 with suggested charms", () => {
  for (const vault of VAULTS) {
    const rate = crackRate(vault, reader);
    assert.ok(rate >= (vault.id === "2-5" ? 0.8 : 0.9), `${vault.id}: reader ${Math.round(rate * 100)}%`);
  }
});

test("Random clicking rarely cracks a Vault (≤ 25% in the 2 tutorial Vaults, ≤ 5% after)", () => {
  for (const vault of VAULTS) {
    const rate = crackRate(vault, randomClicker);
    assert.ok(rate <= (vault.vaultIndex <= 2 ? 0.25 : 0.05), `${vault.id}: random ${Math.round(rate * 100)}%`);
  }
});

test("Zero dead hands: every opening hand, refill and Redraw holds a tile that answers the open Lock", () => {
  const answerable = (run: VaultRun) => lockAnswer({ lock: run.lock, hand: run.hand }).length >= (run.lock.kind === "root_chain" ? run.lock.minTiles : 1);
  for (const vault of VAULTS) {
    for (let k = 0; k < 120; k += 1) {
      const setup = setupFor(vault, `dead:${k}`);
      let run = startVault(setup);
      assert.ok(answerable(run), `${vault.id}:${k} opening hand`);
      if (run.redrawsLeft > 0) {
        const r = redraw(setup, run, k % 2 ? run.hand.slice(0, 2) : []);
        assert.ok(r.ok && answerable(r.run), `${vault.id}:${k} after Redraw`);
        if (r.ok) run = r.run;
      }
      while (run.status === "open") {
        assert.ok(answerable(run), `${vault.id}:${k} forge ${run.log.length + 1}`);
        const want = lockKindFor(vault, run.log.length);
        // A Root Chain Lock only falls back to Meaning if the hand has no rooted tile at all.
        const fellBack = want === "root_chain" && run.lock.kind === "meaning" && run.hand.every((id) => WORDS[id].rootId === null);
        assert.ok(run.lock.kind === want || fellBack, `${vault.id}: forge ${run.log.length + 1} wanted ${want}, got ${run.lock.kind}`);
        run = forge(setup, run, bestPlay(setup, run)).run;
      }
    }
  }
});

test("Early Vaults have no Redraw", () => {
  const setup = setupFor(V(1), "noredraw");
  assert.equal(redraw(setup, startVault(setup)).ok, false);
});

/* ======================= Workbench & state ======================= */

test("Charm gating: M1 Places, M2 Wards, M3 Tools; slots open 1 / 2 / 3; slotted charms stay in the Forge deck", () => {
  let s = onboard(game.createInitialState());
  assert.deepEqual(s.charms, ["maktab"], "L1-2 auto-slots the guided Place");
  assert.ok(game.vaultPool(s).some((t) => t.wordId === "maktab"), "a slotted charm is still a hand tile");
  assert.equal(game.vaultPool(s).length, 6);
  assert.deepEqual([0, 1, 2, 3, 4].map(charmSlotCount), [0, 1, 2, 3, 3]);
  assert.equal(game.slotCharm(s, "maktub", T0).ok, false, "Wards wait for M2");
  s = must(game.recordVaultClear(s, 1, T0));
  assert.equal(s.milestone, 2);
  s = must(game.slotCharm(s, "maktub", T0));
  s = must(game.completeLesson(s, "L1-3", T0));
  assert.equal(s.milestone, 3);
  s = must(game.slotCharm(s, "miftah", T0));
  assert.equal(game.slotCharm(s, "maftuh", T0).ok, false, "max 3");
  assert.equal(game.slotCharm(s, "katib", T0).ok, false, "a Doer is not a charm");
  s = must(game.unslotCharm(s, "miftah", T0));
  assert.deepEqual(s.charms, ["maktab", "maktub"]);
});

test("Placement auto-slots maktab + maktub; Vault 1-1 → M2; Vault 1-5 → M4; first crack pays Ink once", () => {
  const p = must(game.passPlacement(game.createInitialState(), 5, T0));
  assert.deepEqual(p.charms, ["maktab", "maktub"]);
  let s = onboard(game.createInitialState());
  assert.equal(game.isVaultUnlocked(s, 2), false);
  s = must(game.recordVaultClear(s, 1, T0));
  assert.equal(s.ink, 50 + 35);
  assert.equal(must(game.recordVaultClear(s, 1, T0)).ink, s.ink, "replays pay nothing");
  s = must(game.completeLesson(s, "L1-3", T0));
  for (const i of [2, 3, 4, 5]) s = must(game.recordVaultClear(s, i, T0));
  assert.equal(s.milestone, 4);
  assert.equal(game.isVaultUnlocked(s, 6), true, "Chapter 2 Vaults open at M4");
});

test("Auto-Slot suggests the Key for the fth boss and never two glaze guards", () => {
  const s = stateBefore(5);
  const picks = suggestCharms(s, V(5));
  assert.equal(picks[0], "miftah");
  assert.ok(picks.length <= 3);
  const all = stateBefore(10);
  const guards = suggestCharms({ ...all, milestone: 4 }, V(8)).filter((id) => ["maktub", "mahfuz"].includes(id));
  assert.ok(guards.length <= 1);
});

test("migrateV1ToV2(): progress kept (stars, levels, FSRS cards), board Places / Ward / Tools → charms, stages → Vaults", () => {
  const v2 = stateBefore(5);
  const katib = { ...v2.unlockedWords.katib!, starTier: 2 as const, level: 3 };
  const v1 = {
    ...v2,
    unlockedWords: { ...v2.unlockedWords, katib },
    // A v1 save: no curriculumVersion, old Chapter 1 map (single L1-1 node … L1-4).
    completedLessonIds: ["L1-1", "L1-2", "L1-3", "L1-4"],
    curriculumVersion: undefined,
    hasSeenIntro: undefined,
    charms: undefined,
    highestVaultCleared: undefined,
    highestStageCleared: 4,
    uiTierOverride: undefined,
    uiTier: 2,
    squad: { units: ["katib", null, null, null, null, null], tools: ["miftah", null, null, null, null, null], frontTerrain: "maktab", backTerrain: null, ward: "maktub" },
  };
  const m = migrateV1ToV2(v1);
  assert.equal(m.highestVaultCleared, 4);
  assert.deepEqual(m.charms, ["maktab", "maktub", "miftah"]);
  assert.deepEqual(m.completedLessonIds, ["L1-1", "L1-2", "L1-3"], "old Chapter 1 maps onto the v0.1.7 nodes");
  assert.equal(m.hasSeenIntro, true, "a save with progress skips the intro");
  assert.deepEqual(m.unlockedWords.katib, katib, "star tier, level and FSRS card survive");
  assert.equal(m.ink, v2.ink);
  assert.equal(m.lastInkClaimAt, v2.lastInkClaimAt);
  assert.equal(m.boostExpiresAt, v2.boostExpiresAt);
  assert.equal(m.milestone, v2.milestone);
  assert.equal(m.uiTierOverride, 2);
  assert.equal(m.soundEnabled, v2.soundEnabled);
  assert.equal(SCHEMA_VERSION, 2);
  assert.deepEqual(migratePersisted(v1, 1), m);
  // Never crashes boot on junk.
  for (const junk of [null, undefined, 42, "x", [], { unlockedWords: "nope", charms: [1, 2], milestone: 99 }]) {
    const out = migrateV1ToV2(junk);
    assert.ok(out.milestone >= 0 && out.milestone <= 4 && Array.isArray(out.charms));
  }
  // A pre-v0.1.7 v2 save (sub-lesson IDs, no curriculumVersion) is normalized on load, and normalizing twice changes nothing.
  const n = normalizeState({ ...v2, curriculumVersion: undefined, completedLessonIds: ["L1-1a", "L1-1b", "L1-1c", "L1-2"] });
  assert.deepEqual(n.completedLessonIds, ["L1-1", "L1-2"]);
  assert.deepEqual(normalizeState(n), n);
});

test("Practice Vault (M0): 5 vetted Chapter 1 words, 2 Forges, no Redraw; careful chaining ≥ 90%, random ≤ 10%", () => {
  assert.equal(TAB_MILESTONE.vaults, 0);
  assert.deepEqual([...PRACTICE_WORDS].sort(), ["bab", "kataba", "katib", "kitab", "maktab"]);
  for (const id of PRACTICE_WORDS) assert.ok(["L1-1", "L1-2"].includes(WORDS[id].lessonId), id);
  assert.ok(PRACTICE_VAULT.forges === 2 && PRACTICE_VAULT.redraws === 0 && PRACTICE_VAULT.inkReward === 0);
  assert.ok(PRACTICE_VAULT.lockKinds.every((k) => k === "meaning" || k === "whisper"));
  const pool = tiles([...PRACTICE_WORDS]);
  const rate = (strategy: Strategy) => {
    let ok = 0;
    for (let k = 0; k < 300; k += 1) {
      const setup: VaultSetup = { vault: PRACTICE_VAULT, pool, charms: [], sealCracked: false, seed: `practice:${k}` };
      const rng = createRng(hashSeed(`clicker:${k}`));
      let run = startVault(setup);
      assert.ok(run.hand.every((id) => (PRACTICE_WORDS as readonly WordId[]).includes(id)));
      while (run.status === "open") run = forge(setup, run, strategy(setup, run, rng)).run;
      if (run.status === "cracked") ok += 1;
    }
    return ok / 300;
  };
  assert.ok(rate(reader) >= 0.9, `reader ${rate(reader)}`);
  assert.ok(rate(randomClicker) <= 0.1, `random ${rate(randomClicker)}`);
});

for (const f of failures) console.error(`✗ ${f}`);
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
