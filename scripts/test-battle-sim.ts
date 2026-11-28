/**
 * Deterministic battle engine verification (SPEC §6). Run: npx tsx scripts/test-battle-sim.ts
 * Pure Node: no browser, no timers. Exits non-zero on any failure.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { STAGES_BY_ID } from "../src/data/mvpStages";
import type { WordId } from "../src/data/types";
import {
  MAX_TICKS,
  boardFromState,
  familyStatus,
  pickHealTarget,
  pickTarget,
  resolveSeal,
  simulateBattle,
  type BattleBoard,
  type BattleEvent,
  type TileRef,
} from "../src/engine/battleSim";
import type { StarTier } from "../src/engine/fsrsEngine";
import { applyBestSquad } from "../src/engine/autoDeploy";
import { completeLesson, createInitialState, recordStageClear } from "../src/engine/gameState";
import type { GameState, TransitionResult } from "../src/engine/gameTypes";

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

const t = (wordId: WordId, starTier: StarTier = 1, level = 1): TileRef => ({ wordId, starTier, level });
function board(spec: {
  units?: Partial<Record<number, TileRef>>;
  tools?: Partial<Record<number, TileRef>>;
  front?: TileRef;
  back?: TileRef;
  ward?: TileRef;
}): BattleBoard {
  return {
    units: [0, 1, 2, 3, 4, 5].map((i) => spec.units?.[i] ?? null),
    tools: [0, 1, 2, 3, 4, 5].map((i) => spec.tools?.[i] ?? null),
    frontTerrain: spec.front ?? null,
    backTerrain: spec.back ?? null,
    ward: spec.ward ?? null,
  };
}
const attacks = (events: BattleEvent[], side: "player" | "enemy") =>
  events.filter((e): e is Extract<BattleEvent, { type: "attack" }> => e.type === "attack" && e.side === side);
const roster = (r: ReturnType<typeof simulateBattle>, side: "player" | "enemy", slot: number) =>
  r.roster.find((c) => c.side === side && c.slot === slot)!;

const S = STAGES_BY_ID;
const GUIDED = board({ units: { 0: t("katib") }, front: t("maktab") });
const PLACEMENT = board({ units: { 0: t("katib") }, front: t("maktab"), ward: t("maktub") });

/* ---------- Determinism ---------- */

test("same board + stage + seed → identical event log", () => {
  const b = board({ units: { 0: t("nazir"), 3: t("katib") }, tools: { 0: t("minzar") }, front: t("manzar"), ward: t("maftuh") });
  assert.deepEqual(simulateBattle(b, S["2-1"], 42, false), simulateBattle(b, S["2-1"], 42, false));
  assert.deepEqual(simulateBattle(b, S["2-1"], "seed-a", false), simulateBattle(b, S["2-1"], "seed-a", false));
});

test("seed only matters through the RNG (minzar crits): no-crit boards are seed-independent", () => {
  assert.deepEqual(simulateBattle(GUIDED, S["1-1"], 1, false).events, simulateBattle(GUIDED, S["1-1"], 999, false).events);
  const crit = board({ units: { 0: t("nazir") }, tools: { 0: t("minzar") } });
  const crits = (seed: number) => attacks(simulateBattle(crit, S["2-4"], seed, false).events, "player").map((a) => a.crit);
  const variants = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => crits(s).join()));
  assert.ok(variants.size > 1, "different seeds give different crit rolls");
  const all = [1, 2, 3, 4, 5, 6, 7, 8].flatMap(crits);
  const rate = all.filter(Boolean).length / all.length;
  assert.ok(rate > 0.1 && rate < 0.45, `crit rate ≈ 25% (got ${(rate * 100).toFixed(0)}%)`);
});

/* ---------- Guided first battle ---------- */

test("Stage 1-1: katib + maktab wins (with and without the M2 Family Bonus)", () => {
  const withBonus = simulateBattle(GUIDED, S["1-1"], 1, false);
  const noBonus = simulateBattle(GUIDED, S["1-1"], 1, false, { familyBonus: false });
  assert.equal(withBonus.outcome, "victory");
  assert.equal(noBonus.outcome, "victory");
  assert.ok(withBonus.ticks <= MAX_TICKS);
  assert.equal(withBonus.events.at(-1)?.type, "victory");
});

test("empty board → immediate defeat", () => {
  assert.equal(simulateBattle(board({}), S["1-1"], 1, false).events.at(-1)?.type, "defeat");
});

/* ---------- Stat math ---------- */

