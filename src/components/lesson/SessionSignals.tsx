"use client";

import { createContext, useContext } from "react";

/**
 * Quiet, in-flow signals a session tallies for its end-of-session Root Mastery breakdown (SPEC §13): Root lens
 * taps and hints shown (a light story check's miss). Nothing here shows during the steps, and nothing is a
 * penalty: they only decide whether the wrap-up may say "Clean run · no hints used". Outside a lesson or a
 * warm-up the default does nothing.
 */
export interface SessionSignals {
  /** The Root lens was turned on. */
  rootLens(): void;
  /** A hint was shown (e.g. after a missed story check). */
  hint(): void;
}

const NOOP: SessionSignals = { rootLens: () => {}, hint: () => {} };

export const SessionSignalsContext = createContext<SessionSignals>(NOOP);

export const useSessionSignals = () => useContext(SessionSignalsContext);
