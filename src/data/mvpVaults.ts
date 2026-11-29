/**
 * Word-Forge Vaults — SPEC.md §10C / §7E. Replaces the v0.1 PvE stage curves.
 * Seal words and charms are referenced by vetted word ID (never strings). No Arabic lives here.
 */
import type { RootId, VaultId, WordId } from "./types";

/**
 * What a Vault's Lock asks for on each Forge:
 * - `meaning`: an English meaning; forge the hand tile that means it (hand tiles show Arabic only).
 * - `whisper`: a word is spoken; forge the tile you heard.
 * - `root_chain`: a root's 3 letters; forge 2+ tiles of that root.
 */
export type LockKind = "meaning" | "whisper" | "root_chain";

export interface BossLock {
  /** Seal word whose 3 root letters are spotted (RootSpotter) before the Vault opens. */
  wordId: WordId;
  /** A Forge that hits with a tile of this root also breaks the Boss Lock. */
  counterRootId: RootId;
  /** Share of each Forge's score that gets through while the lock holds (0.4 = 60% reduction). */
  scoreFactor: number;
}

export interface VaultConfig {
  /** `practice` = the Milestone 0 Practice Vault (never saved, no Ink). */
  id: VaultId | "practice";
  /** 1..10. `highestVaultCleared` stores the highest cracked index (0 = none). */
  vaultIndex: number;
  chapter: 1 | 2;
  name: string;
  isBoss: boolean;
  /** The Vault's headline Lock (shown on its card). */
  lockKind: LockKind;
  /** The Lock asked on each Forge, in order (cycles if a Vault ever has more Forges). */
  lockKinds: readonly LockKind[];
  /** The hidden `?×` multiplier, revealed only when a Forge commits and hits the Lock. */
  lockMultiplier: number;
  targetScore: number;
  forges: number;
  redraws: number;
  bossLock?: BossLock;
  /** First crack only. */
  inkReward: number;
  /** Cracking this Vault unlocks this milestone (SPEC §4). */
  unlocksMilestone?: 2 | 4;
}

/**
 * Early Vaults (`1-1`–`1-3`) are short tutorials: 2 Forges, no Redraw, Meaning and Whisper Locks only.
 * From `1-4` on: 3 Forges + 1 Redraw, Root Chain Locks join in, and the bosses carry Boss Locks.
 */
const EARLY = { forges: 2, redraws: 0, lockMultiplier: 2 } as const;
const FULL = { forges: 3, redraws: 1, lockMultiplier: 2 } as const;

export const VAULTS: readonly VaultConfig[] = [
  { ...EARLY, id: "1-1", vaultIndex: 1, chapter: 1, name: "First Step", isBoss: false, lockKind: "meaning", lockKinds: ["meaning", "meaning"], targetScore: 420, inkReward: 35, unlocksMilestone: 2 },
  { ...EARLY, id: "1-2", vaultIndex: 2, chapter: 1, name: "Courtyard Dust", isBoss: false, lockKind: "whisper", lockKinds: ["whisper", "whisper"], targetScore: 460, inkReward: 40 },
  { ...EARLY, id: "1-3", vaultIndex: 3, chapter: 1, name: "Shadow Scribe", isBoss: false, lockKind: "meaning", lockKinds: ["meaning", "whisper"], targetScore: 460, inkReward: 45 },
  { ...FULL, id: "1-4", vaultIndex: 4, chapter: 1, name: "Locked Hallway", isBoss: false, lockKind: "root_chain", lockKinds: ["meaning", "root_chain", "whisper"], targetScore: 560, inkReward: 50 },
  {
    ...FULL, id: "1-5", vaultIndex: 5, chapter: 1, name: "The Sealed Gate", isBoss: true, lockKind: "whisper", lockKinds: ["whisper", "root_chain", "meaning"], targetScore: 600,
    bossLock: { wordId: "maftuh", counterRootId: "fth", scoreFactor: 0.4 },
    inkReward: 100, unlocksMilestone: 4,
  },
  { ...FULL, id: "2-1", vaultIndex: 6, chapter: 2, name: "Outer Steps", isBoss: false, lockKind: "root_chain", lockKinds: ["root_chain", "meaning", "whisper"], targetScore: 660, inkReward: 60 },
  { ...FULL, id: "2-2", vaultIndex: 7, chapter: 2, name: "Whispering Arch", isBoss: false, lockKind: "whisper", lockKinds: ["whisper", "root_chain", "whisper"], targetScore: 680, inkReward: 65 },
  { ...FULL, id: "2-3", vaultIndex: 8, chapter: 2, name: "Stone Sentinel", isBoss: false, lockKind: "meaning", lockKinds: ["meaning", "root_chain", "meaning"], targetScore: 700, inkReward: 70 },
  { ...FULL, id: "2-4", vaultIndex: 9, chapter: 2, name: "Archive Guard", isBoss: false, lockKind: "root_chain", lockKinds: ["root_chain", "whisper", "root_chain"], targetScore: 720, inkReward: 80 },
  {
    ...FULL, id: "2-5", vaultIndex: 10, chapter: 2, name: "The Silent Archive", isBoss: true, lockKind: "meaning", lockKinds: ["meaning", "root_chain", "whisper"], targetScore: 720,
    bossLock: { wordId: "malum", counterRootId: "alm", scoreFactor: 0.4 },
    inkReward: 150,
  },
];

