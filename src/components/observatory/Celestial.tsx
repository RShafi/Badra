"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The Celestial Observatory's shared drawings: the sky behind every screen, the Badra mark, the appearance
 * icon, and the three journey node kinds (a finished lesson's gold magnitude node, the next lesson's breathing
 * reticle, a mini-passage's Eclipse Armillary). Every drawing is decorative (`aria-hidden`) and theme-driven
 * (CSS variables only), so dark and light share one shape.
 */

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * True when the device allows motion. Server-safe: the server and the hydrating client both read `false`
 * (a still drawing), and motion starts right after hydration, so SVG animations never cause a mismatch.
 */
export function useMotionAllowed(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => !window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** A small deterministic generator (Park–Miller), so the sky is identical on the server and the client. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

interface SkyStar {
  cx: number;
  cy: number;
  r: number;
  /** Resting opacity (also the still frame under reduced motion). */
  o: number;
  /** Twinkle period (4.5–9s) and a negative delay, so no two stars breathe together. */
  dur: number;
  delay: number;
}

function skyStars(w: number, h: number, seed: number): SkyStar[] {
  const rnd = seeded(seed);
  return Array.from({ length: 18 }, () => {
    const dur = +(4.5 + rnd() * 4.5).toFixed(2);
    return {
      cx: +(rnd() * w).toFixed(1),
      cy: +(rnd() * h * 0.9).toFixed(1),
      r: +(0.6 + rnd() * 0.3).toFixed(2),
      o: +(0.25 + rnd() * 0.2).toFixed(2),
      dur,
      delay: -+(rnd() * dur).toFixed(2),
    };
  });
}

interface SkyRing {
  cx: number;
  cy: number;
  r: number;
  /** One full turn, in seconds (150–180s), and which way. */
  turn: number;
  reverse?: boolean;
}

interface SkyField {
  w: number;
  h: number;
  rings: SkyRing[];
  stars: SkyStar[];
}

const WIDE: SkyField = {
  w: 1440,
  h: 900,
  rings: [
    { cx: 518, cy: 1170, r: 918, turn: 180 },
    { cx: 1397, cy: 36, r: 270, turn: 150, reverse: true },
  ],
  stars: skyStars(1440, 900, 7),
};
const NARROW: SkyField = {
  w: 390,
  h: 844,
  rings: [
    { cx: 58, cy: 861, r: 523, turn: 180 },
    { cx: 410, cy: 17, r: 203, turn: 150, reverse: true },
  ],
  stars: skyStars(390, 844, 11),
};

const pctOf = (n: number, of: number) => `${((n / of) * 100).toFixed(4)}%`;

/** Fine degree ticks just inside a ring: every 3°, longer every 15° and 45°, like an astrolabe's limb. */
function ringTicks(r: number): string {
  let d = "";
  for (let deg = 0; deg < 360; deg += 3) {
    const len = deg % 45 === 0 ? 20 : deg % 15 === 0 ? 12 : 6;
    const a = (deg * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    d += `M${(c * r).toFixed(1)},${(s * r).toFixed(1)}L${(c * (r - len)).toFixed(1)},${(s * (r - len)).toFixed(1)}`;
  }
  return d;
}

/**
 * One sky drawing in a box with the drawing's aspect ratio that always covers the screen (the HTML twin of
 * `preserveAspectRatio="xMidYMid slice"`). Rings and stars are separate HTML layers, so their drift and twinkle
 * run on the compositor (transform and opacity only) and never repaint the page.
 */
function SkyFieldLayer({ field, className }: { field: SkyField; className: string }) {
  const { w, h } = field;
  return (
    <div
      className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2", className)}
      style={{ width: `max(100vw, ${((w / h) * 100).toFixed(3)}vh)`, height: `max(100vh, ${((h / w) * 100).toFixed(3)}vw)` }}
    >
      {field.rings.map((ring, i) => (
        <div
          key={i}
          className="sky-drift absolute"
          style={{
            left: pctOf(ring.cx - ring.r, w),
            top: pctOf(ring.cy - ring.r, h),
            width: pctOf(ring.r * 2, w),
            height: pctOf(ring.r * 2, h),
            animationDuration: `${ring.turn}s`,
            animationDirection: ring.reverse ? "reverse" : undefined,
          }}
          data-qa="sky-ring"
        >
          <svg viewBox={`${-ring.r - 1} ${-ring.r - 1} ${ring.r * 2 + 2} ${ring.r * 2 + 2}`} className="h-full w-full overflow-visible">
            <g fill="none" stroke="var(--ink)" strokeWidth="1" style={{ strokeOpacity: "var(--arc-o)" }}>
              <circle r={ring.r} vectorEffect="non-scaling-stroke" />
              <path d={ringTicks(ring.r)} vectorEffect="non-scaling-stroke" />
            </g>
          </svg>
        </div>
      ))}
      <div className="absolute inset-0" style={{ opacity: "var(--pin-k)" }}>
        {field.stars.map((s, i) => (
          <i
            key={i}
            className="twinkle absolute block rounded-full bg-ink"
            style={{
              left: pctOf(s.cx, w),
              top: pctOf(s.cy, h),
              width: `${(s.r * 2).toFixed(2)}px`,
              height: `${(s.r * 2).toFixed(2)}px`,
              marginLeft: `${(-s.r).toFixed(2)}px`,
              marginTop: `${(-s.r).toFixed(2)}px`,
              opacity: s.o,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The fixed, full-bleed sky: two whisper astrolabe rings with fine degree ticks (`--arc-o`) that turn once every
 * 150–180s around their off-screen centres, and eighteen pinpoint stars that breathe out of step (0.18–0.52,
 * scaled down in light mode by `--pin-k`). Never interactive; perfectly still under reduced motion.
 */
export function SkyLayer() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" data-qa="sky">
      <SkyFieldLayer field={WIDE} className="hidden sm:block" />
      <SkyFieldLayer field={NARROW} className="sm:hidden" />
    </div>
  );
}

/** The Badra mark: a crescent holding a seed inside a faint ring, in the theme's ink. */
export function CrescentSeedMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden className={cn("shrink-0 text-ink", className)}>
      <circle cx="17" cy="17" r="16" fill="none" stroke="currentColor" strokeOpacity=".22" />
      <path d="M21.5 8.2a9.5 9.5 0 1 0 0 17.6 8 8 0 1 1 0-17.6z" fill="currentColor" />
      <circle cx="22.4" cy="17" r="1.9" fill="var(--gold)" />
    </svg>
  );
}

/** The appearance icon: half moon, half sun. */
export function CrescentSunIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      <circle cx="10" cy="10" r="4.6" />
      <path d="M10 5.4a4.6 4.6 0 0 0 0 9.2z" fill="currentColor" stroke="none" />
      <path d="M10 2.2v1.6M10 16.2v1.6M15.5 4.5l-1.1 1.1M15.5 15.5l-1.1-1.1M17.8 10h-1.6" />
    </svg>
  );
}

/** A finished lesson: a gold magnitude node (core r4.5, soft glow r8.5, a fine ring r13 over the sky). */
export function MagnitudeNode({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g aria-hidden>
      <circle cx={x} cy={y} r={13 * k} fill="var(--bg)" stroke="var(--gold)" strokeOpacity=".5" strokeWidth={k < 0.7 ? 0.8 : 1} />
      <circle cx={x} cy={y} r={8.5 * k} fill="var(--gold)" fillOpacity=".16" />
      <circle cx={x} cy={y} r={4.5 * k} fill="var(--gold)" />
    </g>
  );
}

/**
 * The next lesson: a two-ring reticle whose outer ring breathes, with a small gold satellite circling that ring
 * every 11s (the armillary bead's cousin). Both rest in place under reduced motion.
 */
export function Reticle({ x, y, r = 30 }: { x: number; y: number; r?: number }) {
  const a = (-50 * Math.PI) / 180;
  return (
    <g aria-hidden data-qa="reticle">
      <circle className="breathe" cx={x} cy={y} r={r} fill="none" stroke="var(--ink)" strokeOpacity=".34" />
      <circle cx={x} cy={y} r={Math.round(r * 0.56)} fill="var(--bg)" stroke="var(--ink)" strokeOpacity=".72" strokeWidth="1.2" />
      <circle cx={x} cy={y} r={r > 27 ? 4.5 : 4} fill="var(--ink)" />
      <g className="orbit" style={{ transformOrigin: `${x}px ${y}px` }} data-qa="reticle-orbit">
        <circle cx={+(x + r * Math.cos(a)).toFixed(2)} cy={+(y + r * Math.sin(a)).toFixed(2)} r={2.2} fill="var(--gold)" />
      </g>
    </g>
  );
}

/** A locked or future lesson: a quiet hollow dot. */
export function QuietNode({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g aria-hidden>
      <circle cx={x} cy={y} r={7 * k} fill="var(--bg)" stroke="var(--ink)" strokeOpacity=".34" strokeWidth="1.2" />
      <circle cx={x} cy={y} r={2 * k} fill="var(--ink)" fillOpacity=".45" />
    </g>
  );
}

/**
 * A mini-passage's Eclipse Armillary: a disc with a gold crescent on its rim, a tilted orbit (rx 24, ry 9,
 * rotated −24°) split into a dim back arc and a front arc, a gold bead gliding the orbit (still under reduced
 * motion) and a 38px tapered glint. Muted while locked, ink while open, gold once finished.
 */
export function EclipseArmillary({ x, y, k = 1, state = "open" }: { x: number; y: number; k?: number; state?: "locked" | "open" | "done" }) {
  const moving = useMotionAllowed();
  const lit = state === "done";
  const c = lit ? "var(--gold)" : "var(--ink)";
  const dim = state === "locked" ? 0.62 : 1;
  const R = 10 * k;
  const ex = 24 * k;
  const ey = 9 * k;
  const cr = 8.3 * k;
  const pt = (a: number) => `${(x + Math.cos((a * Math.PI) / 180) * cr).toFixed(2)},${(y + Math.sin((a * Math.PI) / 180) * cr).toFixed(2)}`;
  const crescent = `M${pt(-112)} A${cr} ${cr} 0 0 1 ${pt(18)}`;
  const orbit = `M${-ex},0 A${ex} ${ey} 0 1 1 ${ex},0 A${ex} ${ey} 0 1 1 ${-ex},0`;
  return (
    <g aria-hidden opacity={dim} data-qa="armillary" data-state={state}>
      <path d={`M${x - 19 * k},${y} L${x},${y - 0.7 * k} L${x + 19 * k},${y} L${x},${y + 0.7 * k}Z`} fill={c} fillOpacity={lit ? 0.5 : 0.32} />
      <g transform={`translate(${x} ${y}) rotate(-24)`}>
        <path d={`M${-ex},0 A${ex} ${ey} 0 0 1 ${ex},0`} fill="none" stroke={c} strokeOpacity={lit ? 0.4 : 0.22} strokeWidth="1" />
      </g>
      <circle cx={x} cy={y} r={R} fill="var(--bg)" stroke={c} strokeOpacity={lit ? 0.95 : 0.7} strokeWidth="1.2" />
      <path d={crescent} fill="none" stroke="var(--gold)" strokeOpacity={state === "locked" ? 0.12 : 0.22} strokeWidth={4.2 * k} strokeLinecap="round" />
      <path d={crescent} fill="none" stroke="var(--gold)" strokeOpacity={state === "locked" ? 0.55 : 1} strokeWidth={1.7 * k} strokeLinecap="round" />
      <g transform={`translate(${x} ${y}) rotate(-24)`}>
        <path d={`M${ex},0 A${ex} ${ey} 0 0 1 ${-ex},0`} fill="none" stroke={c} strokeOpacity={lit ? 0.9 : 0.62} strokeWidth="1.2" />
        {moving ? (
          <circle r={2.4 * k} fill="var(--gold)">
            <animateMotion dur="9s" repeatCount="indefinite" path={orbit} />
            <animate attributeName="opacity" dur="9s" repeatCount="indefinite" values=".3;.3;1;1;.3" keyTimes="0;.46;.54;.96;1" />
          </circle>
        ) : (
          <circle cx={(ex * Math.cos(0.6)).toFixed(2)} cy={(ey * Math.sin(0.6)).toFixed(2)} r={2.4 * k} fill="var(--gold)" />
        )}
      </g>
    </g>
  );
}

/** A standalone armillary (e.g. the story card's emblem or the capstone celebration). */
export function ArmillaryBadge({ size = 56, state = "open", className }: { size?: number; state?: "locked" | "open" | "done"; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="-30 -30 60 60" aria-hidden className={cn("shrink-0 overflow-visible", className)}>
      <EclipseArmillary x={0} y={0} state={state} />
    </svg>
  );
}

/**
 * Tap feedback for a sound chip: call `ripple()` on tap and render `rings` inside a `relative` element; each tap
 * adds one ring that spreads once (decorative, skipped under reduced motion by `globals.css`).
 */
export function useRipple(): { rings: ReactNode; ripple: () => void } {
  const [tap, setTap] = useState({ n: 0, on: false });
  return {
    ripple: () => setTap((t) => ({ n: t.n + 1, on: true })),
    // The ring leaves the DOM once it has faded, so nothing lingers (or replays when the page re-lays out).
    rings: tap.on ? <span key={tap.n} aria-hidden className="tap-ripple" onAnimationEnd={() => setTap((t) => ({ ...t, on: false }))} /> : null,
  };
}

/** Catmull-Rom spline through points, as one SVG path or one path per leg. */
export function splinePath(pts: ReadonlyArray<readonly [number, number]>): string {
  return splineLegs(pts).reduce((d, leg, i) => (i === 0 ? leg : `${d} ${leg.replace(/^M[^C]+/, "")}`), "");
}

export function splineLegs(pts: ReadonlyArray<readonly [number, number]>): string[] {
  const out: string[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const r = (n: number) => +n.toFixed(1);
    out.push(
      `M${p1[0]},${p1[1]} C${r(p1[0] + (p2[0] - p0[0]) / 6)},${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)},${r(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`,
    );
  }
  return out;
}
