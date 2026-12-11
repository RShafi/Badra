"use client";

import { motion } from "framer-motion";
import { MASTERY } from "@/engine/rootMastery";
import { cn } from "@/lib/cn";
import { SPRING, STAGGER_S } from "@/lib/motion";

/**
 * A root's mastery ring (SPEC §13): the gold arc fills with the root's points toward 3★, and the star tier sits
 * centered inside it. `index` staggers the fill when several rings appear together (60ms apart).
 */
export function RootRing({
  points,
  tier,
  size = 44,
  index = 0,
  className,
}: {
  points: number;
  tier: number;
  size?: number;
  index?: number;
  className?: string;
}) {
  const stroke = size >= 56 ? 3 : 2.5;
  const r = (size - stroke) / 2 - 0.5;
  const c = 2 * Math.PI * r;
  const fraction = Math.max(0, Math.min(1, points / MASTERY.maxPoints));
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }} aria-hidden data-qa="root-ring">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--gold)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - fraction) }}
          transition={{ ...SPRING, delay: index * STAGGER_S }}
        />
      </svg>
      <span className={cn("relative font-extrabold text-gold-sm tabular-nums", size > 46 ? "text-[13px]" : "text-[12px]")}>{tier}★</span>
    </span>
  );
}
