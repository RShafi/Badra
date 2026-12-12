/**
 * The word sky's layout, in the chart's own pixels. Pure: no React, no DOM.
 *
 * Each root is a star system: a radiant root core with its letters and meaning written below it, and its charted
 * words on the upper arc of an orbit around it (the bottom of the orbit stays open for the root's label). Every
 * word label sits radially outside its own star, so a word's gold filament to its core never crosses a label.
 * Systems start along a sweeping curve and are pushed apart until no two systems' boxes touch, nothing leaves the
 * chart and the docked word card's corner stays clear; a chart too short for that grows taller instead of
 * overlapping. The phone stacks the systems down a tall sky, alternating sides like a spiral arm.
 */
import { letterClusters } from "@/engine/arabicUtils";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { RootId, WordId } from "@/data/types";

export type Pt = readonly [number, number];
export type Box = { x0: number; y0: number; x1: number; y1: number };

/** Star, label and band metrics (px). */
export const SKY = {
  /** A word star: its core and soft glow radii. */
  word: { core: 3.8, glow: 11 },
  /** A root core: its core and halo radii. */
  root: { core: 6.5, halo: 22 },
  /** Gap between a word star's glow and its label's box. */
  labelGap: 4,
  /** Word label font size and collision height (the glyphs, harakat included; the leading-1.9 line box is taller but empty at its edges). */
  font: { wide: 22, tall: 21 },
  labelH: { wide: 38, tall: 36 },
  /** The root's label under its core: the letters' line plus the meaning's line. */
  rootLabel: { top: 24, h: 60 },
  /** The orbit stays open this many degrees either side of straight down (the root label's gap). */
  orbitGap: 58,
  /** Space kept clear between systems. */
  margin: 22,
  /** The Pattern Lens pill's box, centered at the bottom of the wide chart. */
  lens: { w: 420, h: 72 },
  /** The spotlight banner (top left) and the key (top right). */
  banner: { w: 340, h: 50 },
  key: { w: 190, h: 50 },
  /** Breathing room at the chart's top and bottom edges. */
  edge: 10,
  /** The far-right column of uncharted star dust. */
  dustColumn: 56,
  /** The docked word card's corner (bottom left of the wide chart). */
  card: { w: 330, h: 230 },
} as const;

export interface SkyStar {
  id: WordId;
  rootId: RootId;
  x: number;
  y: number;
  /** The label's center and box. */
  lx: number;
  ly: number;
  label: Box;
}

export interface SkyHub {
  rootId: RootId;
  x: number;
  y: number;
  /** The orbit radius. */
  r: number;
  /** The root label's box (letters and meaning) under the core. */
  label: Box;
}

export interface SkyDust {
  x: number;
  y: number;
  r: number;
  o: number;
}

export interface SkyLayout {
  width: number;
  height: number;
  stars: SkyStar[];
  hubs: SkyHub[];
  dust: SkyDust[];
}

type Variant = "wide" | "tall";

/**
 * Starting spots for the five systems (fractions of the open chart): sweeping curves across the sky that leave
 * the bottom-left corner for the word card. The first that settles without growing the chart wins.
 */
const WIDE_ANCHORS: ReadonlyArray<Readonly<Record<RootId, Pt>>> = [
  { ktb: [0.12, 0.3], fth: [0.36, 0.22], alm: [0.55, 0.72], hfz: [0.86, 0.66], nzr: [0.74, 0.22] },
  { ktb: [0.14, 0.26], fth: [0.42, 0.18], alm: [0.6, 0.62], hfz: [0.9, 0.8], nzr: [0.8, 0.2] },
  { ktb: [0.12, 0.2], fth: [0.3, 0.55], alm: [0.55, 0.3], hfz: [0.72, 0.8], nzr: [0.86, 0.3] },
  { ktb: [0.16, 0.22], fth: [0.5, 0.15], alm: [0.48, 0.7], hfz: [0.82, 0.75], nzr: [0.85, 0.2] },
  // Denser starts, found by a seeded search, for narrower charts (1280×800) and fuller skies.
  { ktb: [0.15, 0.16], fth: [0.43, 0.74], alm: [0.65, 0.63], hfz: [0.84, 0.6], nzr: [0.73, 0.45] },
  { ktb: [0.19, 0.51], fth: [0.5, 0.45], alm: [0.52, 0.6], hfz: [0.7, 0.44], nzr: [0.79, 0.87] },
  { ktb: [0.17, 0.34], fth: [0.53, 0.9], alm: [0.52, 0.62], hfz: [0.78, 0.76], nzr: [0.86, 0.24] },
  { ktb: [0.21, 0.15], fth: [0.4, 0.76], alm: [0.69, 0.34], hfz: [0.89, 0.39], nzr: [0.78, 0.36] },
  { ktb: [0.14, 0.21], fth: [0.4, 0.71], alm: [0.52, 0.11], hfz: [0.88, 0.37], nzr: [0.93, 0.69] },
];

