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
  id: VaultId;
  /** 1..10. `highestVaultCleared` stores the highest cracked index (0 = none). */
  vaultIndex: number;
  chapter: 1 | 2;
  name: string;
  isBoss: boolean;
  lockKind: LockKind;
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

const BASE = { forges: 3, redraws: 1, lockMultiplier: 2 } as const;

export const VAULTS: readonly VaultConfig[] = [
  { ...BASE, id: "1-1", vaultIndex: 1, chapter: 1, name: "First Step", isBoss: false, lockKind: "meaning", targetScore: 300, inkReward: 35, unlocksMilestone: 2 },
  { ...BASE, id: "1-2", vaultIndex: 2, chapter: 1, name: "Courtyard Dust", isBoss: false, lockKind: "whisper", targetScore: 380, inkReward: 40 },
  { ...BASE, id: "1-3", vaultIndex: 3, chapter: 1, name: "Shadow Scribe", isBoss: false, lockKind: "root_chain", targetScore: 400, inkReward: 45 },
  { ...BASE, id: "1-4", vaultIndex: 4, chapter: 1, name: "Locked Hallway", isBoss: false, lockKind: "meaning", targetScore: 450, inkReward: 50 },
  {
    ...BASE, id: "1-5", vaultIndex: 5, chapter: 1, name: "The Sealed Gate", isBoss: true, lockKind: "whisper", targetScore: 500,
    bossLock: { wordId: "maftuh", counterRootId: "fth", scoreFactor: 0.4 },
    inkReward: 100, unlocksMilestone: 4,
  },
  { ...BASE, id: "2-1", vaultIndex: 6, chapter: 2, name: "Outer Steps", isBoss: false, lockKind: "root_chain", targetScore: 520, inkReward: 60 },
  { ...BASE, id: "2-2", vaultIndex: 7, chapter: 2, name: "Whispering Arch", isBoss: false, lockKind: "whisper", targetScore: 530, inkReward: 65 },
  { ...BASE, id: "2-3", vaultIndex: 8, chapter: 2, name: "Stone Sentinel", isBoss: false, lockKind: "meaning", targetScore: 550, inkReward: 70 },
  { ...BASE, id: "2-4", vaultIndex: 9, chapter: 2, name: "Archive Guard", isBoss: false, lockKind: "root_chain", targetScore: 580, inkReward: 80 },
  {
    ...BASE, id: "2-5", vaultIndex: 10, chapter: 2, name: "The Silent Archive", isBoss: true, lockKind: "meaning", targetScore: 600,
    bossLock: { wordId: "malum", counterRootId: "alm", scoreFactor: 0.4 },
    inkReward: 150,
  },
];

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
