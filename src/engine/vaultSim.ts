/**
 * Word-Forge Vault simulation (SPEC §10C, `src/engine/vaultSim.ts`). Pure and deterministic: zero
 * React, zero timers; every shuffle and lock pick comes from the run's string seed.
 *
 * Early Vaults (`1-1`–`1-3`) give 2 Forges and no Redraw; from `1-4` on a Vault gives 3 Forges and
 * 1 Redraw, and each Forge's Lock kind follows the Vault's `lockKinds` sequence.
 * Zero dead hands: every Lock is chosen from the tiles currently in hand (on the opening deal, after
 * each Forge's refill, and after a Redraw), so at least one tile in hand always matches it. Each Forge, the player commits 1–3 real word tiles from a
 * 5-tile Hand against the Vault's Lock. A hit scores
 *   round(power × lockMultiplier × glaze × sealFactor)
 * and raises the Glaze Streak (×1.0 → ×1.5 → ×2.5) one step, plus one more for a 2+ same-root chain.
 * A miss burns the Forge (0 points) and resets the streak, unless a glaze-guard Ward absorbs it.
 * The lock multiplier stays hidden (`?×`) until the Forge commits.
 */
import { WORDS, isPatternRole } from "@/data/mvpLexicon";
import { CHARMS_BY_WORD, MAX_CHARMS, lockKindFor, type CharmEffect, type VaultConfig } from "@/data/mvpVaults";
import type { RootId, WordId } from "@/data/types";
import { STAR_MULTIPLIER, type StarTier } from "./fsrsEngine";
import { levelMultiplier } from "./idleEconomy";
import { createRng, hashSeed, seededShuffle } from "./random";

export const HAND_SIZE = 5;
export const MAX_FORGE_TILES = 3;
export const GLAZE_LADDER = [1, 1.5, 2.5] as const;
export type GlazeStep = 0 | 1 | 2;

/** Base Power: Foundational words 30, derived pattern words 40. */
export const BASE_POWER = { foundational: 30, derived: 40 } as const;

export function basePower(wordId: WordId): number {
  return isPatternRole(WORDS[wordId].role) ? BASE_POWER.derived : BASE_POWER.foundational;
}

/* ---------- Shapes ---------- */

export interface HandTile {
  wordId: WordId;
  star: StarTier;
  level: number;
}

export interface VaultSetup {
  vault: VaultConfig;
  /** Playable tiles: every unlocked word (slotted charms stay in the deck too). */
  pool: readonly HandTile[];
  charms: readonly WordId[];
  /** The seal word's root letters were spotted before opening (boss Vaults). */
  sealCracked: boolean;
  seed: string;
}

export type LockPrompt =
  | { kind: "meaning"; wordId: WordId }
  | { kind: "whisper"; wordId: WordId }
  | { kind: "root_chain"; rootId: RootId; minTiles: number };

export type MissReason = "no_target" | "off_target" | "too_few";

export interface ForgeResult {
  forge: number;
  /** The hand at commit time (for the post-Forge answer reveal). */
  hand: WordId[];
  played: WordId[];
  lock: LockPrompt;
  hit: boolean;
  miss?: MissReason;
  /** A hit with 2+ tiles sharing one root. */
  chain: boolean;
  power: number;
  lockMultiplier: number;
  glaze: number;
  sealFactor: number;
  score: number;
  glazeStepAfter: GlazeStep;
  guardUsed: boolean;
  lockBroken: boolean;
  breakBonus: number;
}

export type VaultStatus = "open" | "cracked" | "held";

export interface VaultRun {
  seed: string;
  hand: WordId[];
  drawPile: WordId[];
  discard: WordId[];
  forgesLeft: number;
  redrawsLeft: number;
  glazeStep: GlazeStep;
  glazeGuardReady: boolean;
  bossLockActive: boolean;
  /** How the Boss Lock broke, if it did. */
  lockBrokenBy: "crack" | "key" | "counter_root" | null;
  score: number;
  lock: LockPrompt;
  /** Counts lock picks and reshuffles so every seeded draw is distinct. */
  draws: number;
  /** Previous meaning / whisper targets, so a lock rarely repeats. */
  pastTargets: WordId[];
  log: ForgeResult[];
  status: VaultStatus;
}

export type VaultStep = { ok: true; run: VaultRun } | { ok: false; reason: string };

/* ---------- Charms ---------- */