/** A word label's width: Scheherazade's clusters run about 12px each at 22px (11.5 at 21px). */
function labelWidth(wordId: WordId, variant: Variant): number {
  return 16 + letterClusters(WORDS[wordId].voweled).length * (variant === "wide" ? 12 : 11.5);
}

/** The root label's width: the spaced letters, or the English meaning if that is wider. */
export function rootLabelWidth(rootId: RootId): number {
  return Math.max(80, 12 + ROOTS[rootId].core.length * 7.4);
}

/** The orbit's word angles for n words (degrees, 0 = right, -90 = up): an upper arc, wider as it fills. */
export function wordAngles(n: number): number[] {
  if (n <= 1) return [-90];
  const span = n === 2 ? 70 : n === 3 ? 110 : n === 4 ? 140 : 160;
  return Array.from({ length: n }, (_, i) => -90 - span / 2 + (i * span) / (n - 1));
}

/** The orbit radius: wider for a fuller system, so neighbouring labels never meet. */
const orbitRadius = (n: number, base: number) => (n >= 5 ? base + 8 : n === 4 ? base + 3 : base);

interface Cluster {
  rootId: RootId;
  r: number;
  local: Array<{ id: WordId; x: number; y: number; lx: number; ly: number; label: Box }>;
  rootLabel: Box;
  /** The whole system's box. */
  box: Box;
  /** What may not touch another system: the orbit's interior (core, filaments), the root label, stars and labels. */
  parts: Box[];
}

function buildCluster(rootId: RootId, words: WordId[], base: number, variant: Variant): Cluster {
  const lh = SKY.labelH[variant];
  const r = orbitRadius(words.length, base);
  const local = wordAngles(words.length).map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const x = ux * r;
    const y = uy * r;
    const hw = labelWidth(words[i], variant) / 2;
    const hh = lh / 2;
    // Out along the star's own radius, just far enough that the label's box clears the glow's box (plus the gap)
    // on one axis, so a diagonal star's label never clips its own glow.
    const clear = SKY.word.glow + SKY.labelGap;
    const off = Math.min(Math.abs(ux) > 1e-6 ? (hw + clear) / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? (hh + clear) / Math.abs(uy) : Infinity);
    const lx = x + ux * off;
    const ly = y + uy * off;
    return { id: words[i], x, y, lx, ly, label: { x0: lx - hw, y0: ly - hh, x1: lx + hw, y1: ly + hh } };
  });
  const rw = rootLabelWidth(rootId) / 2;
  const rootLabel: Box = { x0: -rw, y0: SKY.rootLabel.top, x1: rw, y1: SKY.rootLabel.top + SKY.rootLabel.h };
  const box: Box = { x0: -SKY.root.halo, y0: -SKY.root.halo, x1: SKY.root.halo, y1: SKY.root.halo };
  const grow = (b: Box) => {
    box.x0 = Math.min(box.x0, b.x0);
    box.y0 = Math.min(box.y0, b.y0);
    box.x1 = Math.max(box.x1, b.x1);
    box.y1 = Math.max(box.y1, b.y1);
  };
  grow(rootLabel);
  for (const s of local) {
    grow({ x0: s.x - SKY.word.glow, y0: s.y - SKY.word.glow, x1: s.x + SKY.word.glow, y1: s.y + SKY.word.glow });
    grow(s.label);
  }
  const interior: Box = { x0: -r, y0: -r, x1: r, y1: SKY.rootLabel.top };
  const parts = [interior, rootLabel, ...local.flatMap((s) => [s.label, { x0: s.x - SKY.word.glow, y0: s.y - SKY.word.glow, x1: s.x + SKY.word.glow, y1: s.y + SKY.word.glow }])];
  return { rootId, r, local, rootLabel, box, parts };
}

