/**
 * Local-first persistence (SPEC §1): `localStorage` key `badra-storage`, `schemaVersion: 2`
 * (v2 = Word-Forge Vaults; v1 saves migrate in the store),
 * behind an async repository interface so v0.2 can swap in Supabase sync without touching the store.
 */
import type { PersistStorage, StorageValue } from "zustand/middleware";
import type { GameState } from "@/engine/gameTypes";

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
