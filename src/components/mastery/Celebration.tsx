"use client";

import { motion, useReducedMotion } from "framer-motion";
import { EclipseArmillary } from "@/components/observatory/Celestial";
import { MASTERY } from "@/engine/rootMastery";
import { useBoostRemaining } from "./BoostPill";

/** The ignition spring every celebration emblem shares. */
export const IGNITION = { type: "spring", stiffness: 340, damping: 26 } as const;

/**
 * The emblem that opens a wrap-up, lit once (never looping, never with sound):
 * - `lesson`: a gold magnitude star with one expanding ring pulse and a glint;
 * - `capstone`: the Eclipse Armillary, muted, then swept gold by a corona;
 * - `warmup`: the emerald `2×` orbital ring drawing itself closed around the live boost.
 * Under reduced motion it appears in its final, lit state.
 */
export function CelebrationEmblem({ kind }: { kind: "lesson" | "capstone" | "warmup" }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="relative mx-auto flex h-[104px] w-[104px] items-center justify-center text-gold"
      initial={reduced ? false : { scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={IGNITION}
      aria-hidden
      data-qa="celebration-emblem"
      data-kind={kind}
    >
      {kind === "lesson" ? <StarIgnition reduced={Boolean(reduced)} /> : kind === "capstone" ? <ArmillaryIgnition reduced={Boolean(reduced)} /> : <BoostIgnition reduced={Boolean(reduced)} />}
    </motion.div>
  );
}

/** A tapered horizontal glint across the emblem (decorative). */
function Glint({ reduced, color = "var(--gold)", delay = 0.25 }: { reduced: boolean; color?: string; delay?: number }) {
  return (
    <motion.path
      d="M-30,0 L0,-1.1 L30,0 L0,1.1Z"
      fill={color}
      initial={reduced ? false : { scaleX: 0, opacity: 0 }}
      animate={{ scaleX: 1, opacity: 0.55 }}
      transition={{ duration: 0.5, ease: "easeOut", delay }}
    />
  );
}

function StarIgnition({ reduced }: { reduced: boolean }) {
  return (
    <svg viewBox="-52 -52 104 104" width="104" height="104" className="overflow-visible">
      {/* One pulse that spreads and fades. */}
      {reduced ? null : (
        <motion.circle
          r="16"
          fill="none"
          stroke="var(--gold)"
          strokeWidth="1.2"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 3, opacity: 0 }}
          transition={{ duration: 1.1, ease: "easeOut", delay: 0.15 }}
        />
      )}
      <circle r="26" fill="var(--bg)" stroke="var(--gold)" strokeOpacity=".5" />
      <motion.circle r="17" fill="var(--gold)" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 0.16 }} transition={{ duration: 0.6 }} />
      <Glint reduced={reduced} />
      <motion.circle r="9" fill="var(--gold)" initial={reduced ? false : { scale: 0.2 }} animate={{ scale: 1 }} transition={IGNITION} />
    </svg>
  );
}

function ArmillaryIgnition({ reduced }: { reduced: boolean }) {
  const c = 2 * Math.PI * 34;
  return (
    <svg viewBox="-52 -52 104 104" width="104" height="104" className="overflow-visible">
      {/* The corona: a gold arc that sweeps once around the armillary. */}
      <motion.circle
        r="34"
        fill="none"
        stroke="var(--gold)"
        strokeOpacity=".55"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={reduced ? false : { strokeDashoffset: c }}
        animate={{ strokeDashoffset: 0 }}
        transition={{ duration: 0.9, ease: "easeOut", delay: 0.15 }}
        transform="rotate(-90)"
      />
      <g transform="scale(1.9)">
        {/* Muted first, then lit gold as the corona closes. */}
        <motion.g initial={reduced ? false : { opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.4, delay: 0.75 }}>
          <EclipseArmillary x={0} y={0} state="open" />
        </motion.g>
        <motion.g initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.75 }}>
          <EclipseArmillary x={0} y={0} state="done" />
        </motion.g>
      </g>
    </svg>
  );
}

function BoostIgnition({ reduced }: { reduced: boolean }) {
  const remaining = useBoostRemaining();
  const share = remaining === null ? 1 : Math.max(0, Math.min(1, remaining / MASTERY.boostDurationMs));
  const r = 40;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="-52 -52 104 104" width="104" height="104" className="overflow-visible">
      <circle r={r} fill="var(--bg)" stroke="var(--line)" strokeWidth="3" />
      <motion.circle
        r={r}
        fill="none"
        stroke="var(--em)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={reduced ? false : { strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - share) }}
        transition={{ duration: 0.9, ease: "easeOut", delay: 0.1 }}
        transform="rotate(-90)"
      />
      <text y="1" dy=".35em" textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--em)">
        2×
      </text>
    </svg>
  );
}