const at = (b: Box, p: Pt, m = 0): Box => ({ x0: p[0] + b.x0 - m, y0: p[1] + b.y0 - m, x1: p[0] + b.x1 + m, y1: p[1] + b.y1 + m });
const overlapX = (a: Box, b: Box) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
const overlapY = (a: Box, b: Box) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
export const boxesHit = (a: Box, b: Box) => overlapX(a, b) > 0 && overlapY(a, b) > 0;

/** The worst overlap between two systems' parts (with a margin), or null when they don't touch. */
function worstHit(a: Cluster, pa: Pt, b: Cluster, pb: Pt, m: number): { ox: number; oy: number } | null {
  let worst: { ox: number; oy: number } | null = null;
  for (const x of a.parts) {
    const bx = at(x, pa, m / 2);
    for (const y of b.parts) {
      const by = at(y, pb, m / 2);
      const ox = overlapX(bx, by);
      const oy = overlapY(bx, by);
      if (ox > 0 && oy > 0 && (!worst || Math.min(ox, oy) > Math.min(worst.ox, worst.oy))) worst = { ox, oy };
    }
  }
  return worst;
}

const partsHit = (cl: Cluster, p: Pt, z: Box, m = 0) => cl.parts.some((x) => boxesHit(at(x, p, m / 2), z));

/** Pushes systems apart (and out of `blocked`) inside `bounds`; returns the centers and whether all is clear. */
function relax(clusters: Cluster[], start: Pt[], bounds: Box, blocked: Box[]): { centers: Pt[]; clear: boolean } {
  const c = start.map((p) => [p[0], p[1]] as [number, number]);
  const clamp = (i: number) => {
    const b = clusters[i].box;
    c[i][0] = Math.max(bounds.x0 - b.x0, Math.min(bounds.x1 - b.x1, c[i][0]));
    c[i][1] = Math.max(bounds.y0 - b.y0, Math.min(bounds.y1 - b.y1, c[i][1]));
  };
  for (let i = 0; i < c.length; i++) clamp(i);
  for (let iter = 0; iter < 160; iter++) {
    let moved = false;
    for (let i = 0; i < c.length; i++) {
      for (let j = i + 1; j < c.length; j++) {
        const hit = worstHit(clusters[i], c[i], clusters[j], c[j], SKY.margin);
        if (!hit) continue;
        moved = true;
        const { ox, oy } = hit;
        if (ox < oy) {
          const s = c[i][0] < c[j][0] ? -1 : 1;
          c[i][0] += (s * ox) / 2 + s;
          c[j][0] -= (s * ox) / 2 + s;
        } else {
          const s = c[i][1] < c[j][1] ? -1 : 1;
          c[i][1] += (s * oy) / 2 + s;
          c[j][1] -= (s * oy) / 2 + s;
        }
        clamp(i);
        clamp(j);
      }
      for (const z of blocked) {
        const hitParts = clusters[i].parts.map((x) => at(x, c[i], SKY.margin / 2)).filter((x) => boxesHit(x, z));
        if (!hitParts.length) continue;
        moved = true;
        // Leave a kept-clear box by the shortest way out (left, right, up or down) that stays inside the chart.
        const need = {
          left: Math.max(...hitParts.map((x) => x.x1 - z.x0)),
          right: Math.max(...hitParts.map((x) => z.x1 - x.x0)),
          up: Math.max(...hitParts.map((x) => x.y1 - z.y0)),
          down: Math.max(...hitParts.map((x) => z.y1 - x.y0)),
        };
        const b = clusters[i].box;
        const fits = {
          left: c[i][0] - need.left + b.x0 >= bounds.x0,
          right: c[i][0] + need.right + b.x1 <= bounds.x1,
          up: c[i][1] - need.up + b.y0 >= bounds.y0,
          down: c[i][1] + need.down + b.y1 <= bounds.y1,
        };
        const way = (["left", "right", "up", "down"] as const).filter((k) => fits[k]).sort((p, q) => need[p] - need[q])[0] ?? "up";
        if (way === "left") c[i][0] -= need.left + 1;
        else if (way === "right") c[i][0] += need.right + 1;
        else if (way === "up") c[i][1] -= need.up + 1;
        else c[i][1] += need.down + 1;
        clamp(i);
      }
    }
    if (!moved) break;
  }
  let clear = true;
  for (let i = 0; i < c.length && clear; i++) {
    const a = at(clusters[i].box, c[i]);
    if (blocked.some((z) => partsHit(clusters[i], c[i], z))) clear = false;
    for (let j = i + 1; j < c.length && clear; j++) if (worstHit(clusters[i], c[i], clusters[j], c[j], SKY.margin - 4)) clear = false;
    if (a.x0 < bounds.x0 - 0.5 || a.x1 > bounds.x1 + 0.5 || a.y0 < bounds.y0 - 0.5 || a.y1 > bounds.y1 + 0.5) clear = false;
  }
  return { centers: c, clear };
}