function effects(charms: readonly WordId[]): CharmEffect[] {
  return charms.slice(0, MAX_CHARMS).flatMap((id) => {
    const charm = CHARMS_BY_WORD[id];
    return charm ? [charm.effect] : [];
  });
}

export interface TilePower {
  wordId: WordId;
  base: number;
  starMultiplier: number;
  levelMultiplier: number;
  /** Flat charm power (Places, the Lens). */
  flat: number;
  flatSources: WordId[];
  /** Charm multiplier (the Key). */
  multiplier: number;
  multiplierSources: WordId[];
  power: number;
}

/** Structural tile math only: base × star × level, plus charm power. Never reveals the Lock. */
export function tilePower(tile: HandTile, charms: readonly WordId[]): TilePower {
  const word = WORDS[tile.wordId];
  const base = basePower(tile.wordId);
  const starMultiplier = STAR_MULTIPLIER[tile.star];
  const lvl = isPatternRole(word.role) ? levelMultiplier(tile.level) : 1;
  let flat = 0;
  let multiplier = 1;
  const flatSources: WordId[] = [];
  const multiplierSources: WordId[] = [];
  for (const id of charms.slice(0, MAX_CHARMS)) {
    const effect = CHARMS_BY_WORD[id]?.effect;
    if (!effect) continue;
    if (effect.type === "root_power" && word.rootId === effect.rootId) {
      flat += effect.power;
      flatSources.push(id);
    } else if (effect.type === "lens" && tile.star >= effect.minStar) {
      flat += effect.power;
      flatSources.push(id);
    } else if (effect.type === "key" && ((word.rootId !== null && effect.rootIds.includes(word.rootId)) || effect.wordIds.includes(tile.wordId))) {
      multiplier *= effect.multiplier;
      multiplierSources.push(id);
    }
  }
  const power = Math.round((base * starMultiplier * lvl + flat) * multiplier);
  return { wordId: tile.wordId, base, starMultiplier, levelMultiplier: lvl, flat, flatSources, multiplier, multiplierSources, power };
}

/* ---------- Drawing ---------- */

function tileOf(setup: VaultSetup, wordId: WordId): HandTile {
  return setup.pool.find((t) => t.wordId === wordId) ?? { wordId, star: 1, level: 1 };
}

/** Refills the hand to HAND_SIZE, reshuffling the discard into the draw pile when it runs out. */
function refill(run: VaultRun): VaultRun {
  const hand = [...run.hand];
  let drawPile = [...run.drawPile];
  let discard = [...run.discard];
  let draws = run.draws;
  while (hand.length < HAND_SIZE) {
    if (drawPile.length === 0) {
      if (discard.length === 0) break;
      draws += 1;
      drawPile = seededShuffle(discard, `${run.seed}:reshuffle:${draws}`);
      discard = [];
    }
    hand.push(drawPile.shift()!);
  }
  return { ...run, hand, drawPile, discard, draws };
}

