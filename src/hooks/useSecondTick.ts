"use client";

import { useSyncExternalStore } from "react";
import { useBadraStore } from "@/store/useBadraStore";

/**
 * A one-second clock for live countdowns (the 2× Root Mastery Boost pill), UI only: engines get `now` as an
 * argument. It ticks only while a countdown is mounted, and returns null during server render and hydration so
 * time-dependent UI never mismatches. Includes the dev clock offset.
 */
const TICK_MS = 1000;
let current = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === null) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => current || (current = Date.now());
const getServerSnapshot = () => null;

export function useSecondTick(): number | null {
  const wall = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const offset = useBadraStore((s) => s.devClockOffsetMs);
  return wall === null ? null : wall + offset;
}