function place(clusters: Cluster[], centers: Pt[]): Pick<SkyLayout, "stars" | "hubs"> {
  const stars: SkyStar[] = [];
  const hubs: SkyHub[] = [];
  clusters.forEach((cl, i) => {
    const [cx, cy] = centers[i];
    hubs.push({ rootId: cl.rootId, x: cx, y: cy, r: cl.r, label: at(cl.rootLabel, [cx, cy]) });
    for (const s of cl.local) stars.push({ id: s.id, rootId: cl.rootId, x: cx + s.x, y: cy + s.y, lx: cx + s.lx, ly: cy + s.ly, label: at(s.label, [cx, cy]) });
  });
  return { stars, hubs };
}

/** A small deterministic generator (Park–Miller), so the dust is identical on the server and the client. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A faint clump of uncharted dust (no labels, no lines): words still to come. */
function clump(cx: number, cy: number, seed: number, n = 5): SkyDust[] {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i) => ({
    x: +(cx + (rnd() - 0.5) * 30).toFixed(1),
    y: +(cy + (rnd() - 0.5) * 30).toFixed(1),
    r: i === 0 ? 1.5 : +(0.7 + rnd() * 0.5).toFixed(2),
    o: i === 0 ? 0.32 : +(0.12 + rnd() * 0.14).toFixed(2),
  }));
}

type Groups = ReadonlyArray<{ rootId: RootId; words: WordId[] }>;

/**
 * The desktop sky: systems across the open chart (`width` × `height`, the lens band included), the bottom-left
 * corner kept for the word card and uncharted dust down the far-right column.
 */
export function wideSkyLayout(width: number, height: number, groups: Groups): SkyLayout {
  const base = Math.round(Math.max(54, Math.min(60, Math.min(width, height) * 0.075)));
  const clusters = groups.map((g) => buildCluster(g.rootId, g.words, base, "wide"));
  let h = Math.max(height, 420);
  let result = settle(h);
  // Too short to fit without overlap: grow the chart rather than let anything touch.
  for (let tries = 0; !result.clear && tries < 16; tries++) {
    h += 40;
    result = settle(h);
  }
  const col = width - SKY.dustColumn / 2;
  const dust = [0.22, 0.5, 0.74].flatMap((f, i) => clump(col, SKY.banner.h + f * (h - SKY.banner.h - SKY.lens.h), 31 + i * 7));
  return { width, height: h, dust, ...place(clusters, result.centers) };

  function settle(H: number) {
    let first: ReturnType<typeof relax> | null = null;
    for (const anchors of WIDE_ANCHORS) {
      const r = relaxAt(H, anchors);
      if (r.clear) return r;
      first ??= r;
    }
    return first!;
  }

  function relaxAt(H: number, anchors: Readonly<Record<RootId, Pt>>) {
    const bounds: Box = { x0: 8, y0: SKY.edge, x1: width - SKY.dustColumn, y1: H - SKY.edge };
    // Only what the overlay really covers is kept clear: the card's corner, the lens pill, the banner and the key.
    const blocked: Box[] = [
      { x0: -1000, y0: H - SKY.lens.h - SKY.card.h, x1: SKY.card.w, y1: H + 1000 },
      { x0: width / 2 - SKY.lens.w / 2, y0: H - SKY.lens.h, x1: width / 2 + SKY.lens.w / 2, y1: H + 1000 },
      { x0: -1000, y0: -1000, x1: SKY.banner.w, y1: SKY.banner.h },
      { x0: width - SKY.key.w, y0: -1000, x1: width + 1000, y1: SKY.key.h },
    ];
    const start = clusters.map((cl) => [anchors[cl.rootId][0] * width, SKY.banner.h + anchors[cl.rootId][1] * (H - SKY.banner.h - SKY.lens.h)] as Pt);
    return relax(clusters, start, bounds, blocked);
  }
}

