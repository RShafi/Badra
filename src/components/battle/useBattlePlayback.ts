"use client";

import { useEffect, useReducer, useRef } from "react";
import { wordAudioKey } from "@/data/audioManifest";
import type { WordId } from "@/data/types";
import { TICK_MS, type BattleEvent, type BattleResult, type Side } from "@/engine/battleSim";
import { playBattleAudio, stopAudio } from "@/lib/audio";

export type FighterKey = `${Side}:${number}`;
export const fighterKey = (side: Side, slot: number): FighterKey => `${side}:${slot}`;

export interface Floater {
  id: number;
  tick: number;
  key: FighterKey;
  text: string;
  tone: "damage" | "crit" | "heal" | "shield" | "resonance";
}

export interface PlaybackState {
  /** The result this state belongs to (guards against reading a previous battle's `finished`). */
  source: BattleResult | null;
  tick: number;
  hp: Partial<Record<FighterKey, number>>;
  shield: Partial<Record<FighterKey, number>>;
  ko: FighterKey[];
  floaters: Floater[];
  /** Fighters currently flashing gold (Root Resonance) or striking. */
  flashing: FighterKey[];
  striking: FighterKey[];
  exposedUntil: number;
  sealActive: boolean;
  finished: boolean;
}

type Action = { type: "reset"; result: BattleResult } | { type: "tick"; tick: number; events: BattleEvent[] } | { type: "finish"; result: BattleResult };

/** Floaters live for this many ticks (≈1s at 1×). */
const FLOATER_TICKS = 4;

function initial(result: BattleResult | null): PlaybackState {
  const hp: PlaybackState["hp"] = {};
  for (const c of result?.roster ?? []) hp[fighterKey(c.side, c.slot)] = c.maxHp;
  return { source: result, tick: 0, hp, shield: {}, ko: [], floaters: [], flashing: [], striking: [], exposedUntil: -1, sealActive: result?.sealActive ?? false, finished: false };
}

function apply(state: PlaybackState, tick: number, events: BattleEvent[]): PlaybackState {
  const next: PlaybackState = {
    ...state,
    tick,
    hp: { ...state.hp },
    shield: { ...state.shield },
    ko: [...state.ko],
    floaters: state.floaters.filter((f) => tick - f.tick < FLOATER_TICKS),
    flashing: [],
    striking: [],
  };
  let seq = state.floaters.reduce((m, f) => Math.max(m, f.id), tick * 1000);
  const float = (key: FighterKey, text: string, tone: Floater["tone"]) => next.floaters.push({ id: ++seq, tick, key, text, tone });
  const players = Object.keys(next.hp).filter((k) => k.startsWith("player")) as FighterKey[];
  for (const e of events) {
    switch (e.type) {
      case "attack": {
        const key = fighterKey(e.side === "player" ? "enemy" : "player", e.to);
        next.hp[key] = e.targetHp;
        if (e.absorbed) next.shield[key] = Math.max(0, (next.shield[key] ?? 0) - e.absorbed);
        next.striking.push(fighterKey(e.side, e.from));
        float(key, `−${e.damage}${e.crit ? "!" : ""}`, e.crit ? "crit" : "damage");
        break;
      }
      case "heal": {
        const key = fighterKey("player", e.to);
        next.hp[key] = e.targetHp;
        float(key, `+${e.amount}`, "heal");
        break;
      }
      case "resonance": {
        const key = fighterKey("player", e.slot);
        next.flashing.push(key);
        float(key, "Resonance", "resonance");
        break;
      }
      case "ward_trigger":
        if (e.effect === "shield") {
          for (const k of players) {
            if (next.ko.includes(k)) continue;
            next.shield[k] = (next.shield[k] ?? 0) + e.amount;
            float(k, `+${e.amount} shield`, "shield");
          }
        } else {
          next.exposedUntil = e.untilTick;
        }
        break;
      case "unit_ko":
        next.ko.push(fighterKey(e.side, e.slot));
        break;
      case "seal":
        next.sealActive = e.active;
        break;
      default:
        break;
    }
  }
  return next;
}

function reducer(state: PlaybackState, action: Action): PlaybackState {
  switch (action.type) {
    case "reset":
      return initial(action.result);
    case "tick":
      return apply(state, action.tick, action.events);
    case "finish": {
      // Skip: jump straight to the final state.
      let s = initial(action.result);
      const byTick = groupByTick(action.result.events);
      for (const [tick, evs] of byTick) s = apply(s, tick, evs);
      return { ...s, floaters: [], flashing: [], striking: [], finished: true };
    }
  }
}

function groupByTick(events: readonly BattleEvent[]): Map<number, BattleEvent[]> {
  const m = new Map<number, BattleEvent[]>();
  for (const e of events) m.set(e.tick, [...(m.get(e.tick) ?? []), e]);
  return m;
}

/**
 * Replays a precomputed BattleResult at 250ms per tick (÷ speed). UI-only timers — the engine stays pure.
 * Battle audio fires only on Boss Lock-Break and Root Resonance, throttled by playBattleAudio().
 */
export function useBattlePlayback(
  result: BattleResult | null,
  speed: 1 | 2,
  audio: { resonanceWord: (slot: number) => WordId | undefined; sealWord?: WordId },
) {
  const [state, dispatch] = useReducer(reducer, null, () => initial(null));
  const speedRef = useRef(speed);
  const audioRef = useRef(audio);
  useEffect(() => {
    speedRef.current = speed;
    audioRef.current = audio;
  });

  const stopRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!result) return;
    dispatch({ type: "reset", result });
    const byTick = groupByTick(result.events);
    let tick = 0;
    let timer: number | undefined;
    let done = false;
    const stop = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    // Tab-visibility safety: pause while hidden (no throttled / frozen timers, no stray audio), resume
    // from the same tick when visible again.
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        stop();
        stopAudio();
      } else if (!done && timer === undefined) {
        timer = window.setTimeout(step, TICK_MS / speedRef.current);
      }
    };
    stopRef.current = () => {
      done = true;
      stop();
    };
    const step = () => {
      const events = byTick.get(tick) ?? [];
      dispatch({ type: "tick", tick, events });
      for (const e of events) {
        if (e.type === "resonance") {
          const word = audioRef.current.resonanceWord(e.slot);
          if (word) playBattleAudio(wordAudioKey(word));
        }
        if (e.type === "seal" && !e.active && audioRef.current.sealWord) playBattleAudio(wordAudioKey(audioRef.current.sealWord));
      }
      timer = undefined;
      if (tick >= result.ticks) {
        done = true;
        dispatch({ type: "finish", result });
        return;
      }
      tick += 1;
      if (document.visibilityState === "hidden") return; // resumed by onVisibility
      timer = window.setTimeout(step, TICK_MS / speedRef.current);
    };
    document.addEventListener("visibilitychange", onVisibility);
    timer = window.setTimeout(step, 300);
    return () => {
      done = true;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [result]);

  const skip = () => {
    if (!result) return;
    stopRef.current();
    dispatch({ type: "finish", result });
  };

  return { state, skip };
}
