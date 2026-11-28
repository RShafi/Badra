/**
 * Deterministic 3×2 auto-battler (SPEC §6). Pure TypeScript: zero React, zero timers.
 * `simulateBattle(board, stage, seed, sealBroken)` returns the full event log for Framer Motion playback.
 * Same inputs + same seed → identical events.
 *
 * Tick order (every tick 0..80, 250ms each):
 *   1. Ward triggers (ticks 0 and 24).
 *   2. Player units act in slot order 0→5, then enemies in slot order 0→5. A unit acts on ticks that are
 *      positive multiples of its `ticks` stat. Anyone KO'd earlier in the tick does not act.
 *   3. Victory (all enemies down) / defeat (all units down). Reaching tick 80 without victory = defeat.
 */
import { WORDS } from "@/data/mvpLexicon";
import type { StageConfig } from "@/data/mvpStages";
import type { RootId, UnitStats, WordId } from "@/data/types";
import { STAR_MULTIPLIER, type StarTier } from "./fsrsEngine";
import { levelMultiplier } from "./idleEconomy";
import type { GameState } from "./gameTypes";
import { createRng, hashSeed } from "./random";

export const TICK_MS = 250;
export const MAX_TICKS = 80;
export const RESONANCE_EVERY = 3;
export const RESONANCE_ATK_BONUS = 0.5;
/** `Exposed` incoming-damage bonus (mirrors the Ward data's damageTakenBonus). */
export const EXPOSED_DAMAGE_BONUS = 0.15;
export const FAMILY_BONUS = { two: 0.2, threePlus: 0.4 } as const;
export const FRONT_SLOTS = [0, 1, 2] as const;
export const BACK_SLOTS = [3, 4, 5] as const;

/* ---------- Inputs ---------- */

export interface TileRef {
  wordId: WordId;
  starTier: StarTier;
  level: number;
}

export interface BattleBoard {
  /** Unit per board slot: front 0–2, back 3–5. */
  units: ReadonlyArray<TileRef | null>;
  /** Tool equipped on the unit in the same slot. */
  tools: ReadonlyArray<TileRef | null>;
  frontTerrain: TileRef | null;
  backTerrain: TileRef | null;
  ward: TileRef | null;
}

export interface SimOptions {
  /** Family Bonus unlocks at Milestone 2 (SPEC §4). Default on. */
  familyBonus?: boolean;
}

/* ---------- Outputs ---------- */

export type Side = "player" | "enemy";
export type SealReason = "spotted" | "counter_root" | "miftah";

export type BattleEvent =
  | { type: "spawn"; tick: 0; side: Side; slot: number; wordId?: WordId; name: string; maxHp: number; atk: number; isBoss: boolean }
  | { type: "seal"; tick: 0; active: boolean; reason: SealReason | null }
  | { type: "ward_trigger"; tick: number; wardId: WordId; effect: "shield"; amount: number }
  | { type: "ward_trigger"; tick: number; wardId: WordId; effect: "exposed"; untilTick: number }
  | {
      type: "attack";
      tick: number;
      side: Side;
      from: number;
      to: number;
      damage: number;
      absorbed: number;
      targetHp: number;
      crit: boolean;
      resonance: boolean;
      exposed: boolean;
      sealed: boolean;
    }
  | { type: "resonance"; tick: number; slot: number; rootId: RootId }
  | { type: "heal"; tick: number; from: number; to: number; amount: number; targetHp: number }
  | { type: "unit_ko"; tick: number; side: Side; slot: number }
  | { type: "victory"; tick: number }
  | { type: "defeat"; tick: number; reason: "wiped" | "timeout" | "empty_board" };

export interface FamilyStatus {
  rootId: RootId;
  /** Unique deployed tiles of this root (Units, Tools, Places, Ward). */
  count: number;
  /** 0, 0.2 or 0.4. */
  bonus: number;
  resonance: boolean;
}

export interface CombatantSnapshot {
  side: Side;
  slot: number;
  name: string;
  wordId?: WordId;
  maxHp: number;
  hp: number;
  atk: number;
  ticks: number;
  isBoss: boolean;
}