/** The phone sky: systems stacked down the page, alternating sides, each placed clear of every one above it. */
export function tallSkyLayout(width: number, groups: Groups): SkyLayout {
  const clusters = groups.map((g) => buildCluster(g.rootId, g.words, 52, "tall"));
  const gap = SKY.margin + 14;
  const placed: Array<{ p: Pt; box: Box; cl: Cluster }> = [];
  const centers: Pt[] = clusters.map((cl, i) => {
    const want = (i % 2 === 0 ? 0.42 : 0.58) * width;
    const x = Math.max(6 - cl.box.x0, Math.min(width - 6 - cl.box.x1, want));
    let y = 8 - cl.box.y0;
    // Slide down until no part touches any system above (systems may tuck into each other's empty corners).
    while (placed.some((q) => worstHit(cl, [x, y], q.cl, q.p, gap))) y += 4;
    placed.push({ p: [x, y], box: cl.box, cl });
    return [x, y] as Pt;
  });
  const bottom = placed.reduce((m, q) => Math.max(m, q.p[1] + q.box.y1), 120);
  const dust = clump(width * 0.5, bottom + 36, 47, 6);
  return { width, height: Math.round(bottom + 72), dust, ...place(clusters, centers) };
}

/* ---------- Lines ---------- */

/** A word's gold filament to its own root core: a thin taper, widest at the core, ending short of both glows. */
export function filament(hub: Pt, star: Pt): string {
  const dx = star[0] - hub[0];
  const dy = star[1] - hub[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const a = SKY.root.core + 3;
  const b = len - SKY.word.core - 3;
  const w0 = 0.95;
  const w1 = 0.28;
  const p = (t: number, w: number) => `${(hub[0] + ux * t + nx * w).toFixed(2)},${(hub[1] + uy * t + ny * w).toFixed(2)}`;
  return `M${p(a, w0)} L${p(b, w1)} L${p(b, -w1)} L${p(a, -w0)}Z`;
}

/** The orbit's open arc: around the top, leaving the gap under the core where the root's label sits. */
export function orbitArc(c: Pt, r: number): string {
  const g = (SKY.orbitGap * Math.PI) / 180;
  const a0 = Math.PI / 2 + g;
  const a1 = Math.PI / 2 - g;
  const x0 = c[0] + Math.cos(a0) * r;
  const y0 = c[1] + Math.sin(a0) * r;
  const x1 = c[0] + Math.cos(a1) * r;
  const y1 = c[1] + Math.sin(a1) * r;
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r} ${r} 0 1 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
}

function quad(a: Pt, ctrl: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * ctrl[0] + t * t * b[0], u * u * a[1] + 2 * u * t * ctrl[1] + t * t * b[1]];
}
const inside = (p: Pt, b: Box) => p[0] > b.x0 && p[0] < b.x1 && p[1] > b.y0 && p[1] < b.y1;