/** Picks the next Lock from the current hand, so a hit is always possible. */
function chooseLock(setup: VaultSetup, run: VaultRun): { lock: LockPrompt; draws: number; pastTargets: WordId[] } {
  const draws = run.draws + 1;
  const rng = createRng(hashSeed(`${run.seed}:lock:${draws}`));
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(rng() * items.length)];
  const kind = lockKindFor(setup.vault, setup.vault.forges - run.forgesLeft);

  if (kind === "root_chain") {
    const counts = new Map<RootId, number>();
    for (const id of run.hand) {
      const root = WORDS[id].rootId;
      if (root) counts.set(root, (counts.get(root) ?? 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const chains = sorted.filter(([, n]) => n >= 2);
    if (chains.length > 0) return { lock: { kind, rootId: pick(chains)[0], minTiles: 2 }, draws, pastTargets: run.pastTargets };
    if (sorted.length > 0) return { lock: { kind, rootId: pick(sorted)[0], minTiles: 1 }, draws, pastTargets: run.pastTargets };
    // A hand with no rooted tile at all (never in practice): fall back to a meaning lock.
  }

  const fresh = run.hand.filter((id) => !run.pastTargets.includes(id));
  const target = pick(fresh.length > 0 ? fresh : run.hand);
  const lockKind = kind === "whisper" ? "whisper" : "meaning";
  return { lock: { kind: lockKind, wordId: target }, draws, pastTargets: [...run.pastTargets, target] };
}

/* ---------- Start ---------- */

export function startVault(setup: VaultSetup): VaultRun {
  const { vault, charms } = setup;
  const key = effects(charms).find((e) => e.type === "key");
  const breaker = effects(charms).find((e) => e.type === "lock_breaker");
  const boss = vault.bossLock;
  const keyBreaks = boss !== undefined && key?.type === "key" && key.breaksRootId === boss.counterRootId;
  const brokenAtStart = boss !== undefined && (setup.sealCracked || keyBreaks);

  const empty: VaultRun = {
    seed: setup.seed,
    hand: [],
    drawPile: seededShuffle(
      setup.pool.map((t) => t.wordId),
      `${setup.seed}:deck`,
    ),
    discard: [],
    forgesLeft: vault.forges,
    redrawsLeft: vault.redraws,
    glazeStep: 0,
    glazeGuardReady: effects(charms).some((e) => e.type === "glaze_guard"),
    bossLockActive: boss !== undefined && !brokenAtStart,
    lockBrokenBy: brokenAtStart ? (setup.sealCracked ? "crack" : "key") : null,
    score: brokenAtStart && breaker?.type === "lock_breaker" ? breaker.power : 0,
    lock: { kind: "meaning", wordId: "bab" },
    draws: 0,
    pastTargets: [],
    log: [],
    status: "open",
  };
  const filled = refill(empty);
  return { ...filled, ...chooseLock(setup, filled) };
}

/* ---------- Preview (structural only) ---------- */

export interface ForgePreview {
  tiles: TilePower[];
  power: number;
  glaze: number;
  /** 0.4 while a Boss Lock holds, else 1. */
  sealFactor: number;
}

/** What the player may see before committing: base / star / level / charm math. The Lock stays `?×`. */
export function previewForge(setup: VaultSetup, run: VaultRun, selected: readonly WordId[]): ForgePreview {
  const tiles = selected.map((id) => tilePower(tileOf(setup, id), setup.charms));
  return {
    tiles,
    power: tiles.reduce((sum, t) => sum + t.power, 0),
    glaze: GLAZE_LADDER[run.glazeStep],
    sealFactor: run.bossLockActive ? setup.vault.bossLock!.scoreFactor : 1,
  };
}

/* ---------- Lock check ---------- */

export function evaluateLock(lock: LockPrompt, played: readonly WordId[]): { hit: boolean; miss?: MissReason; chain: boolean } {
  const roots = played.map((id) => WORDS[id].rootId);
  const chain = played.length >= 2 && roots[0] !== null && roots.every((r) => r === roots[0]);
  if (lock.kind === "root_chain") {
    if (roots.some((r) => r !== lock.rootId)) return { hit: false, miss: "off_target", chain: false };
    if (played.length < lock.minTiles) return { hit: false, miss: "too_few", chain: false };
    return { hit: true, chain };
  }
  if (!played.includes(lock.wordId)) return { hit: false, miss: "no_target", chain: false };
  const targetRoot = WORDS[lock.wordId].rootId;
  const others = played.filter((id) => id !== lock.wordId);
  if (others.some((id) => targetRoot === null || WORDS[id].rootId !== targetRoot)) return { hit: false, miss: "off_target", chain: false };
  return { hit: true, chain };
}

/* ---------- Forge ---------- */

function validateSelection(run: VaultRun, selected: readonly WordId[]): string | null {
  if (run.status !== "open") return "This Vault is closed.";
  if (selected.length === 0) return "Pick at least one tile.";
  if (selected.length > MAX_FORGE_TILES) return `Forge at most ${MAX_FORGE_TILES} tiles.`;
  if (new Set(selected).size !== selected.length) return "Each tile can only be forged once.";
  if (selected.some((id) => !run.hand.includes(id))) return "That tile is not in your hand.";
  return null;
}

export function commitForge(setup: VaultSetup, run: VaultRun, selected: readonly WordId[]): VaultStep & { result?: ForgeResult } {
  const problem = validateSelection(run, selected);
  if (problem) return { ok: false, reason: problem };
  if (run.forgesLeft <= 0) return { ok: false, reason: "No Forges left." };

  const { vault } = setup;
  const preview = previewForge(setup, run, selected);
  const { hit, miss, chain } = evaluateLock(run.lock, selected);
  const glaze = GLAZE_LADDER[run.glazeStep];

  // A hit that forges a counter-root tile breaks the Boss Lock as it lands.
  const boss = vault.bossLock;
  const lockBroken = hit && run.bossLockActive && boss !== undefined && selected.some((id) => WORDS[id].rootId === boss.counterRootId);
  const sealFactor = run.bossLockActive && !lockBroken ? boss!.scoreFactor : 1;
  const breaker = effects(setup.charms).find((e) => e.type === "lock_breaker");
  const breakBonus = lockBroken && breaker?.type === "lock_breaker" ? breaker.power : 0;

  const score = hit ? Math.round(preview.power * vault.lockMultiplier * glaze * sealFactor) : 0;

  let glazeStep = run.glazeStep;
  let guardUsed = false;
  let glazeGuardReady = run.glazeGuardReady;
  if (hit) {
    glazeStep = Math.min(2, glazeStep + 1 + (chain ? 1 : 0)) as GlazeStep;
  } else if (glazeGuardReady && glazeStep > 0) {
    guardUsed = true;
    glazeGuardReady = false;
  } else {
    glazeStep = 0;
  }

  const result: ForgeResult = {
    forge: vault.forges - run.forgesLeft + 1,
    hand: [...run.hand],
    played: [...selected],
    lock: run.lock,
    hit,
    miss,
    chain,
    power: preview.power,
    lockMultiplier: vault.lockMultiplier,
    glaze,
    sealFactor,
    score,
    glazeStepAfter: glazeStep,
    guardUsed,
    lockBroken,
    breakBonus,
  };

  const total = run.score + score + breakBonus;
  const forgesLeft = run.forgesLeft - 1;
  const status: VaultStatus = total >= vault.targetScore ? "cracked" : forgesLeft === 0 ? "held" : "open";
  let next: VaultRun = {
    ...run,
    hand: run.hand.filter((id) => !selected.includes(id)),
    discard: [...run.discard, ...selected],
    forgesLeft,
    glazeStep,
    glazeGuardReady,
    bossLockActive: run.bossLockActive && !lockBroken,
    lockBrokenBy: lockBroken ? "counter_root" : run.lockBrokenBy,
    score: total,
    log: [...run.log, result],
    status,
  };
  next = refill(next);
  if (status === "open") next = { ...next, ...chooseLock(setup, next) };
  return { ok: true, run: next, result };
}

/* ---------- Redraw ---------- */

/**
 * Swaps the selected tiles (or the whole hand when none are selected) for fresh draws, once per Vault.
 * A fresh Lock is always drawn too, so a redraw never hints at which tile the old Lock wanted.
 */
export function redraw(setup: VaultSetup, run: VaultRun, selected: readonly WordId[] = []): VaultStep {
  if (run.status !== "open") return { ok: false, reason: "This Vault is closed." };
  if (run.redrawsLeft <= 0) return { ok: false, reason: "No redraws left." };
  if (selected.some((id) => !run.hand.includes(id))) return { ok: false, reason: "That tile is not in your hand." };
  const out = selected.length > 0 ? selected : run.hand;
  let next: VaultRun = {
    ...run,
    hand: run.hand.filter((id) => !out.includes(id)),
    discard: [...run.discard, ...out],
    redrawsLeft: run.redrawsLeft - 1,
  };
  // Draw replacements from the pile first, so swapped tiles only come back after a reshuffle.
  next = refill(next);
  return { ok: true, run: { ...next, ...chooseLock(setup, next) } };
}

/* ---------- Helpers for QA, tests and the Workbench ---------- */

/** The strongest play a perfect reader would make for the current Lock (used by tests and dev QA). */
export function bestPlay(setup: VaultSetup, run: VaultRun): WordId[] {
  const power = (id: WordId) => tilePower(tileOf(setup, id), setup.charms).power;
  const byPower = (ids: readonly WordId[]) => [...ids].sort((a, b) => power(b) - power(a) || a.localeCompare(b));
  const lock = run.lock;
  if (lock.kind === "root_chain") return byPower(run.hand.filter((id) => WORDS[id].rootId === lock.rootId)).slice(0, MAX_FORGE_TILES);
  const root = WORDS[lock.wordId].rootId;
  if (root === null) return [lock.wordId];
  const mates = byPower(run.hand.filter((id) => id !== lock.wordId && WORDS[id].rootId === root));
  return [lock.wordId, ...mates.slice(0, MAX_FORGE_TILES - 1)];
}

/** The tiles a Forge's Lock wanted (for the post-Forge answer reveal). */
export function lockAnswer(result: Pick<ForgeResult, "lock" | "hand">): WordId[] {
  const { lock, hand } = result;
  if (lock.kind === "root_chain") return hand.filter((id) => WORDS[id].rootId === lock.rootId);
  return [lock.wordId];
}
