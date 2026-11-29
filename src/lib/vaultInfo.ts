/**
 * Plain-English Vault copy (SPEC §10C): charm effects, tile power, and Lock descriptions. Arabic
 * pieces (root letters, word forms) are returned as `ar` label parts so they render through ArabicText.
 */
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { charmOf, type CharmEffect, type LockKind } from "@/data/mvpVaults";
import type { WordId, WordRole } from "@/data/types";
import { STAR_MULTIPLIER, type StarTier } from "@/engine/fsrsEngine";
import { basePower, tilePower, type TilePower } from "@/engine/vaultSim";
import type { UiLabel } from "./uiLabels";

const en = (text: string) => ({ text, lang: "en" as const });
const ar = (text: string) => ({ text, lang: "ar" as const });

/** "+25 Power on every ك-ت-ب tile", "Breaks the ف-ت-ح Boss Lock · ×1.5 on …", … */
export function charmEffectLabel(effect: CharmEffect): UiLabel {
  switch (effect.type) {
    case "root_power":
      return { parts: [en(`+${effect.power} Power on every `), ar(ROOTS[effect.rootId].letters.join("-")), en(" tile")] };
    case "key": {
      const words = effect.wordIds.map((id) => WORDS[id].voweled);
      return {
        parts: [
          en("Breaks the "),
          ar(ROOTS[effect.breaksRootId].letters.join("-")),
          en(` Boss Lock · ×${effect.multiplier} on `),
          ...effect.rootIds.map((r) => ar(ROOTS[r].letters.join("-"))),
          ...words.flatMap((w) => [en(" and "), ar(w)]),
          en(" tiles"),
        ],
      };
    }
    case "lens":
      return { parts: [en(`+${effect.power} Power on tiles you read at 2★ or 3★`)] };
    case "glaze_guard":
      return { parts: [en("Protects your Glaze Streak from one miss per Vault")] };
    case "lock_breaker":
      return { parts: [en(`+${effect.power} Power when a Boss Lock breaks`)] };
  }
}

export function charmLabel(wordId: WordId): UiLabel | null {
  const charm = charmOf(wordId);
  return charm ? charmEffectLabel(charm.effect) : null;
}

/** "Vault Power 58 · base 40 × 1.45 (2★) × Lv 1" */
export function tilePowerLine(wordId: WordId, star: StarTier = 1, level = 1): string {
  const { power, levelMultiplier } = tilePower({ wordId, star, level }, []);
  const lv = levelMultiplier === 1 ? "" : ` × Lv ${level}`;
  return `Vault Power ${power} · base ${basePower(wordId)} × ${STAR_MULTIPLIER[star]} (${star}★)${lv}`;
}

/**
 * Meaning Locks name the word's role first, so look-alike meanings stay unambiguous:
 * "Action: He opened" (verb) · "Object: Key" (thing / tool) · "Place: Desk / Office" ·
 * "State: Open / Unlocked" · "Person: Writer" (a doer).
 */
export const LOCK_ROLE: Readonly<Record<WordRole, string>> = {
  verb: "Action",
  noun: "Object",
  tool: "Object",
  place: "Place",
  ward: "State",
  unit: "Person",
};

export function meaningLockLabel(wordId: WordId): { role: string; meaning: string } {
  const w = WORDS[wordId];
  return { role: LOCK_ROLE[w.role], meaning: w.english };
}

/** "+10% per level" breakdown for the pre-Forge preview (structural only; never the Lock). */
export function tileMathLine(t: TilePower, star: StarTier, level: number): string {
  const parts = [`base ${t.base}`, `×${t.starMultiplier} (${star}★)`];
  if (t.levelMultiplier !== 1) parts.push(`Lv ${level} +${Math.round((t.levelMultiplier - 1) * 100)}%`);
  if (t.flat) parts.push(`+${t.flat} charm`);
  if (t.multiplier !== 1) parts.push(`×${t.multiplier} charm`);
  return `${parts.join(" · ")} = ${t.power}`;
}

export const LOCK_TEXT: Readonly<Record<LockKind, { name: string; how: string }>> = {
  meaning: { name: "Meaning Lock", how: "Shows a role and a meaning (e.g. “Object: Key”). Forge the tile that means it." },
  whisper: { name: "Whisper Lock", how: "Plays a word. Forge the tile you heard." },
  root_chain: { name: "Root Chain Lock", how: "Names a 3-letter root. Forge 2 or more tiles from it." },
};
