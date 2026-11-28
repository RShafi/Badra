/**
 * "Auto-Deploy Best Squad" (S4-02). Pure and deterministic: zero React, zero timers.
 * A transparent heuristic, not a search:
 *   - Units: up to 4, by power (HP × ATK at their Star × Level). On a boss stage, a counter-root Unit
 *     (which shatters the seal) is always included when one exists.
 *   - Rows: the sturdiest Units hold the front row; with 3+ Units, the rest (and any healer) go back.
 *   - Place / Ward: prefer the root shared with the most chosen Units (Family Bonus), then by word order.
 *   - Tools (M3+): the strongest attackers get them; `miftah` first on a boss stage.
 * Every placement goes through the normal squad transitions, so staggered slot gating still applies.
 */
import { WORD_IDS, WORDS } from "@/data/mvpLexicon";
import type { StageConfig } from "@/data/mvpStages";
import type { RootId, UnitStats, WordId } from "@/data/types";
import { STAR_MULTIPLIER } from "./fsrsEngine";
import { createEmptySquad, deployUnit, equipTool, setTerrain, setWard } from "./gameState";
import type { GameState, TransitionResult } from "./gameTypes";
import { MAX_ACTIVE_UNITS } from "./gameTypes";
import { levelMultiplier } from "./idleEconomy";
import { isEquipSlotUnlocked } from "./milestones";

const owned = (state: GameState, role: string) => WORD_IDS.filter((id) => WORDS[id].role === role && state.unlockedWords[id]);

function mult(state: GameState, id: WordId) {
  const p = state.unlockedWords[id]!;
  return STAR_MULTIPLIER[p.starTier] * levelMultiplier(p.level);
}

function unitStats(id: WordId) {
  return WORDS[id].baseStats as UnitStats;
}

/** Prefers tiles whose root matches the most chosen units; ties keep lexicon order. */
function byFamily(candidates: WordId[], roots: Map<RootId, number>) {
  return [...candidates].sort((a, b) => (roots.get(WORDS[b].rootId!) ?? 0) - (roots.get(WORDS[a].rootId!) ?? 0));
}

export function applyBestSquad(state: GameState, stage: StageConfig | undefined, now: number): TransitionResult {
  const m = state.milestone;
  let s: GameState = { ...state, squad: createEmptySquad() };
  const step = (r: TransitionResult) => {
    if (!r.ok) throw new Error(r.reason);
    s = r.state;
  };

  const units = owned(state, "unit");
  if (units.length === 0 || !isEquipSlotUnlocked("unit", m)) return { ok: false, reason: "No Units to deploy yet." };

  const power = (id: WordId) => {
    const u = unitStats(id);
    return u.hp * u.atk * mult(state, id) ** 2;
  };
  const ranked = [...units].sort((a, b) => power(b) - power(a));
  const counter = stage?.seal?.counterRootId;
  const sealBreaker = counter ? ranked.find((id) => WORDS[id].rootId === counter) : undefined;
  const chosen = [...(sealBreaker ? [sealBreaker] : []), ...ranked.filter((id) => id !== sealBreaker)].slice(0, MAX_ACTIVE_UNITS);

  // Front row: the sturdiest (never the healer when there's a choice). With 3+ units, two hold the front.
  const hp = (id: WordId) => unitStats(id).hp * mult(state, id);
  const sturdy = [...chosen].sort((a, b) => Number(Boolean(unitStats(a).heal)) - Number(Boolean(unitStats(b).heal)) || hp(b) - hp(a));
  const frontCount = chosen.length >= 3 ? 2 : chosen.length;
  const front = sturdy.slice(0, frontCount);
  const back = sturdy.slice(frontCount);

  try {
    front.forEach((id, i) => step(deployUnit(s, i, id, now)));
    back.forEach((id, i) => step(deployUnit(s, 3 + i, id, now)));

    const roots = new Map<RootId, number>();
    for (const id of chosen) roots.set(WORDS[id].rootId!, (roots.get(WORDS[id].rootId!) ?? 0) + 1);

    if (isEquipSlotUnlocked("place", m)) {
      const places = byFamily(owned(state, "place"), roots);
      if (places[0]) step(setTerrain(s, "front", places[0], now));
      if (places[1] && back.length > 0) step(setTerrain(s, "back", places[1], now));
    }
    if (isEquipSlotUnlocked("ward", m)) {
      const wards = byFamily(owned(state, "ward"), roots);
      if (wards[0]) step(setWard(s, wards[0], now));
    }
    if (isEquipSlotUnlocked("tool", m)) {
      const tools = owned(state, "tool").sort((a, b) => Number(b === "miftah" && Boolean(stage?.isBossStage)) - Number(a === "miftah" && Boolean(stage?.isBossStage)));
      const attackers = [...chosen].sort((a, b) => unitStats(b).atk * mult(state, b) - unitStats(a).atk * mult(state, a));
      tools.forEach((tool, i) => {
        const host = attackers[i];
        if (host) step(equipTool(s, s.squad.units.indexOf(host), tool, now));
      });
    }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : "Auto-deploy failed." };
  }
  return { ok: true, state: s };
}