export interface BattleResult {
  outcome: "victory" | "defeat";
  ticks: number;
  events: BattleEvent[];
  sealActive: boolean;
  sealReason: SealReason | null;
  families: FamilyStatus[];
  /** Initial combatants (after all multipliers). */
  roster: CombatantSnapshot[];
}

/* ---------- Board helpers (pure) ---------- */

/** Builds the battle board from the persisted squad + each tile's star tier and ceramic level. */
export function boardFromState(state: Pick<GameState, "squad" | "unlockedWords">): BattleBoard {
  const ref = (id: WordId | null): TileRef | null => {
    const p = id ? state.unlockedWords[id] : undefined;
    return id && p ? { wordId: id, starTier: p.starTier, level: p.level } : null;
  };
  const { units, tools, frontTerrain, backTerrain, ward } = state.squad;
  return { units: units.map(ref), tools: tools.map(ref), frontTerrain: ref(frontTerrain), backTerrain: ref(backTerrain), ward: ref(ward) };
}

function deployedTiles(board: BattleBoard): TileRef[] {
  const all = [...board.units, ...board.tools, board.frontTerrain, board.backTerrain, board.ward];
  const seen = new Set<WordId>();
  return all.filter((t): t is TileRef => {
    if (!t || seen.has(t.wordId)) return false;
    seen.add(t.wordId);
    return true;
  });
}

/** Root Family Bonus: every unique deployed tile counts (SPEC §6). */
export function familyStatus(board: BattleBoard, enabled = true): FamilyStatus[] {
  const counts = new Map<RootId, number>();
  for (const t of deployedTiles(board)) {
    const root = WORDS[t.wordId].rootId;
    if (root) counts.set(root, (counts.get(root) ?? 0) + 1);
  }
  return [...counts.entries()].map(([rootId, count]) => {
    const bonus = !enabled ? 0 : count >= 3 ? FAMILY_BONUS.threePlus : count === 2 ? FAMILY_BONUS.two : 0;
    return { rootId, count, bonus, resonance: enabled && count >= 3 };
  });
}

export function hasAnyUnit(board: BattleBoard): boolean {
  return board.units.some((u) => u !== null);
}

/** Whether the stage's Boss Seal starts active, and why not (SPEC §6 Boss Lock-Break). */
export function resolveSeal(board: BattleBoard, stage: StageConfig, sealBroken: boolean): { active: boolean; reason: SealReason | null } {
  if (!stage.seal) return { active: false, reason: null };
  if (sealBroken) return { active: false, reason: "spotted" };
  const counter = stage.seal.counterRootId;
  const miftah = board.tools.some((t) => {
    const stats = t ? WORDS[t.wordId].baseStats : undefined;
    return stats?.kind === "tool" && stats.perk.type === "seal_breaker" && stats.perk.shattersSealRootId === counter;
  });
  if (miftah) return { active: false, reason: "miftah" };
  if (deployedTiles(board).some((t) => WORDS[t.wordId].rootId === counter)) return { active: false, reason: "counter_root" };
  return { active: true, reason: null };
}

/* ---------- Simulation ---------- */

interface Fighter extends CombatantSnapshot {
  shield: number;
  heal: number;
  attacks: number;
  resonanceRoot: RootId | null;
  critChance: number;
  critMultiplier: number;
  bossDamageBonus: number;
  exposedUntil: number;
}

const tileMult = (t: TileRef) => STAR_MULTIPLIER[t.starTier] * levelMultiplier(t.level);
const isFront = (slot: number) => slot <= 2;