/**
 * The emerald arcs joining words that share a pattern, across their roots: one open chain through every word.
 * Each pair's arc is bowed whichever way keeps it off every root core and root label (and, where it can, off the
 * word labels and inside the chart); then the chain order with the lowest total cost wins, so a word reached
 * awkwardly from one side is reached from another instead.
 */
export function bridgeArcs(layout: SkyLayout, ids: readonly WordId[]): string[] {
  const stars = layout.stars.filter((s) => ids.includes(s.id)).sort((a, b) => a.x - b.x);
  if (stars.length < 2) return [];
  // Padded a little, so a curve can never clip a corner between two samples.
  const pad = (b: Box, m = 4): Box => ({ x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m });
  const hard: Box[] = layout.hubs.flatMap((h) => [
    pad(h.label),
    pad({ x0: h.x - SKY.root.halo, y0: h.y - SKY.root.halo, x1: h.x + SKY.root.halo, y1: h.y + SKY.root.halo }),
  ]);
  const soft: Box[] = layout.stars.map((s) => s.label);
  const BOWS = [-0.22, -0.12, -0.34, 0.12, 0.22, 0.34, -0.46, 0.46, -0.62, 0.62, -0.8, 0.8];
  // Scored on the same samples `arcEnters` checks, so a curve that clips a corner between samples can't slip by.
  const score = (d: string, base: number) => {
    let cost = base;
    samplePath(d, ARC_SAMPLES).forEach((p, q) => {
      if (q > ARC_END && q < ARC_SAMPLES - ARC_END && hard.some((z) => inside(p, z))) cost += 100;
      cost += soft.filter((z) => inside(p, z)).length * SOFT;
      if (p[1] < 0 || p[1] > layout.height || p[0] < 0 || p[0] > layout.width) cost += 25;
    });
    return cost;
  };

  const arc = (i: number, j: number): { d: string; cost: number } => {
    const a: Pt = [stars[i].x, stars[i].y];
    const b: Pt = [stars[j].x, stars[j].y];
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // The normal that points up the screen, so a negative bow lifts the arc.
    let nx = -(b[1] - a[1]) / len;
    let ny = (b[0] - a[0]) / len;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    let best = { cost: Infinity, ctrl: [mx, my] as Pt };
    BOWS.forEach((bow, k) => {
      const lift = -Math.sign(bow) * Math.min(170, Math.abs(bow) * len);
      const ctrl: Pt = [mx + nx * lift, my + ny * lift];
      const cost = score(`M${f(a)} Q${f(ctrl)} ${f(b)}`, k * 0.01 + len * 0.002);
      if (cost < best.cost) best = { cost, ctrl };
    });
    const c = best.ctrl;
    const simple = { cost: best.cost, d: `M${f(a)} Q${f(c)} ${f(b)}` };
    if (best.cost < SOFT) return simple;
    // Every bow touches a label (or worse): route smoothly through one free waypoint instead (a Catmull-Rom curve).
    let detour = simple;
    for (let wx = 20; wx < layout.width; wx += 36)
      for (let wy = 20; wy < layout.height; wy += 36) {
        const d = viaPath(a, [wx, wy], b);
        const cost = score(d, 0.5 + (Math.hypot(wx - a[0], wy - a[1]) + Math.hypot(b[0] - wx, b[1] - wy)) * 0.002);
        if (cost < detour.cost) detour = { cost, d };
      }
    return detour;
  };

  // Every pair's best arc, once (at most five words share a pattern, so every chain order is cheap to try).
  const n = stars.length;
  const pair: Array<Array<{ d: string; cost: number }>> = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pair[i][j] = pair[j][i] = arc(i, j);
  let bestOrder: number[] = stars.map((_, i) => i);
  let bestCost = Infinity;
  const walk = (order: number[], used: boolean[], cost: number) => {
    if (cost >= bestCost) return;
    if (order.length === n) {
      // An open chain read either way is the same chain: keep the one that starts further left.
      if (order[0] < order[n - 1] || n === 1) {
        bestCost = cost;
        bestOrder = [...order];
      }
      return;
    }
    for (let k = 0; k < n; k++) {
      if (used[k]) continue;
      used[k] = true;
      order.push(k);
      walk(order, used, cost + (order.length > 1 ? pair[order[order.length - 2]][k].cost : 0));
      order.pop();
      used[k] = false;
    }
  };
  walk([], Array(n).fill(false), 0);
  return bestOrder.slice(0, -1).map((i, k) => {
    const j = bestOrder[k + 1];
    const seg = pair[i][j];
    // Written from the earlier word to the later one, so the arc draws along the chain.
    return i < j ? seg.d : reverseQuad(seg.d);
  });
}

