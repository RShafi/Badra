/**
 * Local-first persistence (SPEC §1): `localStorage` key `badra-storage`, `schemaVersion: 2`
 * (v2 = Word-Forge Vaults; `migrateV1ToV2()` upgrades v1 auto-battler saves), behind an async
 * repository interface so v0.2 can swap in Supabase sync without touching the store.
 */
import type { PersistStorage, StorageValue } from "zustand/middleware";
import { CURRICULUM_VERSION, LESSONS_BY_ID, normalizeLessonIds } from "@/data/mvpCurriculum";
import { WORDS, WORD_IDS } from "@/data/mvpLexicon";
import { CHARMS, charmSlotCount } from "@/data/mvpVaults";
import type { LessonId, RootId, WordId } from "@/data/types";
import { createInitialState } from "@/engine/gameState";
import type { GameState, Milestone, UiTier, WordProgress } from "@/engine/gameTypes";
import { isCharmKindUnlocked } from "@/engine/milestones";
import { normalizeMastery, seedMasteryFromLessons, type MasteryState } from "@/engine/rootMastery";

export const STORAGE_KEY = "badra-storage";
export const SCHEMA_VERSION = 2;

export interface PersistedEnvelope {
  schemaVersion: number;
  savedAt: number;
  state: GameState;
}

/** Async-ready repository. Every method is async even though localStorage is sync. */
export interface BadraRepository {
  load(): Promise<PersistedEnvelope | null>;
  save(envelope: PersistedEnvelope): Promise<void>;
  clear(): Promise<void>;
}

/** No-op repository for server rendering / environments without localStorage. */
const memoryRepository = (): BadraRepository => {
  let saved: PersistedEnvelope | null = null;
  return {
    load: async () => saved,
    save: async (envelope) => {
      saved = envelope;
    },
    clear: async () => {
      saved = null;
    },
  };
};

export function createLocalStorageRepository(key = STORAGE_KEY): BadraRepository {
  if (typeof window === "undefined" || !window.localStorage) return memoryRepository();
  return {
    async load() {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as Partial<PersistedEnvelope>;
        if (typeof parsed.schemaVersion !== "number" || !parsed.state) return null;
        return parsed as PersistedEnvelope;
      } catch {
        return null;
      }
    },
    async save(envelope) {
      window.localStorage.setItem(key, JSON.stringify(envelope));
    },
    async clear() {
      window.localStorage.removeItem(key);
    },
  };
}

/**
 * Removes every Badra key from localStorage (`badra-storage` and any other `badra…` key). The `?dev=1`
 * flag lives in sessionStorage, so the QA harness stays open. Safe on the server (does nothing).
 */
export function clearBadraLocalStorage(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  const keys = Array.from({ length: window.localStorage.length }, (_, i) => window.localStorage.key(i)).filter((k): k is string => k !== null && k.startsWith("badra"));
  for (const key of keys) window.localStorage.removeItem(key);
}

/** Adapts a BadraRepository to zustand's PersistStorage (version ⇄ schemaVersion). */
export function createPersistStorage(getRepository: () => BadraRepository): PersistStorage<GameState> {
  return {
    async getItem(): Promise<StorageValue<GameState> | null> {
      const envelope = await getRepository().load();
      return envelope ? { state: envelope.state, version: envelope.schemaVersion } : null;
    },
    async setItem(_name, value) {
      await getRepository().save({ schemaVersion: value.version ?? SCHEMA_VERSION, savedAt: Date.now(), state: value.state });
    },
    async removeItem() {
      await getRepository().clear();
    },
  };
}

/* ---------- Migration (pure; safe on any shape) ---------- */

/** The v1 3×2 auto-battler board, as it was saved. */
interface V1Squad {
  units?: Array<WordId | null>;
  tools?: Array<WordId | null>;
  frontTerrain?: WordId | null;
  backTerrain?: WordId | null;
  ward?: WordId | null;
}

type AnySave = Partial<GameState> & {
  squad?: V1Squad;
  highestStageCleared?: number;
  /** Some v1 builds stored the tier override as `uiTier`. */
  uiTier?: UiTier | null;
};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const num = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
const numOrNull = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const clampMilestone = (value: unknown): Milestone => Math.max(0, Math.min(4, Math.floor(num(value, 0)))) as Milestone;
const tierOrNull = (value: unknown): UiTier | null => (value === 1 || value === 2 || value === 3 ? value : null);

/** Keeps every readable word's progress (star tier, level, FSRS card, counters) and drops anything malformed. */
function cleanWords(raw: unknown): Partial<Record<WordId, WordProgress>> {
  if (!isObject(raw)) return {};
  const out: Partial<Record<WordId, WordProgress>> = {};
  for (const id of WORD_IDS) {
    const p = raw[id];
    if (!isObject(p) || !isObject(p.fsrsCard)) continue;
    const star = p.starTier === 2 || p.starTier === 3 ? p.starTier : 1;
    out[id] = {
      starTier: star,
      level: Math.max(1, Math.min(5, Math.floor(num(p.level, 1)))),
      fsrsCard: p.fsrsCard as unknown as WordProgress["fsrsCard"],
      cleanReviews: num(p.cleanReviews, 0),
      clean2StarPhraseFills: num(p.clean2StarPhraseFills, 0),
      unlockedAt: num(p.unlockedAt, 0),
      source: p.source === "placement" || p.source === "craft" ? p.source : "lesson",
    };
  }
  return out;
}