function buildPlayers(board: BattleBoard, families: FamilyStatus[]): Fighter[] {
  const fam = new Map(families.map((f) => [f.rootId, f]));
  const fighters: Fighter[] = [];
  board.units.forEach((unit, slot) => {
    if (!unit) return;
    const word = WORDS[unit.wordId];
    const stats = word.baseStats as UnitStats;
    const tool = board.tools[slot];
    const toolWord = tool ? WORDS[tool.wordId] : null;
    const toolStats = toolWord?.baseStats?.kind === "tool" ? toolWord.baseStats : null;

    // Family bonus applies to Units of the root and to hosts equipping a Tool of the root (best one, no stacking).
    const unitFam = word.rootId ? fam.get(word.rootId) : undefined;
    const toolFam = toolWord?.rootId ? fam.get(toolWord.rootId) : undefined;
    const famBonus = Math.max(unitFam?.bonus ?? 0, toolFam?.bonus ?? 0);
    const resonanceRoot = unitFam?.resonance ? word.rootId : toolFam?.resonance ? toolWord!.rootId : null;

    const front = isFront(slot);
    const place = front ? board.frontTerrain : board.backTerrain;
    const placeStats = place ? WORDS[place.wordId].baseStats : undefined;
    const placeHp = front && placeStats?.kind === "place" ? 1 + placeStats.frontRowHpBonus : 1;
    const placeAtk = !front && placeStats?.kind === "place" ? 1 + placeStats.backRowAtkBonus : 1;

    const m = tileMult(unit) * (1 + famBonus);
    const maxHp = Math.round(stats.hp * m * placeHp);
    const atk = Math.round(stats.atk * m * (toolStats ? 1 + toolStats.atkBonus : 1) * placeAtk * 100) / 100;
    fighters.push({
      side: "player",
      slot,
      name: word.english,
      wordId: unit.wordId,
      maxHp,
      hp: maxHp,
      atk,
      ticks: stats.ticks,
      isBoss: false,
      shield: 0,
      heal: stats.heal ? Math.round(stats.heal * m) : 0,
      attacks: 0,
      resonanceRoot,
      critChance: toolStats?.perk.type === "crit" ? toolStats.perk.critChance : 0,
      critMultiplier: toolStats?.perk.type === "crit" ? toolStats.perk.critMultiplier : 1,
      bossDamageBonus: toolStats?.perk.type === "seal_breaker" ? toolStats.perk.bossDamageBonus : 0,
      exposedUntil: -1,
    });
  });
  return fighters;
}

function buildEnemies(stage: StageConfig): Fighter[] {
  return stage.enemies.map((e) => ({
    side: "enemy" as const,
    slot: e.slot,
    name: e.name ?? "Enemy",
    maxHp: e.hp,
    hp: e.hp,
    atk: e.atk,
    ticks: e.ticks,
    isBoss: Boolean(e.isBoss),
    shield: 0,
    heal: 0,
    attacks: 0,
    resonanceRoot: null,
    critChance: 0,
    critMultiplier: 1,
    bossDamageBonus: 0,
    exposedUntil: -1,
  }));
}

/** Front row first (lowest living slot 0→1→2), then back row (3→4→5). */
export function pickTarget<T extends { slot: number; hp: number }>(foes: readonly T[]): T | null {
  const living = foes.filter((f) => f.hp > 0).sort((a, b) => a.slot - b.slot);
  return living.find((f) => isFront(f.slot)) ?? living[0] ?? null;
}

/** Lowest current HP% living ally; ties → lowest slot. */
export function pickHealTarget<T extends { slot: number; hp: number; maxHp: number }>(allies: readonly T[]): T | null {
  const living = allies.filter((a) => a.hp > 0);
  if (living.length === 0) return null;
  return [...living].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
}

const snapshot = (f: Fighter): CombatantSnapshot => ({
  side: f.side,
  slot: f.slot,
  name: f.name,
  wordId: f.wordId,
  maxHp: f.maxHp,
  hp: f.hp,
  atk: f.atk,
  ticks: f.ticks,
  isBoss: f.isBoss,
});

