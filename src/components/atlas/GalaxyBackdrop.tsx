/**
 * The Atlas's own sky, fixed and full-bleed behind the open star chart (it covers the shared `SkyLayer` while the
 * Atlas is on screen). Three layers, all static paint or compositor-only motion:
 * - a soft diagonal galactic band, lower left to upper right (midnight sapphire with a faint lunar-gold core in
 *   Eclipse Observatory, a whisper of warm parchment gold in Daylight Astrolabe), from static gradients only;
 * - 70 deterministic micro-stars in three magnitudes (the brightest 8 with a faint halo), each breathing on its
 *   own 4.5–10s clock;
 * - two ultra-fine concentric coordinate arcs turning once every 160s behind the band.
 * Decorative, never interactive, and perfectly still under reduced motion (`globals.css`).
 */

/** A small deterministic generator (Park–Miller), so the stars are identical on the server and the client. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

interface GalaxyStar {
  x: number;
  y: number;
  r: number;
  lo: number;
  hi: number;
  halo: boolean;
  dur: number;
  delay: number;
}

/** Stars cluster gently toward the band (a diagonal), so the galaxy reads as an arm, not noise. */
function galaxyStars(seed: number, diagonal: (t: number) => [number, number]): GalaxyStar[] {
  const rnd = seeded(seed);
  return Array.from({ length: 70 }, (_, i) => {
    const near = i % 3 !== 0;
    const [bx, by] = diagonal(rnd());
    const x = near ? bx + (rnd() - 0.5) * 34 : rnd() * 100;
    const y = near ? by + (rnd() - 0.5) * 30 : rnd() * 100;
    const mag = i < 8 ? 2 : i % 4 === 0 ? 1 : 0;
    const dur = +(4.5 + rnd() * 5.5).toFixed(2);
    const lo = +(mag === 2 ? 0.45 : mag === 1 ? 0.24 : 0.14).toFixed(2);
    return {
      x: +Math.min(99.5, Math.max(0.5, x)).toFixed(2),
      y: +Math.min(99.5, Math.max(0.5, y)).toFixed(2),
      r: [0.6, 1, 1.6][mag],
      lo,
      hi: +(lo + 0.26 + rnd() * 0.14).toFixed(2),
      halo: mag === 2,
      dur,
      delay: -+(rnd() * dur).toFixed(2),
    };
  });
}

const WIDE_STARS = galaxyStars(19, (t) => [8 + t * 84, 88 - t * 74]);
const NARROW_STARS = galaxyStars(23, (t) => [18 + t * 64, 96 - t * 90]);

function Stars({ stars, className }: { stars: GalaxyStar[]; className: string }) {
  return (
    <div className={className} style={{ opacity: "var(--galaxy-star-k)" }}>
      {stars.map((s, i) => (
        <span
          key={i}
          className="galaxy-twinkle absolute block"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            animationDuration: `${s.dur}s`,
            animationDelay: `${s.delay}s`,
            ["--lo" as string]: s.lo,
            ["--hi" as string]: s.hi,
            opacity: s.lo,
          }}
          data-qa="galaxy-star"
        >
          {s.halo ? <i className="absolute block size-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--ink) 22%, transparent), transparent 70%)" }} /> : null}
          <i className="absolute block -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" style={{ width: s.r * 2, height: s.r * 2 }} />
        </span>
      ))}
    </div>
  );
}

/** Two concentric fine arcs with a degree scale on the outer one, centred off screen at the lower left. */
function CoordinateRings() {
  const ticks = Array.from({ length: 120 }, (_, i) => {
    const a = (i * 3 * Math.PI) / 180;
    const len = i % 15 === 0 ? 14 : i % 5 === 0 ? 8 : 4;
    return `M${(Math.cos(a) * 1000).toFixed(1)},${(Math.sin(a) * 1000).toFixed(1)}L${(Math.cos(a) * (1000 - len)).toFixed(1)},${(Math.sin(a) * (1000 - len)).toFixed(1)}`;
  }).join("");
  return (
    <div className="galaxy-drift absolute top-[62%] left-[6%] size-[150vmax] -translate-x-1/2 -translate-y-1/2" data-qa="galaxy-rings">
      <svg viewBox="-1002 -1002 2004 2004" className="h-full w-full overflow-visible">
        <g fill="none" stroke="var(--ink)" style={{ strokeOpacity: "var(--galaxy-ring-o)" }}>
          <circle r={1000} vectorEffect="non-scaling-stroke" />
          <path d={ticks} vectorEffect="non-scaling-stroke" />
          <circle r={880} vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
    </div>
  );
}

export function GalaxyBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg" data-qa="galaxy">
      <div
        className="absolute top-1/2 left-1/2 h-[64vmax] w-[170vmax] -translate-x-1/2 -translate-y-1/2 -rotate-[24deg] max-sm:-rotate-[64deg]"
        style={{
          background:
            "radial-gradient(ellipse 34% 26% at 50% 50%, var(--galaxy-dust), transparent 72%), radial-gradient(ellipse 50% 48% at 50% 50%, var(--galaxy-band), transparent 74%)",
        }}
        data-qa="galaxy-band"
      />
      <CoordinateRings />
      <Stars stars={WIDE_STARS} className="absolute inset-0 hidden sm:block" />
      <Stars stars={NARROW_STARS} className="absolute inset-0 sm:hidden" />
    </div>
  );
}
