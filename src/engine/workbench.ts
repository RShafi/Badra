/**
 * Workbench helpers (SPEC §10C.5): the "Auto-Slot Best Charms" suggestion and the v1 → v2 save
 * migration. Pure: zero React, zero timers.
 */
import { CHARMS, MAX_CHARMS, type CharmSpec, type VaultConfig } from "@/data/mvpVaults";
import { WORD_IDS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { createInitialState, setCharms } from "./gameState";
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

/** Up to 3 charms the player has unlocked (and whose kind is open), best first. One glaze guard at most. */
export function suggestCharms(state: GameState, vault: VaultConfig): WordId[] {
  const ranked = CHARMS.filter((c) => state.unlockedWords[c.wordId] && isCharmKindUnlocked(c.kind, state.milestone))
    .map((c, order) => ({ c, order, value: charmValue(state, vault, c) }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value || a.order - b.order);
  const picked: CharmSpec[] = [];
  for (const { c } of ranked) {
    if (picked.length >= MAX_CHARMS) break;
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

/* ---------- Save migration ---------- */

interface V1Squad {
  units?: Array<WordId | null>;
  tools?: Array<WordId | null>;
  frontTerrain?: WordId | null;
  backTerrain?: WordId | null;
  ward?: WordId | null;
}

/**
 * Schema v1 (3×2 auto-battler) → v2 (Word-Forge Vaults). Keeps all learning progress; the board's
 * Places / Ward / Tools become Workbench Charms (respecting charm gating), and stage progress becomes
 * Vault progress. Anything unreadable falls back to a fresh state.
 */
export function migrateToV2(persisted: unknown, version: number): GameState {
  const base = createInitialState();
  if (version !== 1 || typeof persisted !== "object" || persisted === null) return base;
  const old = persisted as Partial<GameState> & { squad?: V1Squad; highestStageCleared?: number };
  const migrated: GameState = {
    ...base,
    milestone: old.milestone ?? base.milestone,
    uiTierOverride: old.uiTierOverride ?? null,
    unlockedWords: old.unlockedWords ?? {},
    completedLessonIds: old.completedLessonIds ?? [],
    placementPassed: old.placementPassed ?? false,
    ink: old.ink ?? 0,
    lastInkClaimAt: old.lastInkClaimAt ?? null,
    boostExpiresAt: old.boostExpiresAt ?? null,
    highestVaultCleared: old.highestStageCleared ?? 0,
    soundEnabled: old.soundEnabled ?? true,
    devClockOffsetMs: old.devClockOffsetMs ?? 0,
  };
  const squad = old.squad ?? {};
  const fromBoard = [squad.frontTerrain, squad.backTerrain, squad.ward, ...(squad.tools ?? [])].filter((id): id is WordId => !!id);
  const charms = [...new Set(fromBoard)].filter((id) => {
    const charm = CHARMS.find((c) => c.wordId === id);
    return charm !== undefined && migrated.unlockedWords[id] !== undefined && isCharmKindUnlocked(charm.kind, migrated.milestone);
  });
  return { ...migrated, charms: charms.slice(0, MAX_CHARMS) };
}