test("multipliers: Star (1.0 / 1.45 / 2.0) × Level (1 + 0.08·(lv−1)) × Family × Place", () => {
  const solo = (tile: TileRef) => roster(simulateBattle(board({ units: { 0: tile } }), S["1-1"], 1, false), "player", 0);
  assert.equal(solo(t("katib")).maxHp, 110);
  assert.equal(solo(t("katib")).atk, 22);
  assert.equal(solo(t("katib", 2)).maxHp, Math.round(110 * 1.45));
  assert.equal(solo(t("katib", 3)).maxHp, 220);
  assert.equal(solo(t("katib", 1, 5)).maxHp, Math.round(110 * 1.32));
  // Front Place: +20% Max HP; ktb family 2/2: +20% HP & ATK.
  const g = roster(simulateBattle(GUIDED, S["1-1"], 1, false), "player", 0);
  assert.equal(g.maxHp, Math.round(110 * 1.2 * 1.2));
  assert.equal(g.atk, 22 * 1.2);
  // Back Place: +20% ATK for back-row units, no HP bonus.
  const back = roster(simulateBattle(board({ units: { 3: t("hafiz") }, back: t("malam") }), S["1-1"], 1, false), "player", 3);
  assert.equal(back.maxHp, 165);
  assert.equal(back.atk, 15 * 1.2);
});

test("Family Bonus: 2 unique tiles → +20%; 3+ → +40% and Resonance; all tile kinds count", () => {
  assert.deepEqual(familyStatus(GUIDED), [{ rootId: "ktb", count: 2, bonus: 0.2, resonance: false }]);
  assert.deepEqual(familyStatus(PLACEMENT), [{ rootId: "ktb", count: 3, bonus: 0.4, resonance: true }]);
  assert.deepEqual(familyStatus(GUIDED, false), [{ rootId: "ktb", count: 2, bonus: 0, resonance: false }]);
  // A host equipping a Tool of a family gets that family's bonus.
  const host = board({ units: { 0: t("katib") }, tools: { 0: t("miftah") }, ward: t("maftuh") });
  const fth = familyStatus(host).find((f) => f.rootId === "fth")!;
  assert.equal(fth.count, 2);
  assert.equal(roster(simulateBattle(host, S["1-1"], 1, false), "player", 0).maxHp, Math.round(110 * 1.2));
});

test("Root Resonance: +50% ATK strike on every 3rd attack of a 3+ family unit", () => {
  const r = simulateBattle(PLACEMENT, S["1-4"], 1, false);
  const mine = attacks(r.events, "player");
  mine.forEach((a, i) => assert.equal(a.resonance, (i + 1) % 3 === 0, `attack #${i + 1}`));
  const atk = roster(r, "player", 0).atk;
  const third = mine[2];
  assert.equal(third.damage, Math.round(atk * 1.5));
  assert.ok(r.events.some((e) => e.type === "resonance"));
});

/* ---------- Targeting ---------- */

test("targeting: front row (lowest slot first) is cleared before the back row", () => {
  const r = simulateBattle(board({ units: { 0: t("katib", 3, 5), 1: t("fatih", 3, 5) } }), S["1-4"], 1, false);
  const order = attacks(r.events, "player").map((a) => a.to);
  const firstBack = order.findIndex((s) => s >= 3);
  assert.ok(firstBack > 0);
  assert.ok(order.slice(0, firstBack).every((s) => s <= 2));
  assert.ok(order.slice(firstBack).every((s) => s >= 3), "never returns to an emptied front row");
  const firstOne = order.indexOf(1);
  assert.ok(order.slice(0, firstOne).every((s) => s === 0), "slot 0 before slot 1");
  assert.deepEqual(pickTarget([{ slot: 3, hp: 5 }, { slot: 1, hp: 5 }, { slot: 0, hp: 0 }]), { slot: 1, hp: 5 });
});

test("enemies target the player front row first too", () => {
  const r = simulateBattle(board({ units: { 0: t("hafiz"), 3: t("nazir") } }), S["1-3"], 1, false);
  const hits = attacks(r.events, "enemy").map((a) => a.to);
  const firstBack = hits.findIndex((s) => s >= 3);
  assert.ok(hits.slice(0, firstBack === -1 ? hits.length : firstBack).every((s) => s === 0));
});

/* ---------- Healer ---------- */

