"use client";

import { createContext, useContext } from "react";

/**
 * False inside a lesson step that is gliding out (Tight Directional Glide). An outgoing step stays on screen for
 * ~140ms as a ghost: it must not put its Check / Continue in the dock, show its feedback sheet or Root lens, or
 * hear keyboard shortcuts, so the dock never doubles up and nothing can act on the step that replaced it.
 * Everywhere else (outside the lesson runner too) it is true.
 */
export const StepPresenceContext = createContext(true);

export function useStepPresent(): boolean {
  return useContext(StepPresenceContext);
}
