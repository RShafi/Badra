"use client";

import { motion } from "framer-motion";
import { EASE_SETTLE, ROUTE_MS } from "@/lib/motion";
import { useTransitionStore } from "@/lib/transitionStore";

/** The armillary's orbit is 48px wide: the ring starts there. */
const RING = 48;

/**
 * App-level transition layer: the Eclipse Reveal's brushed-gold ring, spreading once from the capstone the
 * learner tapped (scale 1 → 1.9, opacity .65 → 0) while the story glides in. It sits above every route so the
 * route change doesn't cut it short, never takes a pointer event, and removes itself when it ends (with a
 * timer as a safety net in the store). Nothing is rendered while no pulse runs.
 */
export function TransitionLayer() {
  const pulse = useTransitionStore((s) => s.pulse);
  const clearPulse = useTransitionStore((s) => s.clearPulse);
  if (!pulse) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" data-qa="transition-layer">
      <motion.span
        key={pulse.key}
        className="absolute rounded-full border-[1.5px] border-gold"
        style={{ left: pulse.x - RING / 2, top: pulse.y - RING / 2, width: RING, height: RING }}
        initial={{ scale: 1, opacity: 0.65 }}
        animate={{ scale: 1.9, opacity: 0 }}
        transition={{ duration: ROUTE_MS.capstonePulse / 1000, ease: EASE_SETTLE }}
        onAnimationComplete={() => clearPulse(pulse.key)}
        data-qa="capstone-pulse"
      >
        <span className="absolute inset-[5px] rounded-full border border-gold opacity-40" />
      </motion.span>
    </div>
  );
}
