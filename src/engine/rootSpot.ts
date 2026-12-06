/**
 * Root Spotter selection rules (SPEC §5), pure and index-based. Every pick, hint and check works on
 * base-letter cluster indices, never on letter equality, so a word with a repeated letter (the two `م` of
 * `مَعْلُوم`: the pattern prefix `مَـ` first, the root letter last) is graded by position. Zero React, zero timers.
 */

export interface RootSpotState {
  /** Cluster indices the learner tapped, in tap order. */
  picked: readonly number[];
  /** Cluster indices placed by Hint (always root letters). */
  hinted: readonly number[];
}

/** Everything selected (picks and hints), each index once. */
export function rootSpotSelected(state: RootSpotState): number[] {
  return [...new Set([...state.picked, ...state.hinted])];
}

/**
 * Tap cluster `index`: deselect it if picked, else select it while the tray (picks + hints) has room for
 * `size` letters. A hinted letter can't be toggled.
 */
export function rootSpotToggle(state: RootSpotState, index: number, size: number): RootSpotState {
  if (state.hinted.includes(index)) return state;
  if (state.picked.includes(index)) return { ...state, picked: state.picked.filter((x) => x !== index) };
  if (state.picked.length + state.hinted.length >= size) return state;
  return { ...state, picked: [...state.picked, index] };
}

/**
 * Hint: place the next root letter not yet selected. A full tray makes room first by dropping the latest
 * wrong pick (a non-root index), so the tray never holds more than `size` letters and Check stays reachable.
 */
export function rootSpotHint(state: RootSpotState, rootIdx: readonly number[], size: number): RootSpotState {
  const next = rootIdx.find((i) => !state.hinted.includes(i) && !state.picked.includes(i));
  if (next === undefined) return state;
  let picked = [...state.picked];
  while (picked.length + state.hinted.length + 1 > size && picked.length > 0) {
    const drop = [...picked].reverse().find((x) => !rootIdx.includes(x)) ?? picked[picked.length - 1];
    picked = picked.filter((x) => x !== drop);
  }
  return { picked, hinted: [...state.hinted, next] };
}

/** Ready to check once `size` letters are selected; right only if they are exactly the root's indices. */
export function rootSpotResult(state: RootSpotState, rootIdx: readonly number[], size: number): { ready: boolean; correct: boolean } {
  const selected = rootSpotSelected(state);
  const ready = selected.length === size;
  return { ready, correct: ready && rootIdx.every((i) => selected.includes(i)) };
}
