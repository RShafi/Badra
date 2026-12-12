import type { ReactNode } from "react";
import type { PlateId } from "@/engine/plates";

/**
 * Each Observatory plate's emblem (drawn inside its medallion): a small concentric astrolabe drawing, decorative and theme-driven (gold
 * strokes once earned, quiet ink while in progress). Rings, ticks, dots and arcs only: no sparkles, no
 * polygon stars, no archways.
 */

const pt = (r: number, deg: number) => [+(Math.cos((deg * Math.PI) / 180) * r).toFixed(2), +(Math.sin((deg * Math.PI) / 180) * r).toFixed(2)] as const;

/** The outer limb every emblem shares: a ring with fine ticks around it (an astrolabe's degree scale). */
function Limb({ ticks = 24 }: { ticks?: number }) {
  return (
    <g>
      <circle r={25} fill="none" strokeWidth={1} />
      {Array.from({ length: ticks }, (_, i) => {
        const deg = (i * 360) / ticks;
        const long = i % (ticks / 4) === 0;
        const [x0, y0] = pt(long ? 20.5 : 22.5, deg);
        const [x1, y1] = pt(25, deg);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} strokeWidth={long ? 1.1 : 0.6} />;
      })}
    </g>
  );
}

const Dot = ({ r = 2.2, at = [0, 0] as readonly [number, number], o = 1 }: { r?: number; at?: readonly [number, number]; o?: number }) => (
  <circle cx={at[0]} cy={at[1]} r={r} stroke="none" fill="currentColor" fillOpacity={o} />
);

function crescent(r: number, from: number, to: number): string {
  const [x0, y0] = pt(r, from);
  const [x1, y1] = pt(r, to);
  return `M${x0},${y0} A${r} ${r} 0 0 1 ${x1},${y1}`;
}

const DRAWINGS: Record<PlateId, () => ReactNode> = {
  // First Light: one core with a soft halo, the first word charted.
  firstLight: () => (
    <>
      <Limb />
      <circle r={13} fill="none" strokeWidth={0.8} strokeOpacity={0.6} />
      <circle r={7} stroke="none" fill="currentColor" fillOpacity={0.14} />
      <Dot r={3.4} />
    </>
  ),
  // Root Awakened: three letters on one ring around the root's core.
  rootAwakened: () => (
    <>
      <Limb ticks={12} />
      <circle r={14} fill="none" strokeWidth={1} />
      <circle r={6} fill="none" strokeWidth={0.8} strokeOpacity={0.7} />
      {[-90, 30, 150].map((deg) => (
        <Dot key={deg} r={2.6} at={pt(14, deg)} />
      ))}
      <Dot r={1.6} />
    </>
  ),
  // Spaces & Places: two rings that share one middle, the place pattern on two roots.
  spacesPlaces: () => (
    <>
      <Limb />
      <circle cx={-5.5} r={11} fill="none" strokeWidth={1} />
      <circle cx={5.5} r={11} fill="none" strokeWidth={1} />
      <Dot r={2.2} />
    </>
  ),
  // Chapter 1 Eclipse: a disc with a bright rim crescent, the Chapter 1 story read.
  chapterOneEclipse: () => (
    <>
      <Limb />
      <circle r={12} fill="none" strokeWidth={1} />
      <path d={crescent(12, -120, 20)} fill="none" strokeWidth={3.2} strokeLinecap="round" strokeOpacity={0.35} />
      <path d={crescent(12, -120, 20)} fill="none" strokeWidth={1.6} strokeLinecap="round" />
      <ellipse rx={20} ry={7} fill="none" strokeWidth={0.7} strokeOpacity={0.55} transform="rotate(-24)" />
    </>
  ),
  // Fixed Star: three close rings held around one core (three stars).
  fixedStar: () => (
    <>
      <Limb ticks={36} />
      {[16, 12, 8].map((r) => (
        <circle key={r} r={r} fill="none" strokeWidth={0.9} />
      ))}
      <Dot r={3} />
    </>
  ),
  // The Person Pattern: one ring with a dot for each of the five roots.
  personPattern: () => (
    <>
      <Limb ticks={20} />
      <circle r={15} fill="none" strokeWidth={0.8} strokeOpacity={0.7} />
      {Array.from({ length: 5 }, (_, i) => (
        <Dot key={i} r={2.3} at={pt(15, -90 + (i * 360) / 5)} />
      ))}
      <circle r={5.5} fill="none" strokeWidth={1} />
    </>
  ),
  // Courtyard Reader: a square court inside the ring, read through to the middle.
  courtyardReader: () => (
    <>
      <Limb />
      <circle r={16} fill="none" strokeWidth={0.8} strokeOpacity={0.6} />
      <rect x={-8.5} y={-8.5} width={17} height={17} rx={2} fill="none" strokeWidth={1.1} />
      <Dot r={2.2} />
    </>
  ),
  // Unassisted Eye: an almond and its pupil, reading on its own.
  unassistedEye: () => (
    <>
      <Limb />
      <path d="M-15,0 Q0,-12 15,0 Q0,12 -15,0Z" fill="none" strokeWidth={1.1} />
      <circle r={4.6} fill="none" strokeWidth={1} />
      <Dot r={2} />
    </>
  ),
};

/** A plate's emblem drawing, as an SVG group in a 56-unit box centred on 0 (gold once earned, quiet ink before). */
export function EmblemArt({ id, lit, scale = 1 }: { id: PlateId; lit: boolean; scale?: number }) {
  return (
    <g
      transform={scale === 1 ? undefined : `scale(${scale})`}
      style={{ color: lit ? "var(--gold)" : "var(--ink)", stroke: "currentColor", opacity: lit ? 1 : 0.4 }}
      data-qa="plate-emblem"
    >
      {DRAWINGS[id]()}
    </g>
  );
}
