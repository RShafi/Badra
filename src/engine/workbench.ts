/**
 * Workbench helpers (SPEC §10C.5): the "Auto-Slot Best Charms" suggestion. Pure: zero React, zero
 * timers. (The v1 → v2 save migration lives in `src/store/storage.ts`.)
 */
import { CHARMS, charmSlotCount, type CharmSpec, type VaultConfig } from "@/data/mvpVaults";
import { WORD_IDS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { setCharms } from "./gameState";
import type { GameState, TransitionResult } from "./gameTypes";
import { isCharmKindUnlocked } from "./milestones";

/** Rough per-Vault value of a charm for the current collection (higher is better; 0 = useless here). */
function charmValue(state: GameState, vault: VaultConfig, charm: CharmSpec): number {
  const others = WORD_IDS.filter((id) => id !== charm.wordId && state.unlockedWords[id]);
  const effect = charm.effect;
  switch (effect.type) {
    case "root_power":
      return effect.power * others.filter((id) => WORDS[id].rootId === effect.rootId).length;
    case "key": {
      if (vault.bossLock?.counterRootId === effect.breaksRootId) return 1000;
      const boosted = others.filter((id) => (WORDS[id].rootId !== null && effect.rootIds.includes(WORDS[id].rootId!)) || effect.wordIds.includes(id));
      return 15 * boosted.length;
    }
    case "lens":
      return effect.power * others.filter((id) => (state.unlockedWords[id]?.starTier ?? 1) >= effect.minStar).length;
    case "glaze_guard":
      return 60;
    case "lock_breaker":
      return vault.bossLock ? effect.power : 0;
  }
}

/** Up to the open slot count (1 at M1, 2 at M2, 3 from M3) of unlocked charms, best first. One glaze guard at most. */
export function suggestCharms(state: GameState, vault: VaultConfig): WordId[] {
  const ranked = CHARMS.filter((c) => state.unlockedWords[c.wordId] && isCharmKindUnlocked(c.kind, state.milestone))
    .map((c, order) => ({ c, order, value: charmValue(state, vault, c) }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value || a.order - b.order);
  const picked: CharmSpec[] = [];
  for (const { c } of ranked) {
    if (picked.length >= charmSlotCount(state.milestone)) break;
    if (c.effect.type === "glaze_guard" && picked.some((p) => p.effect.type === "glaze_guard")) continue;
    picked.push(c);
  }
  return picked.map((c) => c.wordId);
}

export function applySuggestedCharms(state: GameState, vault: VaultConfig, now: number): TransitionResult {
  const suggestion = suggestCharms(state, vault);
  if (suggestion.length === 0) return { ok: false, reason: "No charms unlocked yet — Places, Wards and Tools grow from lessons." };
  return setCharms(state, suggestion, now);
}