test("alim: 14 ATK hit + heals the lowest-HP% living ally for 16 (scaled, capped at maxHp)", () => {
  const b = board({ units: { 0: t("hafiz"), 1: t("katib"), 3: t("alim") } });
  const r = simulateBattle(b, S["2-2"], 1, false);
  const alimHits = attacks(r.events, "player").filter((a) => a.from === 3);
  assert.ok(alimHits.length > 0);
  assert.equal(roster(r, "player", 3).atk, 14);
  const heals = r.events.filter((e): e is Extract<BattleEvent, { type: "heal" }> => e.type === "heal");
  assert.ok(heals.length > 0, "alim heals");
  // Replay HP to check each heal picked the lowest HP% ally at that moment (ties → lowest slot).
  const hp = new Map(r.roster.filter((c) => c.side === "player").map((c) => [c.slot, { hp: c.hp, maxHp: c.maxHp, slot: c.slot }]));
  for (const e of r.events) {
    if (e.type === "attack" && e.side === "enemy") hp.get(e.to)!.hp = e.targetHp;
    if (e.type === "heal") {
      const expected = pickHealTarget([...hp.values()]);
      assert.equal(e.to, expected?.slot, `tick ${e.tick}`);
      assert.ok(e.amount <= 16 && e.targetHp <= hp.get(e.to)!.maxHp);
      hp.get(e.to)!.hp = e.targetHp;
    }
  }
  assert.deepEqual(
    pickHealTarget([
      { slot: 2, hp: 50, maxHp: 100 },
      { slot: 1, hp: 50, maxHp: 100 },
      { slot: 0, hp: 0, maxHp: 100 },
    ])?.slot,
    1,
  );
});

/* ---------- Wards ---------- */

test("Exposed (maftuh / malum): +15% incoming damage for 16 ticks, non-stacking, refreshed at tick 24", () => {
  // Stage 2-1 lasts past tick 24, so both ward triggers fire.
  const plain = simulateBattle(board({ units: { 0: t("hafiz", 3, 5) } }), S["2-1"], 1, false);
  const exposed = simulateBattle(board({ units: { 0: t("hafiz", 3, 5) }, ward: t("maftuh") }), S["2-1"], 1, false);
  assert.ok(exposed.ticks > 40, `battle long enough (${exposed.ticks} ticks)`);
  const atk = roster(plain, "player", 0).atk;
  assert.equal(roster(exposed, "player", 0).atk, atk);
  const [p1] = attacks(plain.events, "player");
  const exp = attacks(exposed.events, "player");
  assert.equal(p1.damage, Math.round(atk));
  assert.equal(exp[0].damage, Math.round(atk * 1.15), "tick 5 is inside the 0→16 window");
  assert.ok(exp[0].exposed);
  for (const a of exp) assert.equal(a.exposed, a.tick < 16 || (a.tick >= 24 && a.tick < 40), `tick ${a.tick}`);
  const triggers = exposed.events.filter((e) => e.type === "ward_trigger");
  assert.deepEqual(
    triggers.map((e) => e.tick),
    [0, 24],
  );
});

test("Shield (maktub / mahfuz): +22 team shield at ticks 0 and 24, absorbed before HP", () => {
  const r = simulateBattle(PLACEMENT, S["1-3"], 1, false);
  const shields = r.events.filter((e) => e.type === "ward_trigger" && e.effect === "shield");
  assert.deepEqual(
    shields.map((e) => (e.type === "ward_trigger" && e.effect === "shield" ? [e.tick, e.amount] : null)),
    [
      [0, 22],
      [24, 22],
    ],
  );
  const firstHit = attacks(r.events, "enemy")[0];
  assert.equal(firstHit.absorbed, firstHit.damage, "first enemy hit is fully absorbed");
  assert.equal(firstHit.targetHp, roster(r, "player", 0).maxHp);
});

/* ---------- Tools ---------- */

test("Tools: +25% host ATK; miftah +35% vs Boss; minzar crits deal 1.75×", () => {
  const plain = roster(simulateBattle(board({ units: { 0: t("katib") } }), S["1-1"], 1, false), "player", 0).atk;
  const keyed = simulateBattle(board({ units: { 0: t("katib") }, tools: { 0: t("miftah") } }), S["1-5"], 1, false);
  assert.equal(roster(keyed, "player", 0).atk, plain * 1.25);
  assert.equal(keyed.sealActive, false);
  assert.equal(attacks(keyed.events, "player")[0].damage, Math.round(plain * 1.25 * 1.35));
  const scope = simulateBattle(board({ units: { 0: t("nazir") }, tools: { 0: t("minzar") } }), S["2-4"], 3, false);
  const atk = roster(scope, "player", 0).atk;
  for (const a of attacks(scope.events, "player")) assert.equal(a.damage, Math.round(atk * (a.crit ? 1.75 : 1)));
});

/* ---------- Boss Lock-Break ---------- */

