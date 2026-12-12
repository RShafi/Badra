/**
 * The Atlas: plates from real progress, the Unassisted Eye signal and the word sky's layout (no overlaps).
 * Run: npx tsx scripts/test-atlas.ts. Pure Node: no browser, no timers. Exits non-zero on any failure.
 */
import assert from "node:assert/strict";
import { arcEnters, boxesHit, bridgeArcs, samplePath, tallSkyLayout, wideSkyLayout, SKY, type Box, type SkyLayout } from "../src/components/atlas/atlasLayout";
import { WORDS } from "../src/data/mvpLexicon";
import type { LessonId, WordId } from "../src/data/types";
import { completeLesson, createInitialState, type LessonSessionSignals } from "../src/engine/gameState";
import type { GameState } from "../src/engine/gameTypes";
import { chartedByRoot, LENS_IDS, lensOf, plateStatuses, SKY_WORD_IDS, type PlateId } from "../src/engine/plates";
import { normalizeState } from "../src/store/storage";

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${(err as Error).message.split("\n").join("\n       ")}`);
  }
}

const PATH: LessonId[] = ["L1-1", "L1-2", "L1-3", "L1-P", "L2-1", "L2-2", "L2-3", "L2-4", "L2-P"];
const T0 = Date.UTC(2026, 0, 5, 9);
const quiet: LessonSessionSignals = { cleanRun: true, rootLensCount: 0, boostActiveAtStart: false };
const lensOn: LessonSessionSignals = { ...quiet, cleanRun: false, rootLensCount: 2 };

function run(n: number, session?: (id: LessonId) => LessonSessionSignals | undefined): GameState {
  let s = createInitialState();
  PATH.slice(0, n).forEach((id, i) => {
    const r = completeLesson(s, id, T0 + i * 3_600_000, {}, session?.(id));
    if (!r.ok) throw new Error(r.reason);
    s = r.state;
  });
  return s;
}

function withAlmTier(s: GameState, tier: 0 | 1 | 2 | 3): GameState {
  const alm = s.mastery.roots.alm;
  assert.ok(alm, "alm has a mastery entry once taught");
  return { ...s, mastery: { ...s.mastery, roots: { ...s.mastery.roots, alm: { ...alm, peakTier: tier } } } };
}

const byId = (s: GameState) => Object.fromEntries(plateStatuses(s).map((p) => [p.id, p])) as Record<PlateId, ReturnType<typeof plateStatuses>[number]>;

console.log("Atlas plates");

test("a fresh learner has no charted words and no plates", () => {
  const s = createInitialState();
  assert.equal(chartedByRoot(s).length, 0);
  assert.equal(plateStatuses(s).filter((p) => p.earned).length, 0);
  assert.equal(byId(s).firstLight.next, "L1-1");
});

test("the sky charts only rooted words a lesson teaches (19), never bab", () => {
  assert.equal(SKY_WORD_IDS.length, 19);
  assert.ok(!SKY_WORD_IDS.includes("bab" as WordId));
  const all = run(9);
  assert.deepEqual(
    chartedByRoot(all).map((g) => [g.rootId, g.words.length]),
    [
      ["ktb", 5],
      ["fth", 4],
      ["alm", 4],
      ["hfz", 3],
      ["nzr", 3],
    ],
  );
});

test("the brief's scenario (through L2-3, ʿ-l-m at 3★): 5 of 8, Person 4 of 5 next in 2-4, Courtyard opens in 2-P", () => {
  const p = byId(withAlmTier(run(7), 3));
  const earned = Object.values(p).filter((x) => x.earned).map((x) => x.id);
  assert.deepEqual(earned, ["firstLight", "rootAwakened", "spacesPlaces", "chapterOneEclipse", "fixedStar"]);
  assert.equal(p.fixedStar.rootId, "alm");
  assert.deepEqual([p.personPattern.done, p.personPattern.total, p.personPattern.next], [4, 5, "L2-4"]);
  assert.equal(p.courtyardReader.next, "L2-P");
  assert.equal(p.unassistedEye.earned, false);
});

test("earned plates point at no next lesson; spotlights carry their words", () => {
  const p = byId(withAlmTier(run(9), 3));
  for (const plate of Object.values(p)) if (plate.earned) assert.equal(plate.next, null, plate.id);
  assert.equal(p.spacesPlaces.bridge, "place");
  assert.ok(p.spacesPlaces.words.every((id) => lensOf(WORDS[id]) === "place"));
  assert.ok(p.personPattern.words.every((id) => lensOf(WORDS[id]) === "person"));
  assert.ok(p.chapterOneEclipse.words.length > 0);
});

test("Fixed Star follows the best root's peak tier and needs 3★", () => {
  const two = byId(withAlmTier(run(7), 2)).fixedStar;
  assert.deepEqual([two.earned, two.done, two.total], [false, 2, 3]);
  const three = byId(withAlmTier(run(7), 3)).fixedStar;
  assert.equal(three.earned, true);
});

test("Unassisted Eye: a first story read with the Root lens never on counts; a lens tap or a replay does not", () => {
  const read = run(4, (id) => (id === "L1-P" ? quiet : undefined));
  assert.deepEqual(read.unassistedStoryIds, ["L1-P"]);
  assert.equal(byId(read).unassistedEye.earned, true);
  const lens = run(4, (id) => (id === "L1-P" ? lensOn : undefined));
  assert.deepEqual(lens.unassistedStoryIds, []);
  // A replay saves nothing, even read with the lens off.
  const replay = completeLesson(lens, "L1-P", T0 + 99 * 3_600_000, {}, quiet);
  assert.ok(replay.ok);
  if (replay.ok) assert.deepEqual(replay.state.unassistedStoryIds, []);
  // A regular lesson read with the lens off is not a story.
  const lesson = run(1, () => quiet);
  assert.deepEqual(lesson.unassistedStoryIds, []);
});

test("storage keeps only completed stories in unassistedStoryIds", () => {
  const s = run(4);
  const restored = normalizeState({ ...s, unassistedStoryIds: ["L1-P", "L2-P", "L1-1", 7] });
  assert.deepEqual(restored.unassistedStoryIds, ["L1-P"]);
  const old = normalizeState({ ...s, unassistedStoryIds: undefined });
  assert.deepEqual(old.unassistedStoryIds, []);
});

console.log("Word sky layout");

type Named = Box & { name: string };
const sq = (x: number, y: number, r: number, name: string): Named => ({ name, x0: x - r, y0: y - r, x1: x + r, y1: y + r });

/** Everything that must never touch anything else: word labels, root labels, word glows and root halos. */
function parts(l: SkyLayout): Named[] {
  return [
    ...l.hubs.flatMap((h) => [{ name: `root-label:${h.rootId}`, ...h.label }, sq(h.x, h.y, SKY.root.halo, `root-core:${h.rootId}`)]),
    ...l.stars.flatMap((s) => [{ name: `label:${s.id}`, ...s.label }, sq(s.x, s.y, SKY.word.glow, `star:${s.id}`)]),
  ];
}
function overlaps(list: Named[]): string[] {
  const hits: string[] = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (boxesHit(list[i], list[j])) hits.push(`${list[i].name} x ${list[j].name}`);
  return hits;
}
const inside = (p: readonly [number, number], b: Box) => p[0] > b.x0 && p[0] < b.x1 && p[1] > b.y0 && p[1] < b.y1;

/** The desktop charts the sky really gets (measured at 1440x900 and 1280x800), a near size and a narrower window. */
const WIDE = [
  [881, 752],
  [881, 750],
  [777, 652],
  [777, 650],
  [700, 600],
] as const;
const progressions = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ n, groups: chartedByRoot(run(n)) }));
const layouts = [
  ...WIDE.flatMap(([w, h]) => progressions.map(({ n, groups }) => ({ tag: `${w}x${h} after ${n}`, l: wideSkyLayout(w, h, groups), wide: true }))),
  ...progressions.map(({ n, groups }) => ({ tag: `phone after ${n}`, l: tallSkyLayout(358, groups), wide: false })),
];

test("no label, star or root core touches another, at every size and stage", () => {
  for (const { tag, l } of layouts) assert.deepEqual(overlaps(parts(l)), [], tag);
});

test("desktop sky: everything stays inside the chart and clear of the card, lens pill, banner and key", () => {
  for (const { tag, l, wide } of layouts) {
    if (!wide) continue;
    const H = l.height;
    const kept: Named[] = [
      { name: "card", x0: -1000, y0: H - SKY.lens.h - SKY.card.h, x1: SKY.card.w, y1: H + 1000 },
      { name: "lens", x0: l.width / 2 - SKY.lens.w / 2, y0: H - SKY.lens.h, x1: l.width / 2 + SKY.lens.w / 2, y1: H + 1000 },
      { name: "banner", x0: -1000, y0: -1000, x1: SKY.banner.w, y1: SKY.banner.h },
      { name: "key", x0: l.width - SKY.key.w, y0: -1000, x1: l.width + 1000, y1: SKY.key.h },
    ];
    for (const b of parts(l)) {
      assert.ok(b.x0 >= 0 && b.x1 <= l.width - SKY.dustColumn + 0.5 && b.y0 >= 0 && b.y1 <= H, `${b.name} leaves the chart (${tag})`);
      for (const z of kept) assert.ok(!boxesHit(b, z), `${b.name} is under the ${z.name} (${tag})`);
    }
  }
});

test("the 1440x900 sky never grows, at any stage", () => {
  for (const { n, groups } of progressions) assert.equal(wideSkyLayout(881, 752, groups).height, 752, `after ${n}`);
});

test("phone sky: everything stays inside the width", () => {
  for (const { tag, l, wide } of layouts) if (!wide) for (const b of parts(l)) assert.ok(b.x0 >= 0 && b.x1 <= l.width, `${b.name} leaves the width (${tag})`);
});

test("gold filaments join each word to its own root only and cross no label", () => {
  for (const { tag, l } of layouts) {
    const labels = parts(l).filter((b) => b.name.includes("label"));
    for (const s of l.stars) {
      const hub = l.hubs.find((h) => h.rootId === s.rootId);
      assert.ok(hub, `${s.id} has its root's core`);
      for (let q = 1; q < 40; q++) {
        const t = q / 40;
        const p = [hub.x + (s.x - hub.x) * t, hub.y + (s.y - hub.y) * t] as const;
        const hit = labels.find((b) => inside(p, b));
        assert.ok(!hit, `${s.id}'s filament crosses ${hit?.name} (${tag})`);
      }
    }
  }
});

