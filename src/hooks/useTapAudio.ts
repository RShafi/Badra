"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playAudio, stopAudio } from "@/lib/audio";
import { PHRASE_GAP_MS } from "@/lib/phrasePlayback";

/**
 * Tap-to-play clips for small sound chips: `play(id, keys)` plays the keys in order (index 0 first) through the
 * shared audio mutex and marks `id` as playing until the run ends, another chip takes over, or the chip unmounts.
 * Nothing ever plays on its own.
 */
export function useTapAudio() {
  const [playing, setPlaying] = useState<string | null>(null);
  const run = useRef(0);

  useEffect(
    () => () => {
      // Leaving the screen stops a run this hook started.
      if (run.current > 0) {
        run.current += 1;
        stopAudio();
      }
    },
    [],
  );

  const play = useCallback(async (id: string, keys: readonly string[]) => {
    const token = ++run.current;
    setPlaying(id);
    for (const [i, key] of keys.entries()) {
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, PHRASE_GAP_MS));
      if (token !== run.current) break;
      const outcome = await playAudio(key);
      if (token !== run.current || (outcome !== "ended" && outcome !== "unavailable")) break;
    }
    if (token === run.current) setPlaying(null);
  }, []);

  return { playing, play };
}