/**
 * Practice Vault (Milestone 0): the game is playable before any lesson. It uses the five vetted
 * Lesson 1-1 words, shown first with their Arabic, English and audio (teach before play), then an
 * Arabic-only hand. Nothing is saved: no Ink, no milestone, no Vault progress.
 */
export const PRACTICE_WORDS = ["bab", "kataba", "kitab", "katib", "maktab"] as const satisfies readonly WordId[];

export const PRACTICE_VAULT: VaultConfig = {
  ...EARLY,
  id: "practice",
  vaultIndex: 0,
  chapter: 1,
  name: "Practice Vault",
  isBoss: false,
  lockKind: "meaning",
  lockKinds: ["meaning", "whisper"],
  targetScore: 340,
  inkReward: 0,
};

/** The Lock kind for a Forge (0-based Forge index). */
export function lockKindFor(vault: VaultConfig, forgeIndex: number): LockKind {
  return vault.lockKinds[forgeIndex % vault.lockKinds.length];
}

export const VAULT_COUNT = VAULTS.length;

export function vaultByIndex(vaultIndex: number): VaultConfig | undefined {
  return VAULTS.find((v) => v.vaultIndex === vaultIndex);
}

/* ---------- Workbench Charms (SPEC §10C.5) ---------- */

export type CharmKind = "place" | "tool" | "ward";

export type CharmEffect =
  /** Place: +power to every forged tile of its root. */
  | { type: "root_power"; rootId: RootId; power: number }
  /** مِفْتَاح: auto-breaks its root's Boss Lock, and multiplies tiles of its root (and listed words). */
  | { type: "key"; breaksRootId: RootId; multiplier: number; rootIds: readonly RootId[]; wordIds: readonly WordId[] }
  /** مِنْظَار: +power on tiles read at 2★ or 3★. */
  | { type: "lens"; power: number; minStar: 2 }
  /** Protects the Glaze Streak from one miss per Vault. */
  | { type: "glaze_guard" }
  /** +power added to the Vault score when a Boss Lock breaks. */
  | { type: "lock_breaker"; power: number };

export interface CharmSpec {
  wordId: WordId;
  kind: CharmKind;
  effect: CharmEffect;
}

export const MAX_CHARMS = 3;

/** Charm slots open one per milestone (SPEC §10C.5): 1 slot at M1, 2 at M2, 3 from M3. */
export function charmSlotCount(milestone: number): number {
  return Math.max(0, Math.min(MAX_CHARMS, milestone));
}

export const CHARMS: readonly CharmSpec[] = [
  { wordId: "maktab", kind: "place", effect: { type: "root_power", rootId: "ktb", power: 25 } },
  { wordId: "malam", kind: "place", effect: { type: "root_power", rootId: "alm", power: 25 } },
  { wordId: "manzar", kind: "place", effect: { type: "root_power", rootId: "nzr", power: 25 } },
  { wordId: "miftah", kind: "tool", effect: { type: "key", breaksRootId: "fth", multiplier: 1.5, rootIds: ["fth"], wordIds: ["bab"] } },
  { wordId: "minzar", kind: "tool", effect: { type: "lens", power: 35, minStar: 2 } },
  { wordId: "mahfuz", kind: "ward", effect: { type: "glaze_guard" } },
  { wordId: "maktub", kind: "ward", effect: { type: "glaze_guard" } },
  { wordId: "maftuh", kind: "ward", effect: { type: "lock_breaker", power: 30 } },
  { wordId: "malum", kind: "ward", effect: { type: "lock_breaker", power: 30 } },
];

export const CHARMS_BY_WORD: Readonly<Partial<Record<WordId, CharmSpec>>> = Object.fromEntries(CHARMS.map((c) => [c.wordId, c]));

export function charmOf(wordId: WordId): CharmSpec | undefined {
  return CHARMS_BY_WORD[wordId];
}
