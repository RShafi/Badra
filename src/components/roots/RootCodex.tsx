"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArabicRoles, ArabicText, CustomGlyph } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { RootRing } from "@/components/mastery/RootRing";
import { useNavTakeover } from "@/components/nav/NavShell";
import { AudioWave } from "@/components/ui/AudioWave";
import { RoleKey } from "@/components/ui/RoleKey";
import { useRipple } from "@/components/observatory/Celestial";
import { MuscleMemoryPill } from "@/components/workspace/RootMasteryRail";
import { GLOSSARY } from "@/data/entities/glossary";
import { wordAudioKey } from "@/data/audioManifest";
import { fillTemplate } from "@/data/copy";
import { letterByGlyph } from "@/data/entities/letters";
import { PATTERN_ENTITIES, wordLetterRoles } from "@/data/entities/patterns";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { wordTransliteration } from "@/data/entities/wordRef";
import { lessonLabel } from "@/data/mvpCurriculum";
import { ROOT_IDS, ROOTS } from "@/data/mvpLexicon";
import { CODEX_UI, MASTERY_UI } from "@/data/promptTemplates";
import type { RootId, WordEntity, WordId } from "@/data/types";
import type { GameState } from "@/engine/gameTypes";
import { isRootUnlocked } from "@/engine/gameState";
import { TAB_MILESTONE } from "@/engine/milestones";
import { effectiveRoot, emptyRootMastery, muscleMemoryActive, tierProgress } from "@/engine/rootMastery";
import { PC_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { useNow } from "@/hooks/useNow";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { SPRING, TAP_SCALE } from "@/lib/motion";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";
import { rootLetters } from "@/components/workspace/JourneyTimeline";
import { CODEX_CHAPTERS, codexWords, familySlots, lessonOfWord, rootChapter, rootSubtitle, wordGloss, wordSlotLabel, type FamilySlot } from "./codexData";
import { EarlyCraftModal } from "./EarlyCraftModal";
import { EverydayWordsShelf } from "./EverydayWordsShelf";
import { WordInspector } from "./WordInspector";

type Filter = "all" | "climbing" | "mastered";
const FILTERS: ReadonlyArray<{ id: Filter; label: string }> = [
  { id: "all", label: CODEX_UI.filterAll },
  { id: "climbing", label: CODEX_UI.filterClimbing },
  { id: "mastered", label: CODEX_UI.filterMastered },
];

const isRootId = (value: string | null): value is RootId => value !== null && (ROOT_IDS as readonly string[]).includes(value);

/** A root as it stands today: effective tier and points (gentle decay included) and the muscle-memory flag. */
function rootStanding(state: GameState, rootId: RootId, now: number) {
  const stored = state.mastery.roots[rootId] ?? emptyRootMastery();
  const rm = effectiveRoot(stored, now);
  return { points: rm.masteryPoints, tier: rm.currentTier, peak: stored.peakTier, rebound: muscleMemoryActive(stored, now) };
}

/** First grown word of a family (falls back to the first word of its home family). */
function defaultWordOf(rootId: RootId, unlocked: GameState["unlockedWords"]): WordId {
  const words = codexWords(rootId, (w) => unlocked[w.id] !== undefined);
  return (words.find((w) => unlocked[w.id]) ?? words[0]).id;
}

/**
 * The Root Codex (`/roots`). Desktop: a 36% index (search, filters, roots by chapter, each with its ring) and a
 * 64% specimen sheet for the selected root. Mobile: the index, and a tapped root opens its sheet full width with
 * an `← All roots` bar. `?root=nzr` opens a root directly (the Journey's root rows link here).
 */
export function RootCodex() {
  const isPc = useMediaQuery(PC_QUERY);
  const devMode = useDevModeOn();
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const state = useBadraStore();
  const now = useNow();
  const params = useSearchParams();
  const linked = params.get("root");
  const [picked, setPicked] = useState<{ rootId: RootId | null; wordId: WordId } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [crafting, setCrafting] = useState<WordId | null>(null);
  const [linkUsed, setLinkUsed] = useState(false);

  if (!hydrated || now === null) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,34fr)_minmax(0,66fr)] lg:gap-6" aria-busy="true">
        <div className="glass min-h-96 rounded-2xl lg:min-h-[calc(100dvh-108px)]">
          <span className="sr-only">Loading your roots</span>
        </div>
        <div className="hidden min-h-96 lg:block" />
      </div>
    );
  }

  if (state.milestone < TAB_MILESTONE.roots && !devMode) {
    return (
      <section className="glass flex max-w-xl items-start gap-4 rounded-2xl p-6" data-qa="codex-gate">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-well text-ink">
          <CustomGlyph name="roots" size={22} />
        </span>
        <div>
          <h1 className="text-[20px] font-extrabold tracking-[-0.02em] text-ink">{CODEX_UI.gateTitle}</h1>
          <p className="mt-1 text-[15px] leading-relaxed text-mut">{CODEX_UI.gateBody}</p>
        </div>
      </section>
    );
  }

  const firstRoot = ROOT_IDS.find((r) => isRootUnlocked(state, r)) ?? "ktb";
  // A `?root=` link wins until the learner picks something else.
  const fromLink = !linkUsed && isRootId(linked) && (devMode || isRootUnlocked(state, linked)) ? linked : null;
  const pcSelection = picked ?? { rootId: fromLink ?? firstRoot, wordId: defaultWordOf(fromLink ?? firstRoot, state.unlockedWords) };
  const selection = isPc ? pcSelection : (picked ?? (fromLink ? { rootId: fromLink, wordId: defaultWordOf(fromLink, state.unlockedWords) } : null));

  const selectRoot = (rootId: RootId) => {
    setLinkUsed(true);
    setPicked({ rootId, wordId: defaultWordOf(rootId, state.unlockedWords) });
  };
  const selectWord = (wordId: WordId) => {
    setLinkUsed(true);
    setPicked({ rootId: selection?.rootId ?? null, wordId });
  };
  const selectEveryday = (wordId: WordId) => {
    setLinkUsed(true);
    setPicked({ rootId: null, wordId });
  };
  const closeSheet = () => {
    setLinkUsed(true);
    setPicked(null);
  };

  const q = query.trim().toLowerCase();
  const matches = (rootId: RootId) => {
    const { tier } = rootStanding(state, rootId, now);
    if (filter === "mastered" && tier < 3) return false;
    if (filter === "climbing" && tier >= 3) return false;
    if (!q) return true;
    const root = ROOTS[rootId];
    // Meanings of the words the Codex shows (a later chapter's addition only once it is open), the Latin code and the letters.
    const shown = codexWords(rootId, (w) => devMode || state.unlockedWords[w.id] !== undefined);
    const hay = [root.core, ROOT_ENTITIES[rootId].latin, root.letters.join(""), rootSubtitle(rootId) ?? "", ...shown.map((w) => w.english)]
      .join(" ")
      .toLowerCase();
    return hay.includes(q) || hay.replace(/[-\s]/g, "").includes(q.replace(/[-\s·]/g, ""));
  };
  const visible = ROOT_IDS.filter(matches);

  const sheet = selection ? (
    selection.rootId ? (
      <RootSheet key={selection.rootId} rootId={selection.rootId} wordId={selection.wordId} state={state} now={now} devMode={devMode} onSelectWord={selectWord} onCraft={setCrafting} />
    ) : (
      <div className="glass rounded-2xl p-4 sm:p-6">
        <WordInspector key={selection.wordId} wordId={selection.wordId} onCraft={setCrafting} />
      </div>
    )
  ) : null;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,34fr)_minmax(0,66fr)] lg:gap-6" data-qa="codex">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3 px-0.5 lg:hidden">
            <h1 className="text-[18px] font-extrabold tracking-[-0.02em] text-ink">{CODEX_UI.codexTitle}</h1>
            <span className="text-[13px] text-mut tabular-nums">{fillTemplate(CODEX_UI.rootsCount, { count: String(ROOT_IDS.length) })}</span>
          </div>
          <section aria-label={CODEX_UI.indexLabel} className="glass flex flex-col overflow-hidden rounded-2xl lg:min-h-[calc(100dvh-108px)]" data-qa="codex-index">
            <div className="flex flex-col gap-2.5 border-b border-line p-4">
              <label className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-well px-3 text-mut focus-within:border-ink">
                <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
                  <circle cx="9" cy="9" r="5.5" />
                  <path d="m13.2 13.2 3.6 3.6" />
                </svg>
                <span className="sr-only">{CODEX_UI.search}</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={CODEX_UI.search}
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 bg-transparent text-[16px] font-medium text-ink outline-none placeholder:text-mut"
                  data-qa="codex-search"
                />
              </label>
              <LayoutGroup id="codex-filter">
                <div role="radiogroup" aria-label="Filter roots" className="flex rounded-full bg-well p-[3px]">
                  {FILTERS.map((f) => {
                    const on = filter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setFilter(f.id)}
                        className={cn("relative h-9 flex-1 rounded-full px-2 text-[13px] font-semibold whitespace-nowrap transition-colors", on ? "text-ink" : "text-mut hover:text-ink")}
                        data-qa={`codex-filter-${f.id}`}
                      >
                        {on ? <motion.span layoutId="codex-filter-pill" transition={SPRING} aria-hidden className="absolute inset-0 rounded-full bg-[var(--ind)] shadow-[var(--ind-sh)]" /> : null}
                        <span className="relative">{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            </div>

            <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-2.5 pt-1.5 pb-3">
              {visible.length === 0 ? <p className="px-3 py-6 text-[13.5px] text-mut">{CODEX_UI.noMatch}</p> : null}
              {CODEX_CHAPTERS.map((chapter) => {
                const roots = visible.filter((r) => rootChapter(r) === chapter);
                if (roots.length === 0) return null;
                return (
                  <div key={chapter} className="flex flex-col">
                    <h2 className="px-2 pt-3 pb-1 text-[12.5px] font-bold text-mut">Chapter {chapter}</h2>
                    <ul className="flex flex-col gap-0.5">
                      {roots.map((rootId, i) => (
                        <li key={rootId}>
                          <IndexRow rootId={rootId} index={i} state={state} now={now} devMode={devMode} active={selection?.rootId === rootId} onOpen={() => selectRoot(rootId)} />
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            <dl className="flex flex-col gap-2 border-t border-line px-5 pt-3.5 pb-4 text-[13px] leading-relaxed text-mut" data-qa="codex-definitions">
              <div>
                <dt className="mr-1 inline font-bold text-ink">Root</dt>
                <dd className="inline">{GLOSSARY.root.shortDef}</dd>
              </div>
              <div>
                <dt className="mr-1 inline font-bold text-ink">Pattern</dt>
                <dd className="inline">{GLOSSARY.pattern.shortDef}</dd>
              </div>
            </dl>
          </section>

          <EverydayWordsShelf selected={selection?.rootId === null ? selection.wordId : null} onSelect={selectEveryday} />
        </div>

        {isPc ? <div className="min-w-0">{sheet}</div> : null}
      </div>

      {!isPc ? (
        <AnimatePresence>
          {selection ? (
            <MobileSheet key="sheet" onClose={closeSheet}>
              {sheet}
            </MobileSheet>
          ) : null}
        </AnimatePresence>
      ) : null}

      {crafting ? <EarlyCraftModal wordId={crafting} onClose={() => setCrafting(null)} /> : null}
    </>
  );
}

function IndexRow({
  rootId,
  index,
  state,
  now,
  devMode,
  active,
  onOpen,
}: {
  rootId: RootId;
  index: number;
  state: GameState;
  now: number;
  devMode: boolean;
  active: boolean;
  onOpen: () => void;
}) {
  const root = ROOTS[rootId];
  const words = codexWords(rootId, (w) => devMode || state.unlockedWords[w.id] !== undefined);
  const grown = words.filter((w) => state.unlockedWords[w.id]).length;
  const { points, tier, rebound } = rootStanding(state, rootId, now);
  const firstLesson = words.map(lessonOfWord).find((l) => l !== null) ?? null;

  if (grown === 0 && !devMode) {
    return (
      <div className="flex min-h-[64px] items-center gap-3 rounded-xl px-2.5 py-2 text-mut" aria-label={`Root ${ROOT_ENTITIES[rootId].latin}, not grown yet`} data-root={rootId} data-grown="0">
        <span className="well flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
          <CustomGlyph name="lock" size={16} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="inline-flex leading-[1.6]">
            <ArabicText className="text-[22px] text-ink-muted">{rootLetters(rootId)}</ArabicText>
          </span>
          {firstLesson ? <span className="text-[13px]">{fillTemplate(CODEX_UI.notGrown, { lesson: lessonLabel(firstLesson) })}</span> : null}
        </span>
      </div>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: TAP_SCALE }}
      onClick={onOpen}
      aria-pressed={active}
      className={cn("relative flex min-h-[64px] w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors", active ? "bg-hover" : "hover:bg-hover")}
      data-root={rootId}
      data-grown={grown}
    >
      {active ? <motion.span layoutId="codex-active-row" transition={SPRING} aria-hidden className="absolute inset-y-3.5 left-0 w-[2px] rounded-full bg-ink" /> : null}
      <RootRing points={points} tier={tier} index={index} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="inline-flex leading-[1.6]">
            <ArabicText className="text-[22px] text-gold">{rootLetters(rootId)}</ArabicText>
          </span>
          <span className="truncate text-[14px] font-bold text-ink">{root.core}</span>
        </span>
        <span className="text-[12.5px] text-mut tabular-nums">
          <span aria-label={`${MASTERY_UI.rootTier}: ${tier} of 3 stars`} data-qa="root-tier" data-tier={tier}>
            {fillTemplate(CODEX_UI.masteryStars, { tier: String(tier) })}
          </span>
          {" · "}
          {grown}/{words.length} words
        </span>
        {rebound ? (
          <span className="text-[12px] font-semibold text-ink" data-qa="root-rebound">
            {MASTERY_UI.readyToSharpen}
          </span>
        ) : null}
        {grown === 0 ? (
          <span className="text-[12px] font-semibold text-ink-muted" data-qa="dev-preview-root">
            {CODEX_UI.devPreview}
          </span>
        ) : null}
      </span>
    </motion.button>
  );
}

const SLOT_ORDER: readonly FamilySlot["id"][] = ["action", "person", "placeOrTool", "result"];

/** Station placement on the astrolabe: Action north, Person east, Place south, Result west. */
const STATION_AREA: Record<FamilySlot["id"], string> = {
  action: "[grid-area:n]",
  person: "[grid-area:e]",
  placeOrTool: "[grid-area:s]",
  result: "[grid-area:w]",
};

/**
 * The Root Astrolabe for one root. Wide (≥760px of its own width): the root at the hub inside a solid halo, two
 * fine rings, four cardinal spokes that stop at the halo, and the four pattern stations (Action, Person,
 * Place, Result) at the cardinal points; the chosen station's spoke lights gold (Action) or gold into
 * emerald (a pattern). Narrow: the hub card, then a 2×2 grid of stations. Under both: the chosen pattern's
 * explainer, the rest of the family, and the word's inspector.
 */
function RootSheet({
  rootId,
  wordId,
  state,
  now,
  devMode,
  onSelectWord,
  onCraft,
}: {
  rootId: RootId;
  wordId: WordId;
  state: GameState;
  now: number;
  devMode: boolean;
  onSelectWord: (id: WordId) => void;
  onCraft: (id: WordId) => void;
}) {
  const { playing, play } = useTapAudio();
  const seen = (w: WordEntity) => devMode || state.unlockedWords[w.id] !== undefined;
  const { slots, also } = familySlots(rootId, seen);
  // The key goes only where a word shows both colors: a patterned word on a station.
  const showsBoth = slots.some((s) => s.word && s.word.pattern && seen(s.word));
  const active = slots.find((s) => s.word?.id === wordId && seen(s.word)) ?? null;
  const pick = (w: WordEntity) => {
    onSelectWord(w.id);
    void play(w.id, [wordAudioKey(w.id)]);
  };
  const hub = <Hub rootId={rootId} state={state} now={now} playing={playing} play={play} />;

  return (
    <article className="@container flex flex-col gap-4" aria-label={`Root ${ROOT_ENTITIES[rootId].latin}`} data-qa="codex-sheet" data-root={rootId}>
      <div className="flex min-h-6 items-center justify-end">{showsBoth ? <RoleKey /> : null}</div>

      {/* Wide: the orbital diagram. */}
      <div
        className="relative hidden grid-cols-[var(--st)_minmax(0,1fr)_var(--st)] grid-rows-[106px_var(--d)_106px] gap-y-[var(--gv)] [grid-template-areas:'._n_.'_'w_hub_e'_'._s_.'] [--d:clamp(264px,34cqw,308px)] [--gv:56px] [--st:clamp(196px,25cqw,236px)] @[760px]:grid"
        data-qa="astrolabe"
      >
        <Orbits active={active?.id ?? null} />
        <div className="relative z-[2] flex items-center justify-center [grid-area:hub]">{hub}</div>
        {SLOT_ORDER.map((id) => {
          const slot = slots.find((s) => s.id === id)!;
          return (
            <div key={id} className={cn("relative z-[2] flex", STATION_AREA[id], id === "action" || id === "placeOrTool" ? "justify-center [grid-column:1/-1]" : "items-center")}>
              <Station slot={slot} seen={slot.word ? seen(slot.word) : false} selected={active?.id === id} playing={playing} onPick={pick} className="w-[var(--st)]" />
            </div>
          );
        })}
      </div>

      {/* Narrow: the hub card and a 2×2 grid of stations. */}
      <div className="flex flex-col gap-3 @[760px]:hidden">
        <section className="glass relative flex justify-center overflow-hidden rounded-2xl px-3 py-6" aria-label={`Root ${ROOT_ENTITIES[rootId].latin}`}>
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 h-[252px] w-[252px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[color-mix(in_srgb,var(--ink)_13%,transparent)]" />
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 h-[212px] w-[212px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[color-mix(in_srgb,var(--ink)_22%,transparent)]" />
          <div className="relative">{hub}</div>
        </section>
        <div className="grid grid-cols-2 gap-2.5">
          {SLOT_ORDER.map((id) => {
            const slot = slots.find((s) => s.id === id)!;
            return <Station key={id} slot={slot} seen={slot.word ? seen(slot.word) : false} selected={active?.id === id} playing={playing} onPick={pick} compact />;
          })}
        </div>
      </div>

      <div className="grid gap-4 @[760px]:grid-cols-[minmax(0,1fr)_minmax(240px,300px)]">
        <ShapeExplainer slot={active} />
        <section className="glass flex flex-col gap-2 rounded-2xl px-5 py-4" aria-label={CODEX_UI.alsoTitle}>
          <h3 className="text-[15px] font-bold text-ink">{CODEX_UI.alsoTitle}</h3>
          {also.length === 0 ? <p className="text-[14px] leading-relaxed text-mut">{CODEX_UI.alsoNone}</p> : null}
          <ul className="flex flex-col gap-2">
            {also.map((w) => (
              <li key={w.id}>
                {seen(w) ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: TAP_SCALE }}
                    onClick={() => pick(w)}
                    aria-pressed={wordId === w.id}
                    aria-label={fillTemplate(CODEX_UI.stationHear, { slot: alsoLabel(w), meaning: w.english })}
                    data-playing={playing === w.id ? "1" : undefined}
                    className={cn(
                      "relative flex w-full items-center gap-2.5 overflow-hidden rounded-xl border bg-well px-3 py-1 text-left transition-colors",
                      wordId === w.id ? "border-ink" : "border-line hover:border-line2",
                    )}
                    data-word={w.id}
                  >
                    <span className="min-w-0 flex-1 text-[13.5px] text-ink">
                      <b>{alsoLabel(w)}</b> · <CopyText line={wordGloss(w)} />
                    </span>
                    <ArabicRoles className="text-[24px] leading-[1.7] text-ink" roles={wordLetterRoles(w.id)} show={["root", "pattern"]} />
                    <span className="text-mut">{playing === w.id ? <AudioWave on /> : <CustomGlyph name="speaker" size={16} />}</span>
                  </motion.button>
                ) : (
                  <span className="well flex min-h-11 items-center gap-2 rounded-xl px-3 text-[13px] text-mut">
                    <OrbitDot />
                    {alsoLabel(w)} · {lessonOfWord(w) ? fillTemplate(CODEX_UI.slotLocked, { lesson: lessonLabel(lessonOfWord(w)!) }) : CODEX_UI.slotLater}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="glass rounded-2xl p-4 sm:p-5">
        <WordInspector key={wordId} wordId={wordId} onCraft={onCraft} />
      </div>
    </article>
  );
}

/** The rings, the four spokes and the solid halo, drawn under the hub and stations (decorative). */
function Orbits({ active }: { active: FamilySlot["id"] | null }) {
  const ring = (extra: number, alpha: number) => (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border"
      style={{ width: `calc(var(--d) + ${extra * 2}px)`, height: `calc(var(--d) + ${extra * 2}px)`, borderColor: `color-mix(in srgb, var(--ink) ${alpha}%, transparent)` }}
    />
  );
  const lit = (id: FamilySlot["id"]) => active === id;
  const end = (id: FamilySlot["id"]) => (id === "action" ? "var(--gold)" : "var(--em)");
  // Each spoke runs from the station's edge to the halo's edge; a lit spoke fades gold → its anchor color.
  const spoke = (id: FamilySlot["id"], cls: string, dir: string, dot: string) => (
    <span
      key={id}
      aria-hidden
      className={cn("pointer-events-none absolute", cls, lit(id) && "spoke-in")}
      style={{ background: lit(id) ? `linear-gradient(${dir}, var(--gold), ${end(id)})` : "color-mix(in srgb, var(--ink) 16%, transparent)" }}
      data-spoke={id}
      data-lit={lit(id) ? "1" : undefined}
    >
      {lit(id) ? <span className={cn("absolute h-[5px] w-[5px] rounded-full", dot)} style={{ background: end(id) }} /> : null}
    </span>
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]">
      {ring(42, 13)}
      {ring(12, 22)}
      {spoke("action", "left-1/2 top-[106px] h-[var(--gv)] w-[2px] -translate-x-1/2", "to top", "-top-[2px] left-1/2 -translate-x-1/2")}
      {spoke("placeOrTool", "left-1/2 bottom-[106px] h-[var(--gv)] w-[2px] -translate-x-1/2", "to bottom", "-bottom-[2px] left-1/2 -translate-x-1/2")}
      {spoke("person", "top-1/2 right-[var(--st)] h-[2px] w-[calc(50%-var(--st)-var(--d)/2)] -translate-y-1/2", "to right", "-right-[2px] top-1/2 -translate-y-1/2")}
      {spoke("result", "top-1/2 left-[var(--st)] h-[2px] w-[calc(50%-var(--st)-var(--d)/2)] -translate-y-1/2", "to left", "-left-[2px] top-1/2 -translate-y-1/2")}
      <span className="absolute top-1/2 left-1/2 h-[var(--d)] w-[var(--d)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg" />
    </div>
  );
}

/** The hub: the root letters (each taps to hear), its meaning, its stars and bar, and muscle memory. */
function Hub({
  rootId,
  state,
  now,
  playing,
  play,
}: {
  rootId: RootId;
  state: GameState;
  now: number;
  playing: string | null;
  play: (id: string, keys: readonly string[]) => Promise<void>;
}) {
  const root = ROOTS[rootId];
  const subtitle = rootSubtitle(rootId);
  const { points, tier, peak, rebound } = rootStanding(state, rootId, now);
  const toNext = tierProgress(points);
  return (
    <div className="flex flex-col items-center text-center">
      <div dir="rtl" className="flex gap-3 @[760px]:gap-4" data-qa="codex-hear-root" aria-label={CODEX_UI.hearRoot} role="group">
        {root.letters.map((g, i) => (
          <HubLetter key={i} glyph={g} index={i} playing={playing} play={play} />
        ))}
      </div>
      <p className="mt-0.5 text-[15px] font-bold text-ink">{subtitle ? <CopyText line={subtitle} /> : root.core}</p>
      <div className="mt-1.5 flex items-center gap-2 text-[12.5px] text-mut tabular-nums">
        <span data-qa="codex-stars">{fillTemplate(CODEX_UI.masteryStars, { tier: String(tier) })}</span>
        <span className="block h-1 w-16 overflow-hidden rounded-full bg-line" role="img" aria-label={`Root ${ROOT_ENTITIES[rootId].latin}: progress toward the next star`}>
          <motion.span className="block h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${Math.round(toNext.fraction * 100)}%` }} transition={{ duration: 0.6, ease: "easeOut" }} />
        </span>
      </div>
      {rebound ? <MuscleMemoryPill peak={peak} qa="codex-muscle-memory" className="mt-2" /> : null}
    </div>
  );
}

function HubLetter({ glyph, index, playing, play }: { glyph: string; index: number; playing: string | null; play: (id: string, keys: readonly string[]) => Promise<void> }) {
  const letter = letterByGlyph(glyph);
  const { rings, ripple } = useRipple();
  const id = `hub-${index}`;
  const on = playing === id;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: TAP_SCALE }}
      onClick={() => {
        ripple();
        if (letter?.audioKey) void play(id, [letter.audioKey]);
      }}
      disabled={!letter?.audioKey}
      aria-label={letter ? fillTemplate(CODEX_UI.hearLetter, { name: letter.name }) : undefined}
      data-playing={on ? "1" : undefined}
      className="relative flex flex-col items-center rounded-xl px-1.5 text-gold hover:bg-hover"
      data-qa="codex-letter"
    >
      <ArabicText className="text-[46px] leading-[1.45] text-gold @[760px]:text-[58px]">{glyph}</ArabicText>
      <span className="absolute bottom-0 h-3">{on ? <AudioWave on /> : null}</span>
      {rings}
    </motion.button>
  );
}

/** A small orbit glyph for locked slots: a ring with one dot riding it. */
function OrbitDot() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="shrink-0">
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="var(--faint)" strokeOpacity=".7" />
      <circle cx="12.5" cy="7" r="1.6" fill="var(--faint)" />
    </svg>
  );
}

const SLOT_LABEL: Record<FamilySlot["kind"], string> = {
  action: CODEX_UI.slotAction,
  person: CODEX_UI.slotPerson,
  place: CODEX_UI.slotPlace,
  tool: CODEX_UI.slotTool,
  result: CODEX_UI.slotResult,
};

const alsoLabel = wordSlotLabel;

/** One station: an opaque raised card (tap to hear and choose it), or a recessed well while it is locked. */
function Station({
  slot,
  seen,
  selected,
  playing,
  onPick,
  compact = false,
  className,
}: {
  slot: FamilySlot;
  seen: boolean;
  selected: boolean;
  playing: string | null;
  onPick: (w: WordEntity) => void;
  compact?: boolean;
  className?: string;
}) {
  const { rings, ripple } = useRipple();
  const label = SLOT_LABEL[slot.kind];
  const word = slot.word;
  const size = compact ? "min-h-[150px]" : "h-[106px]";
  if (!word || !seen) {
    const lesson = word ? lessonOfWord(word) : null;
    return (
      <div className={cn("well flex flex-col justify-between rounded-2xl px-4 py-2.5", size, className)} data-slot={slot.id} data-locked="1">
        <span className="flex items-center justify-between text-[12.5px] font-bold text-mut">
          {label}
          <OrbitDot />
        </span>
        <span className="text-[13px] leading-snug text-mut">{lesson ? fillTemplate(CODEX_UI.slotLocked, { lesson: lessonLabel(lesson) }) : CODEX_UI.slotLater}</span>
      </div>
    );
  }
  const on = playing === word.id;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      onClick={() => {
        ripple();
        onPick(word);
      }}
      aria-pressed={selected}
      aria-label={fillTemplate(CODEX_UI.stationHear, { slot: label, meaning: word.english })}
      data-playing={on ? "1" : undefined}
      className={cn(
        "raise relative flex flex-col overflow-hidden rounded-2xl px-4 py-2.5 text-left transition-[border-color,translate] duration-200 hover:-translate-y-0.5",
        compact ? "justify-start gap-1" : "justify-between",
        size,
        selected && "border-ink!",
        className,
      )}
      data-slot={slot.id}
      data-word={word.id}
    >
      <span className="flex items-center justify-between text-[12.5px] font-bold text-mut">
        {label}
        <span className="flex h-4 items-center">{on ? <AudioWave on /> : <CustomGlyph name="speaker" size={16} />}</span>
      </span>
      <span className={cn("flex gap-2", compact ? "flex-1 flex-col-reverse justify-end" : "items-end justify-between")}>
        <span className={cn("flex flex-col leading-[1.35]", !compact && "pb-1.5")}>
          <i className="text-[12.5px] text-mut">{wordTransliteration(word.id)}</i>
          <CopyText line={wordGloss(word)} className="text-[14px] font-bold text-ink" />
        </span>
        <ArabicRoles className={cn("text-[32px] leading-[1.8] text-ink", compact && "self-end")} roles={wordLetterRoles(word.id)} show={["root", "pattern"]} />
      </span>
      <span className="text-mut">{rings}</span>
    </motion.button>
  );
}

/** How the chosen station's pattern shapes the root (the Action station explains the plain verb). */
function ShapeExplainer({ slot }: { slot: FamilySlot | null }) {
  const pattern = slot?.word?.pattern && slot.word.pattern in PATTERN_ENTITIES ? PATTERN_ENTITIES[slot.word.pattern as keyof typeof PATTERN_ENTITIES] : null;
  const label = slot ? SLOT_LABEL[slot.kind] : CODEX_UI.slotAction;
  return (
    <section className="glass flex flex-col gap-1 rounded-2xl px-5 py-4" aria-label={CODEX_UI.shapesTitle} data-qa="codex-explainer">
      <h3 className="flex flex-wrap items-center gap-2.5 text-[15px] font-bold text-ink">
        {fillTemplate(CODEX_UI.shapeTitle, { slot: label })}
        {pattern ? <ArabicText className="text-[22px] leading-[1.6] font-normal text-mut">{pattern.arabicTemplate}</ArabicText> : null}
      </h3>
      <p className="text-[14px] leading-relaxed text-mut">
        {pattern ? `${pattern.plainRule} ${pattern.englishBridge}` : `${CODEX_UI.actionRule} ${CODEX_UI.actionBridge}`}
      </p>
    </section>
  );
}

function MobileSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useNavTakeover(true);
  useLessonKeys({ onEscape: onClose });
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Root family"
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-bg"
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={SPRING}
      data-qa="root-sheet"
    >
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center border-b border-line bg-bg px-3">
        <button type="button" onClick={onClose} className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-ink" data-qa="codex-back">
          <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
          {CODEX_UI.backToIndex}
        </button>
      </header>
      <div className="px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
    </motion.div>
  );
}
