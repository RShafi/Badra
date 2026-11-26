/**
 * Exact PvE stage curves — SPEC.md §7E. Seal words are referenced by vetted word ID (never strings).
 * Enemies fill the lowest slot index in their row: front 0→1→2, back 3→4→5.
 */
import type { RootId, StageId, WordId } from "./types";

export interface EnemySpec {
  slot: 0 | 1 | 2 | 3 | 4 | 5;
  /** Only names given in SPEC.md; unnamed enemies render as "Enemy". */
  name?: string;
  hp: number;
  atk: number;
  /** Ticks between actions (250ms per tick). */
  ticks: number;
  isBoss?: boolean;
}

export interface BossSeal {
  /** Seal word cracked via RootSpotter. */
  wordId: WordId;
  /** Fielding ≥1 tile of this root also shatters the Seal. */
  counterRootId: RootId;
  /** Damage reduction while the Seal holds. */
  damageReduction: number;
}

export interface StageConfig {
  id: StageId;
  stageIndex: number;
  chapter: 1 | 2;
  name: string;
  isBossStage: boolean;
  enemies: readonly EnemySpec[];
  seal?: BossSeal;
  inkReward: number;
  /** Clearing this stage unlocks this milestone (SPEC §4). */
  unlocksMilestone?: 2 | 4;
}

export const STAGES: readonly StageConfig[] = [
  {
    id: "1-1", stageIndex: 1, chapter: 1, name: "First Step", isBossStage: false,
    enemies: [{ slot: 0, name: "Ink Wisp", hp: 75, atk: 10, ticks: 6 }],
    inkReward: 35, unlocksMilestone: 2,
  },
  {
    id: "1-2", stageIndex: 2, chapter: 1, name: "Courtyard Dust", isBossStage: false,
    enemies: [
      { slot: 0, name: "Ink Wisp", hp: 70, atk: 9, ticks: 6 },
      { slot: 1, name: "Ink Wisp", hp: 70, atk: 9, ticks: 6 },
    ],
    inkReward: 40,
  },
  {
    id: "1-3", stageIndex: 3, chapter: 1, name: "Shadow Scribe", isBossStage: false,
    enemies: [
      { slot: 0, hp: 95, atk: 12, ticks: 6 },
      { slot: 3, hp: 75, atk: 14, ticks: 5 },
    ],
    inkReward: 45,
  },
  {
    id: "1-4", stageIndex: 4, chapter: 1, name: "Locked Hallway", isBossStage: false,
    enemies: [
      { slot: 0, hp: 110, atk: 13, ticks: 6 },
      { slot: 1, hp: 110, atk: 13, ticks: 6 },
      { slot: 3, hp: 85, atk: 15, ticks: 5 },
    ],
    inkReward: 50,
  },
  {
    id: "1-5", stageIndex: 5, chapter: 1, name: "The Sealed Gate", isBossStage: true,
    enemies: [{ slot: 0, name: "Sealed Gate", hp: 340, atk: 18, ticks: 5, isBoss: true }],
    seal: { wordId: "maftuh", counterRootId: "fth", damageReduction: 0.6 },
    inkReward: 100, unlocksMilestone: 4,
  },
  {
    id: "2-1", stageIndex: 6, chapter: 2, name: "Outer Steps", isBossStage: false,
    enemies: [
      { slot: 0, hp: 135, atk: 15, ticks: 6 },
      { slot: 1, hp: 135, atk: 15, ticks: 6 },
      { slot: 3, hp: 100, atk: 17, ticks: 5 },
    ],
    inkReward: 60,
  },
  {
    id: "2-2", stageIndex: 7, chapter: 2, name: "Whispering Arch", isBossStage: false,
    enemies: [
      { slot: 0, hp: 175, atk: 16, ticks: 6 },
      { slot: 3, hp: 120, atk: 17, ticks: 5 },
      { slot: 4, hp: 120, atk: 17, ticks: 5 },
    ],
    inkReward: 65,
  },
  {
    id: "2-3", stageIndex: 8, chapter: 2, name: "Stone Sentinel", isBossStage: false,
    enemies: [
      { slot: 0, hp: 180, atk: 17, ticks: 6 },
      { slot: 1, hp: 180, atk: 17, ticks: 6 },
      { slot: 3, hp: 150, atk: 19, ticks: 5 },
    ],
    inkReward: 70,
  },
  {
    id: "2-4", stageIndex: 9, chapter: 2, name: "Archive Guard", isBossStage: false,
    enemies: [
      { slot: 0, hp: 205, atk: 18, ticks: 6 },
      { slot: 1, hp: 205, atk: 18, ticks: 6 },
      { slot: 3, hp: 135, atk: 19, ticks: 5 },
      { slot: 4, hp: 135, atk: 19, ticks: 5 },
    ],
    inkReward: 80,
  },
  {
    id: "2-5", stageIndex: 10, chapter: 2, name: "The Silent Archive", isBossStage: true,
    enemies: [
      { slot: 0, name: "Sentinel", hp: 160, atk: 14, ticks: 6 },
      { slot: 1, name: "Silent Archive", hp: 680, atk: 24, ticks: 5, isBoss: true },
    ],
    seal: { wordId: "malum", counterRootId: "alm", damageReduction: 0.6 },
    inkReward: 150,
  },
];

export const STAGE_COUNT = STAGES.length;

export const STAGES_BY_ID: Readonly<Record<StageId, StageConfig>> = Object.fromEntries(
  STAGES.map((s) => [s.id, s]),
) as Record<StageId, StageConfig>;

export function stageByIndex(stageIndex: number): StageConfig | undefined {
  return STAGES.find((s) => s.stageIndex === stageIndex);
}