const f = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

/** A smooth curve from a through w to b (two cubic legs of a Catmull-Rom spline). */
function viaPath(a: Pt, w: Pt, b: Pt): string {
  const c1: Pt = [a[0] + (w[0] - a[0]) / 6, a[1] + (w[1] - a[1]) / 6];
  const c2: Pt = [w[0] - (b[0] - a[0]) / 6, w[1] - (b[1] - a[1]) / 6];
  const c3: Pt = [w[0] + (b[0] - a[0]) / 6, w[1] + (b[1] - a[1]) / 6];
  const c4: Pt = [b[0] - (b[0] - w[0]) / 6, b[1] - (b[1] - w[1]) / 6];
  return `M${f(a)} C${f(c1)} ${f(c2)} ${f(w)} C${f(c3)} ${f(c4)} ${f(b)}`;
}

/** The points of a path written by `bridgeArcs` (`M p Q c p` or `M p C c c p C c c p`). */
function pathLegs(d: string): { start: Pt; legs: Pt[][] } {
  const tokens = d.match(/[MQC]|-?\d+(\.\d+)?/g)!;
  let start: Pt = [0, 0];
  const legs: Pt[][] = [];
  let i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i++];
    const take = (k: number) => Array.from({ length: k }, () => [Number(tokens[i++]), Number(tokens[i++])] as Pt);
    if (cmd === "M") start = take(1)[0];
    else if (cmd === "Q") legs.push(take(2));
    else if (cmd === "C") legs.push(take(3));
  }
  return { start, legs };
}

/** `n` evenly spaced (in t) points along a path written by `bridgeArcs`. */
export function samplePath(d: string, n: number): Pt[] {
  const { start, legs } = pathLegs(d);
  const out: Pt[] = [];
  for (let q = 0; q <= n; q++) {
    const T = (q / n) * legs.length;
    const k = Math.min(legs.length - 1, Math.floor(T));
    const t = T - k;
    const p0 = k === 0 ? start : legs[k - 1][legs[k - 1].length - 1];
    const leg = legs[k];
    if (leg.length === 2) out.push(quad(p0, leg[0], leg[1], t));
    else {
      const u = 1 - t;
      out.push([
        u * u * u * p0[0] + 3 * u * u * t * leg[0][0] + 3 * u * t * t * leg[1][0] + t * t * t * leg[2][0],
        u * u * u * p0[1] + 3 * u * u * t * leg[0][1] + 3 * u * t * t * leg[1][1] + t * t * t * leg[2][1],
      ]);
    }
  }
  return out;
}

/** The same path, written from its other end. */
function reverseQuad(d: string): string {
  const { start, legs } = pathLegs(d);
  const ends = [start, ...legs.map((l) => l[l.length - 1])];
  let out = `M${f(ends[ends.length - 1])}`;
  for (let k = legs.length - 1; k >= 0; k--) {
    const leg = legs[k];
    const to = ends[k];
    out += leg.length === 2 ? ` Q${f(leg[0])} ${f(to)}` : ` C${f(leg[1])} ${f(leg[0])} ${f(to)}`;
  }
  return out;
}

/** Samples along an arc, and how many at each end are ignored (they sit inside the two words' own glows). */
const ARC_SAMPLES = 60;
const ARC_END = 4;
/** The cost of one arc sample inside a word label (a root core or label costs 100). */
const SOFT = 4;

/** Whether an arc (as `bridgeArcs` writes it) enters a box, ignoring its two ends. */
export function arcEnters(d: string, box: Box): boolean {
  return samplePath(d, ARC_SAMPLES).some((p, q) => q > ARC_END && q < ARC_SAMPLES - ARC_END && inside(p, box));
}
