"use client";

import { LayoutGroup, motion } from "framer-motion";
import { useId, useMemo, useState, type ReactNode } from "react";
import { ArabicRoles, ArabicText } from "@/components/ceramic";
import { useMotionAllowed } from "@/components/observatory/Celestial";
import { fillTemplate } from "@/data/copy";
import { wordLetterRoles } from "@/data/entities/patterns";
import { wordTransliteration } from "@/data/entities/wordRef";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { ATLAS_UI, CODEX_UI } from "@/data/promptTemplates";
import type { RootId, WordId } from "@/data/types";
import { LENS_IDS, type LensId } from "@/engine/plates";
import { useElementSize } from "@/hooks/useElementSize";
import { cn } from "@/lib/cn";
import { EASE_SETTLE } from "@/lib/motion";
import { SKY, bridgeArcs, filament, orbitArc, tallSkyLayout, wideSkyLayout, type SkyLayout } from "./atlasLayout";

export const LENS_LABEL: Record<LensId, string> = {
  all: ATLAS_UI.lensAll,
  action: CODEX_UI.slotAction,
  person: CODEX_UI.slotPerson,
  place: CODEX_UI.slotPlace,
  result: CODEX_UI.slotResult,
};

/**
 * What the sky is showing. At rest every system is lit. A lens or a plate lights a set of words (and their root
 * cores), recedes the rest, and says how the lit words are drawn: emerald halos and arcs for a shared pattern,
 * a gold ring for a story's words. Gold filaments always join a word to its own root, never anything else.
 */
export interface SkyFocus {
  /** The words lit; null = every word at rest. */
  lit: ReadonlySet<WordId> | null;
  /** The root cores lit; null = every core at rest. */
  roots: ReadonlySet<RootId> | null;
  /** Lit words take emerald halos (a pattern lens or a pattern plate). */
  emerald: boolean;
  /** Lit words joined by emerald arcs across their roots (one shared pattern). */
  bridge: WordId[];
  /** Lit words ringed in gold (a story plate: the words of that story). */
  ring: boolean;
  /** Redraws the arcs when the focus changes. */
  key: string;
}

/** The root's letters as the sky writes them: spaced with a middle dot (`ك · ت · ب`). */
export const rootSpaced = (rootId: RootId) => ROOTS[rootId].letters.join(" · ");

export function wordAria(id: WordId) {
  return fillTemplate(ATLAS_UI.hearWord, { translit: wordTransliteration(id), meaning: WORDS[id].english.split(" / ")[0] });
}

interface SkyProps {
  groups: ReadonlyArray<{ rootId: RootId; words: WordId[] }>;
  focus: SkyFocus;
  selected: WordId | null;
  playing: string | null;
  onTap: (id: WordId) => void;
  variant: "wide" | "tall";
  /** Pinned over the chart (the banner, the key, the lens, the docked card on desktop). */
  overlay?: ReactNode;
}

/** Recent layouts by size and charted words: the same sky keeps the same layout object across renders. */
const LAYOUTS = new Map<string, SkyLayout>();
function skyLayout(variant: "wide" | "tall", width: number, height: number, groups: SkyProps["groups"]): SkyLayout {
  const key = `${variant}|${width}|${variant === "wide" ? height : 0}|${groups.map((g) => `${g.rootId}:${g.words.join(".")}`).join("|")}`;
  let layout = LAYOUTS.get(key);
  if (!layout) {
    layout = variant === "wide" ? wideSkyLayout(width, height, groups) : tallSkyLayout(width, groups);
    if (LAYOUTS.size >= 12) LAYOUTS.delete(LAYOUTS.keys().next().value!);
    LAYOUTS.set(key, layout);
  }
  return layout;
}

/**
 * The Living Word Atlas, drawn straight on the open sky (no panel): each root a star system (a radiant gold core
 * with its letters and meaning beneath it, its words as stars on the upper arc of a hairline orbit, each joined
 * to the core by a tapered gold filament), placed by `atlasLayout` so no label ever meets another or a line.
 */
export function WordSky({ groups, focus, selected, playing, onTap, variant, overlay }: SkyProps) {
  const [box, size] = useElementSize<HTMLDivElement>();
  const layout = size.width === 0 || (variant === "wide" && size.height === 0) ? null : skyLayout(variant, size.width, size.height, groups);

  // The column is measured (outer); a chart that needs more height than the column (a narrow window) grows the
  // inner sky, overlays and all, and the page scrolls: the sky never scrolls inside a box.
  const height = variant === "tall" ? (layout?.height ?? 640) : layout ? Math.max(size.height, layout.height) : undefined;
  return (
    <div ref={box} className={cn("w-full", variant === "wide" ? "h-full min-h-[560px]" : "")} style={variant === "tall" ? { height } : undefined}>
      <div className="relative w-full" style={{ height: height ?? "100%" }} data-qa="word-sky" data-variant={variant}>
        {layout ? <Chart layout={layout} focus={focus} selected={selected} playing={playing} onTap={onTap} variant={variant} /> : null}
        {overlay}
      </div>
    </div>
  );
}

