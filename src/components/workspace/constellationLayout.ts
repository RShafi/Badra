/**
 * Where the Constellation draws one chapter, in the sky's own pixels (pure; no React, no DOM).
 *
 * Desktop: one chapter fills the open sky above the lesson dock. Its stars sit at even arc-length steps on one
 * sweeping arch (it rises from the left, crests a little before the middle and settles toward the chapter's
 * Eclipse Armillary on the right), centred in the room the sky has. Each star's two-line label floats on the
 * sky with no box behind it: under the star where that is clear, otherwise above or beside it, chosen so no
 * label touches another label, a star, the path or the sky's edge.
 *
 * Phone: a gentle bow down the left edge, one label column to its right.
 */
import { catmullRom, measure, pointAt, subPath, type MeasuredPath, type Pt } from "@/components/observatory/arc";

/** Node radii by kind (desktop), shared with the drawings in `Celestial.tsx`. */
export const NODE_R = { done: 13, next: 30, quiet: 7, cap: 24 } as const;

/** Gap between a star's edge and its label, and the least air between a label and anything else. */
export const LABEL_GAP = 8;
const AIR = 4;

/** The arch: the sine's start and end angles (it crests at a quarter turn, ~43% across). */
const THETA0 = 0.2 * Math.PI;
const THETA1 = 0.9 * Math.PI;
const SAMPLES = 32;

export interface Size {
  w: number;
  h: number;
}

export interface SkyNode {
  /** Drawn radius of the star (or the armillary's). */
  r: number;
  /** The label's measured box. */
  label: Size;
}

export interface SkyInput {
  width: number;
  height: number;
  /** The band at the top kept for the chapter subtitle (nothing is drawn above it). */
  top: number;
  /** The chapter's stars in path order, its capstone last. */
  nodes: readonly SkyNode[];
}

export type LabelAlign = "center" | "left" | "right";

export interface LabelBox {
  x: number;
  y: number;
  w: number;
  h: number;
  align: LabelAlign;
}

export interface SkyLayout {
  width: number;
  height: number;
  path: MeasuredPath;
  /** Arc length of each star. */
  stops: number[];
  points: Pt[];
  labels: LabelBox[];
  /** A short dotted continuation past the capstone (toward the next chapter). */
  tail: string;
}

type Box = readonly [x: number, y: number, w: number, h: number];

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function boxesOverlap(a: Box, b: Box, air = 0): boolean {
  return a[0] < b[0] + b[2] + air && b[0] < a[0] + a[2] + air && a[1] < b[1] + b[3] + air && b[1] < a[1] + a[3] + air;
}

/** True when a circle (a star, with `air` around it) touches a box. */
export function circleHitsBox([cx, cy]: Pt, r: number, [x, y, w, h]: Box): boolean {
  const nx = clamp(cx, x, x + w);
  const ny = clamp(cy, y, y + h);
  return Math.hypot(cx - nx, cy - ny) < r;
}

/** Points along a path every few pixels (for the label-versus-path check). */
export function pathSamples(path: MeasuredPath, from = 0, to = path.total, step = 4): Pt[] {
  const out: Pt[] = [];
  for (let s = from; s <= to; s += step) out.push(pointAt(path, s));
  return out;
}

const pointInBox = ([px, py]: Pt, [x, y, w, h]: Box, air: number) => px > x - air && px < x + w + air && py > y - air && py < y + h + air;

/** The places a label may go around its star, in order of preference. */
function candidates([x, y]: Pt, r: number, { w, h }: Size): Array<LabelBox> {
  const below = y + r + LABEL_GAP;
  const above = y - r - LABEL_GAP - h;
  return [
    { x: x - w / 2, y: below, w, h, align: "center" },
    { x: x - w / 2, y: above, w, h, align: "center" },
    { x: x + 14 - w, y: below, w, h, align: "right" },
    { x: x - 14, y: below, w, h, align: "left" },
    { x: x + 14 - w, y: above, w, h, align: "right" },
    { x: x - 14, y: above, w, h, align: "left" },
    { x: x + r + LABEL_GAP, y: y - h / 2, w, h, align: "left" },
    { x: x - r - LABEL_GAP - w, y: y - h / 2, w, h, align: "right" },
    { x: x - w / 2, y: below + 18, w, h, align: "center" },
    { x: x - w / 2, y: above - 18, w, h, align: "center" },
    { x: x + r + LABEL_GAP, y: y + 4, w, h, align: "left" },
    { x: x - r - LABEL_GAP - w, y: y + 4, w, h, align: "right" },
  ];
}

const asBox = (b: LabelBox): Box => [b.x, b.y, b.w, b.h];

/** How badly a label box collides with the sky's edge, the stars, the path and the labels already placed. */
function collision(box: Box, input: SkyInput, points: readonly Pt[], line: readonly Pt[], placed: readonly Box[]): number {
  const [x, y, w, h] = box;
  let hits = 0;
  if (x < 0) hits += -x;
  if (x + w > input.width) hits += x + w - input.width;
  if (y < input.top) hits += input.top - y;
  if (y + h > input.height) hits += y + h - input.height;
  points.forEach((p, i) => {
    if (circleHitsBox(p, input.nodes[i].r + AIR, box)) hits += 40;
  });
  for (const p of line) if (pointInBox(p, box, 3)) hits += 2;
  for (const b of placed) if (boxesOverlap(box, b, AIR)) hits += 40;
  return hits;
}