/** Charms kept only if they are real, unlocked, of an open kind, and fit the open slots. */
function cleanCharms(ids: readonly unknown[], words: GameState["unlockedWords"], milestone: Milestone): WordId[] {
  const valid = [...new Set(ids)].filter((id): id is WordId => {
    const charm = CHARMS.find((c) => c.wordId === id);
    return charm !== undefined && words[charm.wordId] !== undefined && isCharmKindUnlocked(charm.kind, milestone);
  });
  return valid.slice(0, charmSlotCount(milestone));
}

/**
 * Schema v1 (3×2 auto-battler) → v2 (Word-Forge Vaults). Preserves `unlockedWords` (star tier, level,
 * FSRS card), `completedLessonIds`, `ink`, `lastInkClaimAt`, `boostExpiresAt`, `milestone`, the UI
 * tier override and `soundEnabled`; `highestStageCleared` becomes `highestVaultCleared`, and the old
 * board's Places / Ward / Tools become Workbench Charms (respecting charm gating). Never throws:
 * anything unreadable falls back to a fresh state, so an old browser save can't crash boot.
 */
export function migrateV1ToV2(persisted: unknown): GameState {
  if (!isObject(persisted)) return createInitialState();
  const old = persisted as AnySave;
  const squad: V1Squad = isObject(old.squad) ? old.squad : {};
  const board = [squad.frontTerrain, squad.backTerrain, squad.ward, ...(Array.isArray(squad.tools) ? squad.tools : [])].filter(Boolean);
  return normalizeState({
    ...old,
    uiTierOverride: tierOrNull(old.uiTierOverride ?? old.uiTier),
    highestVaultCleared: num(old.highestStageCleared, 0),
    charms: board as WordId[],
  });
}

/**
 * Normalizes any v2-shaped save on load: fills missing fields, maps lesson IDs saved under an older
 * lesson map (`curriculumVersion` absent = pre-v0.1.7 Chapter 1) onto the current one, drops unknown
 * words, and trims charms to the open slots. Keys the app no longer uses (e.g. the v0.1.7
 * `hasSeenIntro` flag, retired with the intro in v0.1.8) are dropped. Idempotent (the result always carries the current `curriculumVersion`).
 */
export function normalizeState(raw: unknown): GameState {
  const base = createInitialState();
  if (!isObject(raw)) return base;
  const s = raw as AnySave;
  const milestone = clampMilestone(s.milestone);
  const unlockedWords = cleanWords(s.unlockedWords);
  const savedLessons = Array.isArray(s.completedLessonIds) ? (s.completedLessonIds as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const completedLessonIds = normalizeLessonIds(savedLessons, num(s.curriculumVersion, 1));
  return {
    milestone,
    uiTierOverride: tierOrNull(s.uiTierOverride),
    unlockedWords,
    completedLessonIds,
    placementPassed: s.placementPassed === true,
    ink: Math.max(0, num(s.ink, 0)),
    lastInkClaimAt: numOrNull(s.lastInkClaimAt),
    boostExpiresAt: numOrNull(s.boostExpiresAt),
    charms: cleanCharms(Array.isArray(s.charms) ? s.charms : [], unlockedWords, milestone),
    highestVaultCleared: Math.max(0, Math.min(10, Math.floor(num(s.highestVaultCleared, 0)))),
    soundEnabled: s.soundEnabled !== false,
    devClockOffsetMs: num(s.devClockOffsetMs, 0),
    autoPlayDrills: s.autoPlayDrills === true,
    mastery: masteryOf((raw as { mastery?: unknown }).mastery, completedLessonIds, unlockedWords),
    // Only finished stories (a save from before this field has none).
    unassistedStoryIds: Array.isArray(s.unassistedStoryIds)
      ? completedLessonIds.filter((id) => (s.unassistedStoryIds as unknown[]).includes(id) && LESSONS_BY_ID[id].kind === "passage")
      : [],
    curriculumVersion: CURRICULUM_VERSION,
  };
}

/**
 * The save's Root Mastery block, normalized. A save from before Root Mastery (no block at all) is seeded from its
 * completed lessons, dated by each root's most recent review, so the learner keeps the tiers they earned.
 */
function masteryOf(raw: unknown, completedLessonIds: readonly LessonId[], words: GameState["unlockedWords"]): MasteryState {
  if (raw !== undefined) return normalizeMastery(raw);
  const lastSeenAt = (rootId: RootId) => {
    const times = (Object.keys(words) as WordId[])
      .filter((id) => WORDS[id].rootId === rootId)
      .map((id) => words[id]!.fsrsCard.last_review ?? words[id]!.unlockedAt);
    return times.length > 0 ? Math.max(...times) : null;
  };
  return seedMasteryFromLessons(completedLessonIds, lastSeenAt);
}

/** zustand `migrate`: v1 → v2, and any v2 save normalized. */
export function migratePersisted(persisted: unknown, version: number): GameState {
  return version < SCHEMA_VERSION ? migrateV1ToV2(persisted) : normalizeState(persisted);
}
