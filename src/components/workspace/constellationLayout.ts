/**
 * Where the Constellation draws a chapter, in the stage's own pixels (pure; no React, no DOM).
 *
 * Desktop: one sweeping arc across the upper-to-middle sky. It starts at the left edge, crests at ~40% of the
 * width, and flows down into the chapter's Eclipse Armillary; the next-chapter teaser continues along the same
 * tangent. Lessons sit at even arc-length steps, every label hangs at one fixed offset below its node, and the
 * docked focal card (bottom-left) is kept clear by finding the smallest stage height that fits it.
 *
 * Phone: a gentle bow down the left edge, one label column to its right.
 */
import { catmullRom, legEnd, measure, pointAt, type MeasuredPath, type Pt } from "@/components/observatory/arc";

/** Node radii by kind (desktop), shared with the drawings in `Celestial.tsx`. */
export const NODE_R = { done: 13, next: 30, quiet: 7, cap: 24 } as const;

/** The label stack under a node: a gap, the `1-2` line, then (if any) the root chip. Pixels, matched to the DOM. */
export const LABEL = { gap: 10, id: 18, chip: 46 } as const;

/** The mini-passage caption (up-right of the armillary) and the teaser caption (under the teaser, right-aligned). */
export const CAP_CAPTION = { dx: 30, w: 186, h: 42 } as const;
export const TEASER_CAPTION = { dy: 14, w: 170, h: 42 } as const;

/** The least room between a label and the focal card (the hairline lives here). */
export const HAIRLINE_MIN = 28;

/** The chapter title's band at the top of the stage. */
const HEAD_BAND = 28;
const CREST_Y = HEAD_BAND + 40;
const START_X = 52;
const CLEAR_X = 46;

export interface StageNode {
  /** Drawn radius of the node. */
  r: number;
  /** Height of the label stack under it (from the node's edge). */
  labelH: number;
  /** Width of the label's number line (`1-3`, or the wider `1-3 · Up next`). */
  idW: number;
}

/** The label line widths the layout keeps clear (a little wider than the text at 12.5px bold). */
export const LABEL_W = { id: 30, next: 92 } as const;
const CHIP_W = 80;

export interface StageInput {
  width: number;
  height: number;
  /** The docked focal card's box (bottom-left of the stage), or null when the card sits below the stage. */
  card: { w: number; h: number } | null;
  /** The chapter's regular lessons, in order (the mini-passage is the arc's end). */
  nodes: readonly StageNode[];
}

export interface StageLayout {
  width: number;
  height: number;
  /** The smallest height that fits everything; the stage is never shorter. */
  minHeight: number;
  path: MeasuredPath;
  /** Arc length of each regular lesson, then of the mini-passage. */
  stops: number[];
  points: Pt[];
  cap: Pt;
  teaser: Pt;
  /** Arc length where the teaser leg starts (the mini-passage). */
  capStop: number;
  cardTop: number;
}

/** The label stack's bottom, measured from the node's centre. */
export const labelBottom = (n: StageNode) => n.r + LABEL.gap + n.labelH;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

type Box = readonly [x: number, y: number, w: number, h: number];

/** The boxes a node's label covers: its number line (as wide as `idW`) and, if any, its root chip. */
function labelBoxes(node: StageNode, [x, y]: Pt): Box[] {
  const top = y + node.r + LABEL.gap;
  const boxes: Box[] = [[x - node.idW / 2, top, node.idW, LABEL.id]];
  if (node.labelH > LABEL.id) boxes.push([x - CHIP_W / 2, top + LABEL.id, CHIP_W, node.labelH - LABEL.id]);
  return boxes;
}

/** True when the path runs through any box (with a few pixels of air). */
function pathCrosses(path: MeasuredPath, boxes: readonly Box[], air = 4): boolean {
  for (let s = 0; s <= path.total; s += 4) {
    const [px, py] = pointAt(path, s);
    for (const [x, y, w, h] of boxes) if (px > x - air && px < x + w + air && py > y - air && py < y + h + air) return true;
  }
  return false;
}

function arc(S: Pt, K: Pt, C: Pt, T: Pt, n: number) {
  const path = measure(catmullRom([S, K, C, T]));
  const capStop = legEnd(path, 1);
  const stops = Array.from({ length: n + 1 }, (_, i) => (capStop * i) / Math.max(1, n));
  return { path, capStop, stops, all: stops.map((s) => pointAt(path, s)) };
}

