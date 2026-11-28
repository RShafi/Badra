/**
 * Plain-English stat lines for Battle Tiles (Root Garden inspector + Battle Bench). Values come from the
 * vetted baseStats, scaled by Star × Level the same way battleSim.ts scales them.
 */
import { WORDS, isBattleRole } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { STAR_MULTIPLIER, type StarTier } from "@/engine/fsrsEngine";
import { TICK_MS } from "@/engine/battleSim";
import { levelMultiplier } from "@/engine/idleEconomy";

const pct = (x: number) => `+${Math.round(x * 100)}%`;
const secs = (ticks: number) => `${(ticks * TICK_MS) / 1000}s`;

export function tileStatLines(wordId: WordId, starTier: StarTier = 1, level = 1): string[] {
  const stats = WORDS[wordId].baseStats;
  if (!stats) return [];
  const m = STAR_MULTIPLIER[starTier] * levelMultiplier(level);
  switch (stats.kind) {
    case "unit": {
      const lines = [`${stats.archetype} · HP ${Math.round(stats.hp * m)} · ATK ${Math.round(stats.atk * m)} · acts every ${secs(stats.ticks)}`];
      if (stats.heal) lines.push(`Also heals the most hurt ally for ${Math.round(stats.heal * m)}`);
      return lines;
    }
    case "tool": {
      const perk =
        stats.perk.type === "seal_breaker"
          ? `Breaks its root's Boss Seals · ${pct(stats.perk.bossDamageBonus)} damage vs Bosses`
          : `${pct(stats.perk.critChance)} crit chance for ${stats.perk.critMultiplier}× damage`;
      return [`${pct(stats.atkBonus)} ATK to the Unit holding it`, perk];
    }
    case "place":
      return [`Front row: ${pct(stats.frontRowHpBonus)} Max HP`, `Back row: ${pct(stats.backRowAtkBonus)} ATK`];
    case "ward": {
      const when = stats.triggerTicks.map(secs).join(" and ");
      return stats.effect.type === "shield"
        ? [`Team shield ${Math.round(stats.effect.amount * m)} at ${when}`]
        : [`Enemies take ${pct(stats.effect.damageTakenBonus)} damage for ${secs(stats.effect.durationTicks)}, at ${when}`];
    }
  }
}

export function isBattleTile(wordId: WordId): boolean {
  return isBattleRole(WORDS[wordId].role);
}
