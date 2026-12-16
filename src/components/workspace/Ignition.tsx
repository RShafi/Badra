"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { EclipseArmillary, MagnitudeNode, Reticle } from "@/components/observatory/Celestial";
import { EASE_SETTLE, IGNITION } from "@/lib/motion";
import { useTransitionStore, type Ignition } from "@/lib/transitionStore";

/**
 * Post-Lesson Constellation Ignition: the drawings that play once on the Journey after a learner finishes a
 * lesson and comes back. Every piece is decorative, animates only transform, opacity or path length, and is
 * swapped back for the plain drawing when the store clears the ignition. Under reduced motion the ignition
 * never starts, so none of this renders.
 */

/** The ignition playing right now (null almost always). */
export function useIgnition(): Ignition | null {
  return useTransitionStore((s) => s.igniting);
}

/** Scales an SVG piece around its own center. */
const AROUND_CENTER = { transformBox: "fill-box", transformOrigin: "center" } as const;

/**
 * A standard lesson igniting: the alabaster reticle fades as a gold magnitude star springs in (0.85 → 1.18 → 1)
 * and a gold halo ring spreads once (0.8 → 1.8, opacity 0.7 → 0).
 */
export function IgniteStar({ x, y, r = 30, k = 1 }: { x: number; y: number; r?: number; k?: number }) {
  const at = { delay: IGNITION.delay, duration: IGNITION.halo };
  return (
    <g aria-hidden data-qa="ignite-star">
      <motion.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: IGNITION.delay, duration: 0.24 }}>
        <Reticle x={x} y={y} r={r} />
      </motion.g>
      <motion.circle
        cx={x}
        cy={y}
        r={13 * k}
        fill="none"
        stroke="var(--gold)"
        strokeWidth={1.4}
        style={AROUND_CENTER}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1.8, opacity: [0.7, 0] }}
        transition={{ ...at, ease: "easeOut" }}
        data-qa="ignite-halo"
      />
      <motion.g
        style={AROUND_CENTER}
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: [0.85, 1.18, 1], opacity: 1 }}
        transition={{ ...at, ease: EASE_SETTLE, opacity: { delay: IGNITION.delay, duration: 0.16 } }}
      >
        <MagnitudeNode x={x} y={y} k={k} />
      </motion.g>
    </g>
  );
}

/**
 * A chapter capstone igniting: the open Eclipse Armillary crossfades into its full brushed-gold state while a
 * thin gold corona sweeps once around it from the top.
 */
export function IgniteArmillary({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  const fade = { delay: IGNITION.delay, duration: 0.4 };
  const sweep = IGNITION.halo + 0.2;
  return (
    <g aria-hidden data-qa="ignite-armillary">
      <motion.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={fade}>
        <EclipseArmillary x={x} y={y} k={k} state="open" />
      </motion.g>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
        <EclipseArmillary x={x} y={y} k={k} state="done" />
      </motion.g>
      <motion.circle
        cx={x}
        cy={y}
        r={17 * k}
        fill="none"
        stroke="var(--gold)"
        strokeWidth={1.6}
        strokeLinecap="round"
        transform={`rotate(-90 ${x} ${y})`}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: [0.9, 0.9, 0] }}
        transition={{ delay: IGNITION.delay, duration: sweep, ease: EASE_SETTLE, opacity: { delay: IGNITION.delay, duration: sweep, times: [0, 0.7, 1] } }}
        data-qa="ignite-corona"
      />
    </g>
  );
}

/** The node up next softly breathing into focus once the gold leg has drawn on toward it. */
export function FocusIn({ children }: { children: ReactNode }) {
  return (
    <motion.g
      style={AROUND_CENTER}
      initial={{ opacity: 0.35, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: IGNITION.focusDelay, duration: IGNITION.focus, ease: EASE_SETTLE }}
      data-qa="ignite-focus"
    >
      {children}
    </motion.g>
  );
}

/** How a leg drawing on is timed: after the halo, overlapping it by 120ms, easing out over 550ms. */
export const DRAW_ON = {
  initial: { pathLength: 0 },
  animate: { pathLength: 1 },
  transition: { delay: IGNITION.drawDelay, duration: IGNITION.draw, ease: "easeOut" },
} as const;