export function simulateBattle(
  board: BattleBoard,
  stage: StageConfig,
  seed: number | string,
  sealBroken: boolean,
  options: SimOptions = {},
): BattleResult {
  const rng = createRng(typeof seed === "number" ? seed : hashSeed(seed));
  const families = familyStatus(board, options.familyBonus ?? true);
  const seal = resolveSeal(board, stage, sealBroken);
  const players = buildPlayers(board, families);
  const enemies = buildEnemies(stage);
  const events: BattleEvent[] = [];
  const base = { sealActive: seal.active, sealReason: seal.reason, families, roster: [...players, ...enemies].map(snapshot) };

  for (const f of [...players, ...enemies]) {
    events.push({ type: "spawn", tick: 0, side: f.side, slot: f.slot, wordId: f.wordId, name: f.name, maxHp: f.maxHp, atk: f.atk, isBoss: f.isBoss });
  }
  if (stage.seal) events.push({ type: "seal", tick: 0, active: seal.active, reason: seal.reason });

  if (players.length === 0) {
    events.push({ type: "defeat", tick: 0, reason: "empty_board" });
    return { outcome: "defeat", ticks: 0, events, ...base };
  }

  const wardWord = board.ward ? WORDS[board.ward.wordId] : null;
  const ward = wardWord?.baseStats?.kind === "ward" ? wardWord.baseStats : null;
  const alive = (fs: Fighter[]) => fs.some((f) => f.hp > 0);

  const hit = (attacker: Fighter, target: Fighter, tick: number) => {
    attacker.attacks += 1;
    const resonance = attacker.resonanceRoot !== null && attacker.attacks % RESONANCE_EVERY === 0;
    const crit = attacker.critChance > 0 && rng() < attacker.critChance;
    const exposed = target.side === "enemy" && tick < target.exposedUntil;
    const sealed = target.isBoss && seal.active;
    const sealMult = 1 - (sealed ? stage.seal!.damageReduction : 0);
    const raw =
      attacker.atk *
      (resonance ? 1 + RESONANCE_ATK_BONUS : 1) *
      (crit ? attacker.critMultiplier : 1) *
      (target.isBoss ? 1 + attacker.bossDamageBonus : 1) *
      (exposed ? 1 + EXPOSED_DAMAGE_BONUS : 1) *
      sealMult;
    const damage = Math.max(1, Math.round(raw));
    const absorbed = Math.min(target.shield, damage);
    target.shield -= absorbed;
    target.hp = Math.max(0, target.hp - (damage - absorbed));
    if (resonance) events.push({ type: "resonance", tick, slot: attacker.slot, rootId: attacker.resonanceRoot! });
    events.push({
      type: "attack",
      tick,
      side: attacker.side,
      from: attacker.slot,
      to: target.slot,
      damage,
      absorbed,
      targetHp: target.hp,
      crit,
      resonance,
      exposed,
      sealed,
    });
    if (target.hp === 0) events.push({ type: "unit_ko", tick, side: target.side, slot: target.slot });
  };

  const act = (actor: Fighter, tick: number) => {
    const foes = actor.side === "player" ? enemies : players;
    const target = pickTarget(foes);
    if (!target) return;
    hit(actor, target, tick);
    if (actor.heal > 0) {
      const ally = pickHealTarget(players);
      if (ally && ally.hp < ally.maxHp) {
        const amount = Math.min(actor.heal, ally.maxHp - ally.hp);
        ally.hp += amount;
        events.push({ type: "heal", tick, from: actor.slot, to: ally.slot, amount, targetHp: ally.hp });
      }
    }
  };

  for (let tick = 0; tick <= MAX_TICKS; tick += 1) {
    if (ward && board.ward && ward.triggerTicks.includes(tick)) {
      if (ward.effect.type === "shield") {
        // Shield scales with the Ward's own Star × Level (reading harder Arabic = stronger tiles).
        const amount = Math.round(ward.effect.amount * tileMult(board.ward));
        for (const p of players) if (p.hp > 0) p.shield += amount;
        events.push({ type: "ward_trigger", tick, wardId: board.ward.wordId, effect: "shield", amount });
      } else {
        const untilTick = tick + ward.effect.durationTicks;
        for (const e of enemies) if (e.hp > 0) e.exposedUntil = untilTick; // non-stacking: refresh only
        events.push({ type: "ward_trigger", tick, wardId: board.ward.wordId, effect: "exposed", untilTick });
      }
    }

    if (tick > 0) {
      for (const actor of [...players, ...enemies]) {
        if (actor.hp <= 0 || tick % actor.ticks !== 0) continue;
        if (!alive(players) || !alive(enemies)) break;
        act(actor, tick);
      }
    }

    if (!alive(enemies)) {
      events.push({ type: "victory", tick });
      return { outcome: "victory", ticks: tick, events, ...base };
    }
    if (!alive(players)) {
      events.push({ type: "defeat", tick, reason: "wiped" });
      return { outcome: "defeat", ticks: tick, events, ...base };
    }
  }
  events.push({ type: "defeat", tick: MAX_TICKS, reason: "timeout" });
  return { outcome: "defeat", ticks: MAX_TICKS, events, ...base };
}