/** Lays out one chapter's arch and labels for a sky `width` × `height` (subtitle band `top` kept clear). */
export function skyLayout(input: SkyInput): SkyLayout {
  const { width: W, height: H, top, nodes } = input;
  const n = nodes.length;
  const maxR = Math.max(NODE_R.quiet, ...nodes.map((d) => d.r));
  const labelH = Math.max(18, ...nodes.map((d) => d.label.h));
  const first = nodes[0]?.label.w ?? 60;
  const last = nodes[n - 1]?.label.w ?? 60;
  const L = clamp(first / 2 + 6, 40, 96);
  const R = W - clamp(last / 2 + 6, 56, 120);

  // The arch's height: as tall as the room allows, never steeper than a gentle sweep, centred vertically.
  const usableTop = top + maxR + 6;
  const usableBottom = Math.max(usableTop + 40, H - maxR - LABEL_GAP - labelH - 8);
  const extent = 1 - Math.min(Math.sin(THETA0), Math.sin(THETA1));
  const A = clamp((usableBottom - usableTop) / extent, 40, Math.max(40, (R - L) * 0.52));
  const base = usableTop + (usableBottom - usableTop - A * extent) / 2 + A;
  const at = (t: number): Pt => [L + (R - L) * t, base - A * Math.sin(THETA0 + (THETA1 - THETA0) * t)];

  const path = measure(catmullRom(Array.from({ length: SAMPLES + 1 }, (_, i) => at(i / SAMPLES))));
  const stops = n <= 1 ? [path.total / 2] : Array.from({ length: n }, (_, i) => (path.total * i) / (n - 1));
  const points = stops.map((s) => pointAt(path, s));

  // The dotted tail continues the arch past the capstone, a short way toward the next chapter.
  const ext = clamp(W - 10 - R, 0, 64) / Math.max(1, R - L);
  const tailPath = measure(catmullRom([1, 1 + ext / 2, 1 + ext].map(at)));
  const tailFrom = (nodes[n - 1]?.r ?? NODE_R.cap) + 6;
  const tail = tailPath.total > tailFrom + 8 ? subPath(tailPath, tailFrom, tailPath.total) : "";

  const line = [...pathSamples(path), ...pathSamples(tailPath)];
  const options = nodes.map((node, i) => candidates(points[i], node.r, node.label));
  const labels = cleanLabels(options, input, points, line) ?? greedyLabels(options, input, points, line);

  return { width: W, height: H, path, stops, points, labels, tail };
}

/** The most candidate checks the label search makes before settling for the greedy layout. */
const SEARCH_BUDGET = 4000;

/**
 * A layout with zero collisions, if one turns up within the budget: each star takes its most preferred clean
 * spot, and a star with no clean spot left sends its neighbour back to try its next one (depth-first).
 */
function cleanLabels(options: LabelBox[][], input: SkyInput, points: readonly Pt[], line: readonly Pt[]): LabelBox[] | null {
  const chosen: LabelBox[] = [];
  let budget = SEARCH_BUDGET;
  const place = (i: number): boolean => {
    if (i === options.length) return true;
    for (const c of options[i]) {
      if (--budget < 0) return false;
      if (collision(asBox(c), input, points, line, chosen.map(asBox)) > 0) continue;
      chosen.push(c);
      if (place(i + 1)) return true;
      chosen.pop();
    }
    return false;
  };
  return place(0) ? chosen : null;
}

/** The fallback: each label, in order, takes its least-colliding spot. */
function greedyLabels(options: LabelBox[][], input: SkyInput, points: readonly Pt[], line: readonly Pt[]): LabelBox[] {
  const placed: Box[] = [];
  return options.map((list) => {
    let best = list[0];
    let bestHits = Infinity;
    for (const c of list) {
      const hits = collision(asBox(c), input, points, line, placed);
      if (hits < bestHits) {
        best = c;
        bestHits = hits;
      }
      if (hits === 0) break;
    }
    placed.push(asBox(best));
    return best;
  });
}

/**
 * Every collision in a layout (for tests and audits): label pairs that overlap, labels on a star or the path,
 * and labels past the sky's edge. Empty when the chart is clean.
 */
export function layoutProblems(layout: SkyLayout, input: SkyInput): string[] {
  const out: string[] = [];
  const boxes = layout.labels.map(asBox);
  const line = [...pathSamples(layout.path)];
  boxes.forEach((b, i) => {
    if (b[0] < 0 || b[0] + b[2] > input.width || b[1] < input.top || b[1] + b[3] > input.height) out.push(`label ${i} leaves the sky`);
    boxes.forEach((o, j) => {
      if (j > i && boxesOverlap(b, o)) out.push(`labels ${i} and ${j} overlap`);
    });
    layout.points.forEach((p, j) => {
      if (circleHitsBox(p, input.nodes[j].r, b)) out.push(`label ${i} covers star ${j}`);
    });
    if (line.some((p) => pointInBox(p, b, 0))) out.push(`the path runs through label ${i}`);
  });
  return out;
}

/** The phone's gentle bow: every star (the capstone included) top to bottom, `step` apart. */
export function mobileArcPoints(kinds: readonly ("lesson" | "passage")[], step = 80): Pt[] {
  const n = kinds.length;
  return kinds.map((_, i) => [30 + 30 * Math.sin((0.8 * Math.PI * i) / Math.max(1, n - 1)), 36 + i * step]);
}
