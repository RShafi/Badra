"use client";

import { useSyncExternalStore } from "react";
import { useBadraStore } from "@/store/useBadraStore";

/**
 * Shared wall clock (UI only — engines receive `now` as an argument). Ticks every 15s.
 * Returns null during server render and hydration so time-dependent UI never mismatches.
 */
const TICK_MS = 15_000;
let current = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

let unsubscribeStore: (() => void) | null = null;

function tick() {
  current = Date.now();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === null) {
    current = Date.now();
    timer = setInterval(tick, TICK_MS);
    // Any store action (claim, dev clock jump, lesson) re-reads the clock, so what the UI shows
    // always matches what the next action would compute.
    unsubscribeStore = useBadraStore.subscribe(tick);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
      unsubscribeStore?.();
      unsubscribeStore = null;
    }
  };
}

const getSnapshot = () => current || (current = Date.now());
const getServerSnapshot = () => null;

/** Current time including the `?dev=1` clock offset, or null before mount. */
export function useNow(): number | null {
  const wall = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const offset = useBadraStore((s) => s.devClockOffsetMs);
  return wall === null ? null : wall + offset;
}