/**
 * Places the arc for a stage `H` tall. With `solve`, the capstone rises from its deepest spot until the path
 * clears every label and caption (a steep descent would otherwise cut through the label of the lesson before).
 */
function place(input: StageInput, H: number, solve: boolean): { layout: Omit<StageLayout, "minHeight">; overflow: number } {
  const W = input.width;
  const { card, nodes } = input;
  const cardTop = card ? H - card.h : H;
  const first = nodes[0] ?? { r: NODE_R.quiet, labelH: LABEL.id, idW: 30 };
  const n = nodes.length;

  const sy = clamp(cardTop - labelBottom(first) - HAIRLINE_MIN, CREST_Y + 14, CREST_Y + 124);
  const S: Pt = [START_X, sy];
  const K: Pt = [W * 0.42, CREST_Y];
  const cx = clamp(W * 0.72, card ? card.w + 104 : 0, W - CAP_CAPTION.dx - CAP_CAPTION.w);
  const deepest = clamp(sy + 0.42 * (H - sy) - 40, sy + 70, H - 160);
  const teaserAt = (cy: number): Pt => [Math.min(cx + W * 0.16, W - 40), cy + 88];

  let cy = deepest;
  let built = arc(S, K, [cx, cy], teaserAt(cy), n);
  if (solve) {
    for (let next = deepest; next >= sy + 24; next -= 6) {
      const T = teaserAt(next);
      const candidate = arc(S, K, [cx, next], T, n);
      const boxes = [
        ...nodes.flatMap((node, i) => labelBoxes(node, candidate.all[i])),
        [cx + CAP_CAPTION.dx, next - CAP_CAPTION.h + 6, CAP_CAPTION.w, CAP_CAPTION.h] as Box,
        [W - TEASER_CAPTION.w, T[1] + TEASER_CAPTION.dy, TEASER_CAPTION.w, TEASER_CAPTION.h] as Box,
      ];
      cy = next;
      built = candidate;
      if (!pathCrosses(candidate.path, boxes)) break;
    }
  }
  const C: Pt = [cx, cy];
  const T = teaserAt(cy);
  const { path, capStop, stops, all } = built;

  // How far the drawing spills past what fits: labels into the card, the path into the card, captions past the bottom.
  let overflow = T[1] + TEASER_CAPTION.dy + TEASER_CAPTION.h - H;
  if (card) {
    nodes.forEach((node, i) => {
      const [x, y] = all[i];
      if (x - CLEAR_X < card.w + 16) overflow = Math.max(overflow, y + labelBottom(node) + HAIRLINE_MIN - cardTop);
    });
    for (let s = 0; s <= path.total; s += 8) {
      const [x, y] = pointAt(path, s);
      if (x < card.w + 20) overflow = Math.max(overflow, y + 24 - cardTop);
    }
    if (cx - NODE_R.cap < card.w + 24) overflow = Math.max(overflow, cy + NODE_R.cap + 24 - cardTop);
  }
  return { layout: { width: W, height: H, path, stops, points: all.slice(0, n), cap: C, teaser: T, capStop, cardTop }, overflow };
}

/**
 * Lays out a chapter on the desktop stage. The height search uses the deepest capstone (a raised one only
 * lifts the lessons away from the card), so the solved layout always fits the height it found.
 */
export function constellationLayout(input: StageInput): StageLayout {
  let minHeight = 320;
  while (minHeight < 1600 && place(input, minHeight, false).overflow > 0) minHeight += 4;
  const H = Math.max(input.height, minHeight);
  return { ...place(input, H, true).layout, minHeight };
}

/** The phone's gentle bow: every lesson (mini-passage included) and then the teaser, top to bottom. */
export function mobileArcPoints(kinds: readonly ("lesson" | "passage")[], step = 104): Pt[] {
  const n = kinds.length;
  const pts: Pt[] = kinds.map((k, i) => [34 + 40 * Math.sin((0.8 * Math.PI * i) / n), 36 + i * step + (k === "passage" ? 22 : 0)]);
  const last = pts[n - 1];
  pts.push([34 + 40 * Math.sin(0.8 * Math.PI), last[1] + 92]);
  return pts;
}
