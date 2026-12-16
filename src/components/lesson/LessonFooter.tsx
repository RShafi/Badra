"use client";

import { motion } from "framer-motion";
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";
import { useStepPresent } from "./StepPresence";

/**
 * The lesson runner's slots: the bottom dock's primary button (Back on the left, the step's primary button on
 * the right), the dock's feedback sheet (it slides up above the buttons) and the top bar's tool spot (the Root
 * lens). A `null` slot inside the runner = it hasn't mounted yet; outside the runner there is no context.
 */
type Slots = { slot: HTMLElement | null; feedback?: HTMLElement | null; header?: HTMLElement | null };

const FooterSlotContext = createContext<Slots | undefined>(undefined);

export function LessonFooterSlotProvider({
  slot,
  feedback = null,
  header = null,
  children,
}: {
  slot: HTMLElement | null;
  feedback?: HTMLElement | null;
  header?: HTMLElement | null;
  children: ReactNode;
}) {
  return <FooterSlotContext.Provider value={{ slot, feedback, header }}>{children}</FooterSlotContext.Provider>;
}

/**
 * A step's primary action (Check / Continue / Next sentence). Inside a lesson it is portaled into the
 * centered footer bar so it always sits in the same place on phone and desktop; anywhere else (Quick
 * Review, Mastery Test, modals) it renders inline where it is written.
 */
export function FooterAction({ children }: { children: ReactNode }) {
  const ctx = useContext(FooterSlotContext);
  const present = useStepPresent();
  if (!ctx) return <>{children}</>;
  if (!ctx.slot || !present) return null;
  return createPortal(children, ctx.slot);
}

/** A step's tool for the lesson's top bar (the Root lens pill). Outside a lesson it renders where it is written. */
export function HeaderAction({ children }: { children: ReactNode }) {
  const ctx = useContext(FooterSlotContext);
  const present = useStepPresent();
  if (!ctx) return <>{children}</>;
  if (!ctx.header || !present) return null;
  return createPortal(children, ctx.header);
}

/**
 * The answer box after Check. Inside a lesson it slides up as a sheet inside the bottom dock, above the buttons,
 * so the Arabic on the stage never jumps; anywhere else (the warm-up, a Mastery Test) it sits inline. Its copy
 * always renders through `CopyText` (glossary terms and word popovers included).
 */
export function FooterFeedback({ correct, children, className }: { correct: boolean; children: ReactNode; className?: string }) {
  const ctx = useContext(FooterSlotContext);
  const present = useStepPresent();
  const card = (
    <div
      aria-live="polite"
      data-qa="feedback-sheet"
      data-correct={correct ? "1" : "0"}
      className={cn(
        "flex flex-col gap-1 rounded-2xl border bg-raise px-4 py-3 text-[15px] shadow-[var(--spec)]",
        // A right answer reads in neutral ink (emerald is kept for pattern letters and the 2× boost).
        correct ? "border-line2 text-ink" : "border-[color-mix(in_srgb,var(--error)_45%,var(--line))] text-error-lip",
        className,
      )}
    >
      {children}
    </div>
  );
  if (!ctx) return card;
  if (!ctx.feedback || !present) return null;
  return createPortal(
    <motion.div initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING} className="pb-3 [&>div]:shadow-raised">
      {card}
    </motion.div>,
    ctx.feedback,
  );
}