test("emerald arcs join a lens's words only, n words by n - 1 arcs, and never enter a root core or label", () => {
  for (const { tag, l } of layouts)
    for (const lens of LENS_IDS) {
      if (lens === "all") continue;
      const ids = l.stars.map((s) => s.id).filter((id) => lensOf(WORDS[id]) === lens);
      const arcs = bridgeArcs(l, ids);
      assert.equal(arcs.length, Math.max(0, ids.length - 1), `${lens} (${tag})`);
      const ends = new Set(l.stars.filter((s) => ids.includes(s.id)).map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`));
      for (const d of arcs) {
        const pts = samplePath(d, 2);
        for (const p of [pts[0], pts[2]]) assert.ok(ends.has(`${p[0].toFixed(1)},${p[1].toFixed(1)}`), `a ${lens} arc ends off its words (${tag})`);
        // Densely sampled (not just the router's own samples), so a curve clipping a corner is caught.
        const dense = samplePath(d, 1200).slice(80, 1121);
        for (const h of l.hubs) {
          assert.ok(!arcEnters(d, h.label) && !dense.some((p) => inside(p, h.label)), `a ${lens} arc crosses ${h.rootId}'s label (${tag})`);
          const core = sq(h.x, h.y, SKY.root.halo, "");
          assert.ok(!arcEnters(d, core) && !dense.some((p) => inside(p, core)), `a ${lens} arc crosses ${h.rootId}'s core (${tag})`);
        }
      }
    }
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
