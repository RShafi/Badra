"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * The lesson runner's centered bottom bar (Back on the left, the step's primary button on the right).
 * `null` slot inside the runner = the bar hasn't mounted yet; outside the runner there is no context.
 */
const FooterSlotContext = createContext<{ slot: HTMLElement | null } | undefined>(undefined);

export function LessonFooterSlotProvider({ slot, children }: { slot: HTMLElement | null; children: ReactNode }) {
  return <FooterSlotContext.Provider value={{ slot }}>{children}</FooterSlotContext.Provider>;
}

/**
 * A step's primary action (Check / Continue / Next sentence). Inside a lesson it is portaled into the
 * centered footer bar so it always sits in the same place on phone and desktop; anywhere else (Quick
 * Review, Mastery Test, modals) it renders inline where it is written.
 */
export function FooterAction({ children }: { children: ReactNode }) {
  const ctx = useContext(FooterSlotContext);
  if (!ctx) return <>{children}</>;
  if (!ctx.slot) return null;
  return createPortal(children, ctx.slot);
}