function Chart({ layout, focus, selected, playing, onTap, variant }: Omit<SkyProps, "groups" | "overlay"> & { layout: SkyLayout }) {
  const moving = useMotionAllowed();
  const uid = useId().replace(/:/g, "");
  const [ripple, setRipple] = useState<{ id: WordId; n: number } | null>(null);
  const hubOf = new Map(layout.hubs.map((h) => [h.rootId, h]));
  const wordLit = (id: WordId) => focus.lit === null || focus.lit.has(id);
  const rootLit = (r: RootId) => focus.roots === null || focus.roots.has(r);
  const focused = focus.lit !== null;
  // Routing the arcs searches many curves, so it runs only when the layout or the bridged words change.
  const bridgeKey = focus.bridge.join(",");
  const arcs = useMemo(() => (bridgeKey.includes(",") ? bridgeArcs(layout, bridgeKey.split(",") as WordId[]) : []), [layout, bridgeKey]);
  const draw = (i: number) =>
    moving
      ? { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 0.42, delay: 0.05 * i, ease: EASE_SETTLE } }
      : { initial: false as const };
  const fade = "transition-opacity duration-300 ease-out";

  const tap = (id: WordId) => {
    setRipple((r) => ({ id, n: (r?.n ?? 0) + 1 }));
    onTap(id);
  };

  return (
    <div className="relative" style={{ width: layout.width, height: layout.height }}>
      <svg className="absolute inset-0 overflow-visible" width={layout.width} height={layout.height} aria-hidden>
        <defs>
          <radialGradient id={`${uid}-root`}>
            <stop offset="0" style={{ stopColor: "var(--gold)", stopOpacity: 0.34 }} />
            <stop offset="0.42" style={{ stopColor: "var(--gold)", stopOpacity: 0.12 }} />
            <stop offset="1" style={{ stopColor: "var(--gold)", stopOpacity: 0 }} />
          </radialGradient>
          <radialGradient id={`${uid}-gold`}>
            <stop offset="0" style={{ stopColor: "var(--gold)", stopOpacity: 0.3 }} />
            <stop offset="1" style={{ stopColor: "var(--gold)", stopOpacity: 0 }} />
          </radialGradient>
          <radialGradient id={`${uid}-em`}>
            <stop offset="0" style={{ stopColor: "var(--em)", stopOpacity: 0.5 }} />
            <stop offset="1" style={{ stopColor: "var(--em)", stopOpacity: 0 }} />
          </radialGradient>
        </defs>

        {layout.dust.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="var(--ink)" fillOpacity={d.o} data-qa="sky-dust" />
        ))}

        {layout.hubs.map((h) => (
          <path
            key={h.rootId}
            d={orbitArc([h.x, h.y], h.r)}
            fill="none"
            stroke="var(--ink)"
            strokeOpacity={0.12}
            className={fade}
            style={{ opacity: rootLit(h.rootId) ? 1 : 0.4 }}
            data-qa="sky-orbit"
          />
        ))}

        {layout.stars.map((s) => {
          const h = hubOf.get(s.rootId)!;
          const lit = wordLit(s.id) && rootLit(s.rootId);
          return (
            <path
              key={s.id}
              d={filament([h.x, h.y], [s.x, s.y])}
              fill="var(--gold)"
              className="transition-[fill-opacity] duration-300 ease-out"
              style={{ fillOpacity: focused ? (lit ? 0.56 : 0.1) : 0.42 }}
              data-qa="sky-filament"
              data-word={s.id}
              data-lit={lit ? "1" : "0"}
            />
          );
        })}

        {arcs.map((d, i) => (
          <g key={`${focus.key}-${i}`} data-qa="sky-bridge">
            <motion.path d={d} fill="none" stroke="var(--em)" strokeOpacity={0.78} strokeWidth={1.4} strokeLinecap="round" {...draw(i)} />
            {moving ? <path d={d} pathLength={1} fill="none" stroke="var(--em)" strokeWidth={2.4} strokeLinecap="round" className="bridge-glint" style={{ animationDelay: `${0.5 + i * 0.35}s` }} /> : null}
          </g>
        ))}

        {layout.hubs.map((h) => (
          <g key={h.rootId} className={fade} style={{ opacity: rootLit(h.rootId) ? 1 : 0.4 }} data-qa="root-core" data-root={h.rootId}>
            <circle cx={h.x} cy={h.y} r={SKY.root.halo} fill={`url(#${uid}-root)`} />
            <path d={`M${h.x - 27},${h.y} L${h.x},${h.y - 0.7} L${h.x + 27},${h.y} L${h.x},${h.y + 0.7}Z`} fill="var(--gold)" fillOpacity={0.5} />
            <circle cx={h.x} cy={h.y} r={SKY.root.core} fill="var(--gold)" />
          </g>
        ))}

        {layout.stars.map((s) => {
          const lit = wordLit(s.id);
          const emerald = focus.emerald && focused && lit;
          return (
            <g key={s.id} className={fade} style={{ opacity: lit ? 1 : 0.28 }} data-qa="word-star" data-word={s.id}>
              {focus.ring && focused && lit ? (
                <>
                  <circle cx={s.x} cy={s.y} r={19} fill="none" stroke="var(--gold)" strokeOpacity={0.2} strokeWidth={3} />
                  <circle cx={s.x} cy={s.y} r={15} fill="none" stroke="var(--gold)" strokeOpacity={0.75} strokeWidth={1.1} data-qa="story-ring" />
                </>
              ) : null}
              {selected === s.id ? <circle cx={s.x} cy={s.y} r={16} fill="none" stroke="var(--gold)" strokeOpacity={0.6} /> : null}
              <circle cx={s.x} cy={s.y} r={emerald ? SKY.word.glow + 3 : SKY.word.glow} fill={`url(#${uid}-${emerald ? "em" : "gold"})`} />
              <circle cx={s.x} cy={s.y} r={SKY.word.core} fill="var(--gold)" />
            </g>
          );
        })}
      </svg>

      {layout.hubs.map((h) => (
        <span
          key={h.rootId}
          className={cn("pointer-events-none absolute flex -translate-x-1/2 flex-col items-center", fade)}
          style={{ left: h.x, top: h.label.y0, width: h.label.x1 - h.label.x0, opacity: rootLit(h.rootId) ? 1 : 0.4 }}
          data-qa="root-label"
          data-root={h.rootId}
        >
          <ArabicText className="text-[21px] whitespace-nowrap text-gold">{rootSpaced(h.rootId)}</ArabicText>
          <span className="-mt-1.5 text-[12px] font-semibold tracking-[0.02em] text-mut">{ROOTS[h.rootId].core}</span>
        </span>
      ))}

      {layout.stars.map((s) => {
        const lit = wordLit(s.id);
        return (
          <span
            key={s.id}
            aria-hidden
            className={cn("pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap", fade)}
            style={{ left: s.lx, top: s.ly, opacity: lit ? 1 : 0.28 }}
            data-qa="sky-label"
            data-word={s.id}
          >
            <ArabicRoles
              roles={wordLetterRoles(s.id)}
              show={focused && lit ? (WORDS[s.id].pattern ? ["root", "pattern"] : ["root"]) : []}
              className={cn("text-ink", variant === "wide" ? "text-[22px]" : "text-[21px]")}
            />
          </span>
        );
      })}

      {layout.stars.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => tap(s.id)}
          aria-label={wordAria(s.id)}
          aria-pressed={selected === s.id}
          className="absolute size-11 rounded-full text-gold outline-offset-0 focus-visible:outline-2 focus-visible:outline-ink"
          style={{ left: s.x - 22, top: s.y - 22 }}
          data-qa="sky-star"
          data-word={s.id}
          data-lit={wordLit(s.id) ? "1" : "0"}
          data-playing={playing === s.id ? "1" : undefined}
        >
          {moving && ripple?.id === s.id ? (
            <span key={ripple.n} aria-hidden>
              <span className="sky-ripple" />
              <span className="sky-ripple sky-ripple-late" onAnimationEnd={() => setRipple(null)} />
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/** The Pattern Lens: All words | Action | Person | Place | Result, with a sliding pill. */
export function LensPill({ lens, onLens, className }: { lens: LensId; onLens: (id: LensId) => void; className?: string }) {
  return (
    <LayoutGroup id="pattern-lens">
      <div role="group" aria-label={ATLAS_UI.lensLabel} className={cn("glass flex w-max items-center gap-0.5 rounded-full p-1", className)} data-qa="pattern-lens">
        {LENS_IDS.map((id) => {
          const on = lens === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onLens(id)}
              aria-pressed={on}
              className={cn("relative flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors duration-200", on ? "text-ink" : "text-mut hover:text-ink")}
              data-qa={`lens-${id}`}
            >
              {on ? (
                <motion.span
                  layoutId="lens-pill"
                  aria-hidden
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className={cn("absolute inset-0 rounded-full", id === "all" ? "bg-[var(--ind)] shadow-[var(--ind-sh)]" : "bg-em-tint shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--em)_38%,transparent)]")}
                />
              ) : null}
              <span className="relative z-[1]">{LENS_LABEL[id]}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

/** "● Root" alone, for a lit set with no pattern letters (the Action lens: plain verbs). */
export function RootOnlyKey({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-xs font-semibold text-mut", className)} data-qa="root-key">
      <span aria-hidden className="size-2.5 rounded-full bg-gold" />
      {ATLAS_UI.rootKey}
    </span>
  );
}
