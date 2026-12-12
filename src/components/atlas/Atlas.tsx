"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { ArabicRoles, CustomGlyph } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { useMotionAllowed } from "@/components/observatory/Celestial";
import { wordGloss } from "@/components/roots/codexData";
import { AudioWave } from "@/components/ui/AudioWave";
import { RoleKey } from "@/components/ui/RoleKey";
import { wordAudioKey } from "@/data/audioManifest";
import { fillTemplate } from "@/data/copy";
import { wordLetterRoles } from "@/data/entities/patterns";
import { wordTransliteration } from "@/data/entities/wordRef";
import { WORDS } from "@/data/mvpLexicon";
import { ATLAS_UI, CODEX_UI, PLATE_NAMES } from "@/data/promptTemplates";
import type { RootId, WordId } from "@/data/types";
import { TAB_MILESTONE } from "@/engine/milestones";
import { chartedByRoot, lensOf, plateStatuses, type LensId, type PlateId, type PlateStatus } from "@/engine/plates";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { PC_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { SHEET_SPRING } from "@/lib/motion";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";
import { GalaxyBackdrop } from "./GalaxyBackdrop";
import { PlateSheet, PlatesRail } from "./PlatesRail";
import { LENS_LABEL, LensPill, RootOnlyKey, WordSky, wordAria, type SkyFocus } from "./WordSky";

type View = "sky" | "plates";

/** Plates about a story: their words get a gold ring in the sky. */
const STORY_PLATES: ReadonlySet<PlateId> = new Set(["courtyardReader", "unassistedEye"]);

/**
 * What the sky lights (a spotlight wins; picking a lens clears it). The connection grammar is fixed: gold
 * filaments only ever join a word to its own root, emerald arcs only ever join words that share a pattern.
 * - A lens: its words with emerald halos, joined by emerald arcs across their roots.
 * - A pattern plate (Spaces & Places, The Person Pattern): the same, for the words that earned it.
 * - A chapter, root or mastery plate: the words that earned it and their root cores, with their own filaments.
 * - A story plate: the story's words, each ringed in gold, with their own filaments.
 */
function skyFocus(lens: LensId, plate: PlateStatus | null, charted: readonly WordId[]): SkyFocus {
  const rootsOf = (ids: readonly WordId[]) => new Set(ids.map((id) => WORDS[id].rootId).filter((r): r is RootId => r !== null));
  if (plate) {
    const pattern = plate.bridge !== null;
    return {
      lit: new Set(plate.words),
      roots: plate.rootId ? new Set([plate.rootId]) : rootsOf(plate.words),
      emerald: pattern,
      bridge: pattern ? plate.words.filter((id) => lensOf(WORDS[id]) === plate.bridge) : [],
      ring: STORY_PLATES.has(plate.id),
      key: `plate-${plate.id}`,
    };
  }
  if (lens === "all") return { lit: null, roots: null, emerald: false, bridge: [], ring: false, key: "all" };
  const words = charted.filter((id) => lensOf(WORDS[id]) === lens);
  return { lit: new Set(words), roots: rootsOf(words), emerald: true, bridge: words, ring: false, key: `lens-${lens}` };
}

/**
 * The Atlas (`/atlas`): an open-sky star chart on its own galaxy (no panel around it): every word charted so far
 * as a star in its root's system, read with a Pattern Lens, beside the eight Observatory plates earned from real
 * progress. Desktop: the sky (65%) and the plates rail (35%); a plate spotlights the words that earned it. Phone: a Sky | Plates switcher, a bottom lens bar, a word
 * sheet and a plate inspection sheet. Sound is tap-to-play only.
 */
export function Atlas() {
  const isPc = useMediaQuery(PC_QUERY);
  const devMode = useDevModeOn();
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const state = useBadraStore();
  const { playing, play } = useTapAudio();
  const [lens, setLens] = useState<LensId>("all");
  const [spot, setSpot] = useState<PlateId | null>(null);
  const [word, setWord] = useState<WordId | null>(null);
  const [view, setView] = useState<View>("sky");
  const [sheet, setSheet] = useState<PlateId | null>(null);

  useLessonKeys({ onEscape: word ? () => setWord(null) : spot ? () => setSpot(null) : undefined }, { enabled: sheet === null });

  if (!hydrated) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_clamp(360px,35%,500px)] lg:gap-6" aria-busy="true">
        <GalaxyBackdrop />
        <div className="min-h-96 lg:h-[calc(100dvh-160px)]">
          <span className="sr-only">Loading your Atlas</span>
        </div>
        <div className="glass hidden min-h-96 rounded-2xl lg:block" />
      </div>
    );
  }

  if (state.milestone < TAB_MILESTONE.atlas && !devMode) {
    return (
      <section className="glass flex max-w-xl items-start gap-4 rounded-2xl p-6" data-qa="atlas-gate">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-well text-ink">
          <CustomGlyph name="star" size={22} />
        </span>
        <div>
          <h1 className="text-[20px] font-extrabold tracking-[-0.02em] text-ink">{ATLAS_UI.gateTitle}</h1>
          <p className="mt-1 text-[15px] leading-relaxed text-mut">{ATLAS_UI.gateBody}</p>
        </div>
      </section>
    );
  }

  const groups = chartedByRoot(state);
  const charted = groups.flatMap((g) => g.words);
  const plates = plateStatuses(state);
  const plate = spot ? (plates.find((p) => p.id === spot) ?? null) : null;
  const focus = skyFocus(lens, plate, charted);
  const litWords = focus.lit ? charted.filter((id) => focus.lit!.has(id)) : [];
  // The key shows only where both colors are on screen; a lit set of plain verbs gets "● Root" alone.
  const key = focus.lit === null || litWords.length === 0 ? null : litWords.some((id) => WORDS[id].pattern) ? "both" : "root";

  const tapWord = (id: WordId) => {
    setWord(id);
    void play(id, [wordAudioKey(id)]);
  };
  const pickLens = (id: LensId) => {
    setLens(id);
    setSpot(null);
  };
  const spotlight = (id: PlateId) => {
    setSpot((s) => (s === id ? null : id));
    setLens("all");
  };

  const readout = (
    <p className="text-[14px] font-semibold text-mut" data-qa="atlas-readout">
      <span className="text-ink">{ATLAS_UI.title}</span>
      <span aria-hidden> · </span>
      {fillTemplate(charted.length === 1 ? ATLAS_UI.wordCharted : ATLAS_UI.wordsCharted, { count: String(charted.length) })}
      <span aria-hidden> · </span>
      {fillTemplate(groups.length === 1 ? ATLAS_UI.root : ATLAS_UI.roots, { count: String(groups.length) })}
    </p>
  );

  const banner = plate ? <SpotlightBanner plate={plate} onClear={() => setSpot(null)} /> : null;
  const keyNode = (
    <AnimatePresence initial={false}>
      {key ? (
        <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {key === "both" ? <RoleKey className="glass h-9 rounded-full px-3.5" /> : <RootOnlyKey className="glass h-9 rounded-full px-3.5" />}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
  const card = word ? (
    <WordCard key="card" wordId={word} playing={playing === word} onPlay={() => void play(word, [wordAudioKey(word)])} onClose={() => setWord(null)} docked={isPc} />
  ) : null;

  if (isPc) {
    return (
      <div className="flex flex-col gap-3" data-qa="atlas">
        <GalaxyBackdrop />
        <h1 className="sr-only">{ATLAS_UI.title}</h1>
        {readout}
        <div className="grid h-[calc(100dvh-148px)] min-h-[600px] grid-cols-[minmax(0,1fr)_clamp(360px,35%,500px)] gap-6">
          {/* The sky floats straight on the galaxy: no panel, no border. */}
          <section className="relative min-h-0" aria-label={ATLAS_UI.sky} data-qa="sky-region">
            <WordSky
              groups={groups}
              focus={focus}
              selected={word}
              playing={playing}
              onTap={tapWord}
              variant="wide"
              overlay={
                <>
                  <div className="pointer-events-none absolute inset-x-0 top-1 flex items-start justify-between gap-3">
                    <div className="pointer-events-auto">{banner ?? <p className="py-2 text-[13px] text-mut">{charted.length ? ATLAS_UI.tapHint : ATLAS_UI.moreRoots}</p>}</div>
                    <div className="pointer-events-auto">{keyNode}</div>
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
                    <LensPill lens={lens} onLens={pickLens} className="pointer-events-auto" />
                  </div>
                  <AnimatePresence>{card}</AnimatePresence>
                </>
              }
            />
          </section>
          <PlatesRail plates={plates} spotlight={spot} onPick={spotlight} variant="rail" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" data-qa="atlas">
      <GalaxyBackdrop />
      <h1 className="sr-only">{ATLAS_UI.title}</h1>
      {readout}
      <ViewSwitch view={view} onView={setView} />
      {view === "sky" ? (
        <>
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
            {banner ?? <p className="text-[13px] text-mut">{charted.length ? ATLAS_UI.tapHint : ATLAS_UI.moreRoots}</p>}
            {keyNode}
          </div>
          <section className={cn("-mx-1", word ? "pb-60" : "pb-20")} aria-label={ATLAS_UI.sky} data-qa="sky-region">
            <WordSky groups={groups} focus={focus} selected={word} playing={playing} onTap={tapWord} variant="tall" />
          </section>
          <div className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 px-3">
            <div className="no-scrollbar mx-auto max-w-full overflow-x-auto rounded-full">
              <LensPill lens={lens} onLens={pickLens} />
            </div>
          </div>
          <AnimatePresence>{card}</AnimatePresence>
        </>
      ) : (
        <PlatesRail plates={plates} spotlight={spot} onPick={setSheet} variant="gallery" />
      )}
      <PlateSheet
        plate={sheet ? (plates.find((p) => p.id === sheet) ?? null) : null}
        onClose={() => setSheet(null)}
        onSpotlight={(id) => {
          setSheet(null);
          setSpot(id);
          setLens("all");
          setWord(null);
          setView("sky");
          window.scrollTo({ top: 0 });
        }}
      />
    </div>
  );
}

function ViewSwitch({ view, onView }: { view: View; onView: (v: View) => void }) {
  return (
    <LayoutGroup id="atlas-view">
      <div role="group" aria-label={ATLAS_UI.switchLabel} className="grid grid-cols-2 rounded-full bg-well p-[3px]">
        {(["sky", "plates"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onView(v)}
            aria-pressed={view === v}
            className={cn("relative flex h-10 items-center justify-center rounded-full text-[14px] font-semibold transition-colors duration-200", view === v ? "text-ink" : "text-mut")}
            data-qa={`atlas-switch-${v}`}
          >
            {view === v ? (
              <motion.span layoutId="atlas-view-pill" aria-hidden transition={{ type: "spring", stiffness: 420, damping: 32 }} className="absolute inset-0 rounded-full bg-[var(--ind)] shadow-[var(--ind-sh)]" />
            ) : null}
            <span className="relative z-[1]">{v === "sky" ? ATLAS_UI.sky : ATLAS_UI.plates}</span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

function SpotlightBanner({ plate, onClear }: { plate: PlateStatus; onClear: () => void }) {
  return (
    <div className="glass flex h-9 max-w-[340px] items-center gap-1 rounded-full pr-1 pl-3.5 text-[13px] font-semibold text-ink" role="status" data-qa="spotlight-banner">
      <span className="size-2 shrink-0 rounded-full bg-gold" aria-hidden />
      <span className="ml-1.5 min-w-0 shrink-0 truncate">{fillTemplate(ATLAS_UI.showing, { plate: PLATE_NAMES[plate.id] })}</span>
      {plate.words.length === 0 ? <span className="hidden min-w-0 truncate font-normal text-mut sm:inline">· {ATLAS_UI.nothingYet}</span> : null}
      <span aria-hidden className="text-mut">
        ·
      </span>
      <button type="button" onClick={onClear} className="flex h-7 items-center rounded-full px-2.5 text-mut transition-colors hover:bg-hover hover:text-ink" data-qa="spotlight-clear">
        {ATLAS_UI.clear}
      </button>
    </div>
  );
}

/** A word's place in its family, as the Codex names it. */
function slotLabel(id: WordId): string | null {
  const w = WORDS[id];
  const lens = lensOf(w);
  if (lens) return LENS_LABEL[lens];
  if (w.role === "tool") return CODEX_UI.slotTool;
  return null;
}

/**
 * The tapped word: docked at the sky's bottom left on desktop, a sheet above the lens bar on the phone. Its
 * letters in role colors, transliteration and meaning, a replay button with the equalizer, and a link to its
 * root in the Codex.
 */
function WordCard({ wordId, playing, onPlay, onClose, docked }: { wordId: WordId; playing: boolean; onPlay: () => void; onClose: () => void; docked: boolean }) {
  const moving = useMotionAllowed();
  const w = WORDS[wordId];
  const slot = slotLabel(wordId);
  const both = Boolean(w.pattern);
  return (
    <motion.div
      role="region"
      aria-label={wordAria(wordId)}
      className={cn(
        "glass z-20 flex flex-col gap-2 rounded-2xl p-4",
        docked ? "absolute bottom-[76px] left-4 w-[300px]" : "fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+56px)]",
      )}
      initial={moving ? { opacity: 0, y: 12 } : { opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: moving ? 8 : 0, transition: { duration: 0.16 } }}
      transition={moving ? SHEET_SPRING : { duration: 0.16 }}
      data-qa="word-card"
      data-word={wordId}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-bold text-mut">{slot ?? " "}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={ATLAS_UI.closeCard}
          className="-mt-1 -mr-1.5 flex size-8 items-center justify-center rounded-full text-mut transition-colors hover:bg-hover hover:text-ink"
          data-qa="word-card-close"
        >
          <CustomGlyph name="close" size={16} />
        </button>
      </div>
      <div className="flex items-end justify-between gap-3">
        <span className="flex min-w-0 flex-col leading-[1.35]">
          <i className="text-[13px] text-mut">{wordTransliteration(wordId)}</i>
          <CopyText line={wordGloss(w)} className="text-[15px] font-bold text-ink" />
        </span>
        <ArabicRoles roles={wordLetterRoles(wordId)} show={both ? ["root", "pattern"] : ["root"]} className="text-[34px] leading-[1.6] text-ink" />
      </div>
      {both ? <RoleKey className="justify-start" /> : null}
      <div className="mt-1 flex items-center gap-2">
        <button
          type="button"
          onClick={onPlay}
          aria-label={wordAria(wordId)}
          className="satin-sec satin-press flex h-10 items-center gap-2 rounded-xl border px-3 text-ink"
          data-qa="word-card-play"
          data-playing={playing ? "1" : undefined}
        >
          <CustomGlyph name="speaker" size={17} />
          <AudioWave on={playing} className="text-gold" />
        </button>
        <Link
          href={`/roots?root=${w.rootId}`}
          className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-[13.5px] font-bold text-ink transition-colors hover:bg-hover"
          data-qa="open-in-codex"
        >
          {ATLAS_UI.openInCodex}
          <CustomGlyph name="arrowRight" size={16} />
        </Link>
      </div>
    </motion.div>
  );
}