test("Seal: 60% damage reduction while unbroken; broken by RootSpotter, counter-root tile, or miftah", () => {
  const sealed = simulateBattle(PLACEMENT, S["1-5"], 1, false);
  const broken = simulateBattle(PLACEMENT, S["1-5"], 1, true);
  const atk = roster(sealed, "player", 0).atk;
  assert.equal(sealed.sealActive, true);
  assert.equal(attacks(sealed.events, "player")[0].damage, Math.round(atk * 0.4));
  assert.equal(broken.sealReason, "spotted");
  assert.equal(attacks(broken.events, "player")[0].damage, Math.round(atk));
  assert.equal(resolveSeal(board({ units: { 0: t("fatih") } }), S["1-5"], false).reason, "counter_root");
  assert.equal(resolveSeal(board({ units: { 0: t("katib") }, tools: { 0: t("miftah") } }), S["1-5"], false).reason, "miftah");
  assert.equal(resolveSeal(board({ units: { 0: t("alim") } }), S["2-5"], false).reason, "counter_root");
  assert.equal(resolveSeal(PLACEMENT, S["1-1"], false).active, false, "non-boss stages have no seal");
});

test("Stage 1-5 Boss: the same squad loses while sealed and wins once مَفْتُوح's seal is broken", () => {
  const sealed = simulateBattle(PLACEMENT, S["1-5"], 1, false);
  const broken = simulateBattle(PLACEMENT, S["1-5"], 1, true);
  assert.equal(sealed.outcome, "defeat", `sealed: ${sealed.events.at(-1)?.type}`);
  assert.equal(broken.outcome, "victory");
});

test("battles end by tick 80 (20s): an unwinnable board times out", () => {
  const r = simulateBattle(board({ units: { 3: t("alim") }, front: t("maktab") }), S["2-5"], 1, false);
  assert.equal(r.outcome, "defeat");
  assert.ok(r.ticks <= MAX_TICKS);
});

/* ---------- Game state integration ---------- */

test("boardFromState + recordStageClear: guided 1-1 win → M2, +35 Ink first clear only", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", 0));
  const b = boardFromState(s);
  assert.deepEqual(b.units[0], { wordId: "katib", starTier: 1, level: 1 });
  assert.deepEqual(b.frontTerrain, { wordId: "maktab", starTier: 1, level: 1 });
  assert.equal(simulateBattle(b, S["1-1"], 7, false, { familyBonus: false }).outcome, "victory");
  const ink = s.ink;
  s = must(recordStageClear(s, 1, 0));
  assert.equal(s.milestone, 2);
  assert.equal(s.ink, ink + 35);
  assert.equal(must(recordStageClear(s, 1, 0)).ink, ink + 35);
});

test("Auto-Deploy Best Squad: M1 deploys Units + Places only and wins Stage 1-1", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", 0));
  s = { ...s, squad: { ...s.squad, units: [null, null, null, null, null, null], frontTerrain: null } };
  const auto = must(applyBestSquad(s, S["1-1"], 0));
  assert.equal(auto.squad.units[0], "katib");
  assert.equal(auto.squad.frontTerrain, "maktab");
  assert.equal(auto.squad.ward, null, "Ward slot is still locked at M1");
  assert.equal(simulateBattle(boardFromState(auto), S["1-1"], 1, false, { familyBonus: false }).outcome, "victory");
  assert.equal(applyBestSquad(createInitialState(), S["1-1"], 0).ok, false, "no Units → refused");
});

test("Auto-Deploy: Wards from M2, Tools only from M3, and a seal-breaker Unit on boss stages", () => {
  let s = must(completeLesson(createInitialState(), "L1-1", 0));
  s = must(recordStageClear(s, 1, 0));
  for (const id of ["L1-2", "L1-3", "L1-4"] as const) s = must(completeLesson(s, id, 0));
  assert.equal(s.milestone, 3);
  const boss = must(applyBestSquad(s, S["1-5"], 0));
  assert.ok(boss.squad.units.includes("fatih"), "fth Unit fielded against the fth seal");
  assert.equal(resolveSeal(boardFromState(boss), S["1-5"], false).active, false);
  assert.ok(boss.squad.ward !== null);
  assert.ok(boss.squad.tools.includes("miftah"), "Tools unlock at M3");
  const m2 = must(applyBestSquad({ ...s, milestone: 2 }, S["1-2"], 0));
  assert.ok(m2.squad.tools.every((t) => t === null), "no Tools at M2");
  assert.ok(m2.squad.ward !== null, "Ward at M2");
  assert.ok(m2.squad.units.filter(Boolean).length <= 4);
});

test("engine purity: battleSim.ts has no React imports and no timers", () => {
  const src = readFileSync(join(__dirname, "..", "src", "engine", "battleSim.ts"), "utf8");
  assert.ok(!/from ["']react/.test(src));
  assert.ok(!/\bset(Timeout|Interval)\s*\(/.test(src));
});

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(`\n${passed} passed, ${failures.length} failed`);
  process.exit(1);
}
console.log(`${passed} passed, 0 failed`);
