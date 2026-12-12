/**
 * Geometry for the Constellation's sweeping arc: a Catmull-Rom spline through a few anchors, measured by arc
 * length so lessons sit at even steps along it, and cut into sub-paths (one per leg, the finished stretch for
 * the light pulse, the dotted teaser). Pure functions: no React, no DOM, no timers.
 */

export type Pt = readonly [number, number];
export type Cubic = readonly [Pt, Pt, Pt, Pt];

const r1 = (n: number) => Math.round(n * 10) / 10;
const fmt = (p: Pt) => `${r1(p[0])},${r1(p[1])}`;

/** Catmull-Rom through the points (tension 1/6, the ends clamped), as one cubic Bézier per leg. */
export function catmullRom(pts: readonly Pt[]): Cubic[] {
  const out: Cubic[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    out.push([p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]);
  }
  return out;
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function bezierAt(c: Cubic, t: number): Pt {
  const a = lerp(c[0], c[1], t);
  const b = lerp(c[1], c[2], t);
  const d = lerp(c[2], c[3], t);
  return lerp(lerp(a, b, t), lerp(b, d, t), t);
}

/** De Casteljau split of one cubic at `t`. */
function split(c: Cubic, t: number): [Cubic, Cubic] {
  const a = lerp(c[0], c[1], t);
  const b = lerp(c[1], c[2], t);
  const d = lerp(c[2], c[3], t);
  const e = lerp(a, b, t);
  const f = lerp(b, d, t);
  const m = lerp(e, f, t);
  return [
    [c[0], a, e, m],
    [m, f, d, c[3]],
  ];
}

/** The part of one cubic between `t0` and `t1`. */
function slice(c: Cubic, t0: number, t1: number): Cubic {
  if (t1 <= t0) {
    const p = bezierAt(c, t0);
    return [p, p, p, p];
  }
  const [left] = split(c, t1);
  return t0 <= 0 ? left : split(left, t0 / t1)[1];
}

const SAMPLES = 48;

/** A spline measured by arc length (a cumulative table per leg). */
export interface MeasuredPath {
  cubics: Cubic[];
  /** Cumulative length at each sample, per leg (the first entry of leg i is the length before it). */
  tables: number[][];
  total: number;
}

export function measure(cubics: Cubic[]): MeasuredPath {
  let run = 0;
  const tables = cubics.map((c) => {
    const table = [run];
    let prev = c[0];
    for (let k = 1; k <= SAMPLES; k++) {
      const p = bezierAt(c, k / SAMPLES);
      run += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      table.push(run);
      prev = p;
    }
    return table;
  });
  return { cubics, tables, total: run };
}

/** The leg and local `t` at arc length `s` (clamped to the path). */
function locate(m: MeasuredPath, s: number): { leg: number; t: number } {
  const target = Math.max(0, Math.min(m.total, s));
  for (let leg = 0; leg < m.tables.length; leg++) {
    const table = m.tables[leg];
    if (target > table[SAMPLES] && leg < m.tables.length - 1) continue;
    for (let k = 1; k <= SAMPLES; k++) {
      if (target <= table[k] || k === SAMPLES) {
        const span = table[k] - table[k - 1] || 1;
        return { leg, t: Math.min(1, (k - 1 + (target - table[k - 1]) / span) / SAMPLES) };
      }
    }
  }
  return { leg: m.cubics.length - 1, t: 1 };
}

export function pointAt(m: MeasuredPath, s: number): Pt {
  const { leg, t } = locate(m, s);
  return bezierAt(m.cubics[leg], t);
}

/** The arc length at which leg `leg` ends (leg 0 ends at the first inner anchor). */
export const legEnd = (m: MeasuredPath, leg: number) => m.tables[leg][SAMPLES];

/** The path between arc lengths `s0` and `s1`, as one SVG path string. */
export function subPath(m: MeasuredPath, s0: number, s1: number): string {
  const a = locate(m, s0);
  const b = locate(m, s1);
  let d = "";
  for (let leg = a.leg; leg <= b.leg; leg++) {
    const c = slice(m.cubics[leg], leg === a.leg ? a.t : 0, leg === b.leg ? b.t : 1);
    d += `${d ? "" : `M${fmt(c[0])}`} C${fmt(c[1])} ${fmt(c[2])} ${fmt(c[3])}`;
  }
  return d;
}

/** Points sampled along a path string's arc-length range (for collision checks in tests and audits). */
export function samplePoints(m: MeasuredPath, s0: number, s1: number, step = 6): Pt[] {
  const out: Pt[] = [];
  for (let s = s0; s <= s1; s += step) out.push(pointAt(m, s));
  return out;
}
