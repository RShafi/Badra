"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArabicRoles, ArabicText, CustomGlyph, ProgressBar } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { RootRing } from "@/components/mastery/RootRing";
import { useNavTakeover } from "@/components/nav/NavShell";
import { AudioWave } from "@/components/ui/AudioWave";
import { RoleKey } from "@/components/ui/RoleKey";
import { wordAudioKey } from "@/data/audioManifest";
import { fillTemplate } from "@/data/copy";
import { letterByGlyph } from "@/data/entities/letters";
import { PATTERN_ENTITIES, wordLetterRoles } from "@/data/entities/patterns";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { wordTransliteration } from "@/data/entities/wordRef";
import { lessonLabel } from "@/data/mvpCurriculum";
import { ROOT_IDS, ROOTS, wordsOfRoot } from "@/data/mvpLexicon";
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
import { familySlots, lessonOfWord, rootChapter, rootPatterns, rootSubtitle, wordGloss, type FamilySlot } from "./codexData";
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

/** First grown word of a family (falls back to the first word). */
function defaultWordOf(rootId: RootId, unlocked: GameState["unlockedWords"]): WordId {
  const words = wordsOfRoot(rootId);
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
      <div className="grid gap-4 lg:grid-cols-[minmax(0,36fr)_minmax(0,64fr)] lg:gap-5" aria-busy="true">
        <div className="min-h-96 rounded-2xl border border-divider bg-surface-elevated edge-light">
          <span className="sr-only">Loading your roots</span>
        </div>
        <div className="hidden min-h-96 rounded-2xl border border-divider bg-surface-elevated edge-light lg:block" />
      </div>
    );
  }

  if (state.milestone < TAB_MILESTONE.roots && !devMode) {
    return (
      <section className="flex max-w-xl items-start gap-4 rounded-2xl border border-divider bg-surface-elevated p-6 edge-light" data-qa="codex-gate">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink">
          <CustomGlyph name="roots" size={22} />
        </span>
        <div>
          <h1 className="text-[20px] font-extrabold tracking-[-0.02em] text-ink">{CODEX_UI.gateTitle}</h1>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">{CODEX_UI.gateBody}</p>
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
    const hay = [root.core, ROOT_ENTITIES[rootId].latin, root.letters.join(""), rootSubtitle(rootId) ?? "", ...wordsOfRoot(rootId).map((w) => w.english)]
      .join(" ")
      .toLowerCase();
    return hay.includes(q) || hay.replace(/[-\s]/g, "").includes(q.replace(/[-\s·]/g, ""));
  };
  const visible = ROOT_IDS.filter(matches);

  const sheet = selection ? (
    selection.rootId ? (
      <RootSheet key={selection.rootId} rootId={selection.rootId} wordId={selection.wordId} state={state} now={now} devMode={devMode} onSelectWord={selectWord} onCraft={setCrafting} />
    ) : (
      <div className="rounded-2xl border border-divider bg-surface-elevated p-4 edge-light sm:p-6">
        <WordInspector key={selection.wordId} wordId={selection.wordId} onCraft={setCrafting} />
      </div>
    )
  ) : null;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,36fr)_minmax(0,64fr)] lg:gap-5" data-qa="codex">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-label={CODEX_UI.indexLabel} className="flex flex-col rounded-2xl border border-divider bg-surface-elevated edge-light" data-qa="codex-index">
            <div className="flex flex-col gap-3 border-b border-divider p-4">
              <label className="flex h-11 items-center gap-2.5 rounded-xl border border-divider bg-surface px-3 text-ink-muted focus-within:border-ink">
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <circle cx="7" cy="7" r="4.5" />
                  <path d="m10.5 10.5 3 3" strokeLinecap="round" />
                </svg>
                <span className="sr-only">{CODEX_UI.search}</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={CODEX_UI.search}
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-muted"
                  data-qa="codex-search"
                />
              </label>
              <LayoutGroup id="codex-filter">
                <div role="radiogroup" aria-label="Filter roots" className="flex rounded-full border border-divider bg-surface p-[3px]">
                  {FILTERS.map((f) => {
                    const on = filter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setFilter(f.id)}
                        className={cn("relative h-8 flex-1 rounded-full px-2 text-[13px] font-semibold whitespace-nowrap transition-colors", on ? "text-ink" : "text-ink-muted hover:text-ink")}
                        data-qa={`codex-filter-${f.id}`}
                      >
                        {on ? <motion.span layoutId="codex-filter-pill" transition={SPRING} aria-hidden className="absolute inset-0 rounded-full bg-surface-elevated edge-light" /> : null}
                        <span className="relative">{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            </div>

            <div className="flex flex-col gap-1 p-2">
              {visible.length === 0 ? <p className="px-3 py-6 text-center text-sm text-ink-muted">{CODEX_UI.noMatch}</p> : null}
              {([1, 2] as const).map((chapter) => {
                const roots = visible.filter((r) => rootChapter(r) === chapter);
                if (roots.length === 0) return null;
                return (
                  <div key={chapter} className="flex flex-col">
                    <h2 className="px-3 pt-3 pb-1 text-[12px] font-semibold text-ink-muted">Chapter {chapter}</h2>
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
          </section>

          <EverydayWordsShelf selected={selection?.rootId === null ? selection.wordId : null} onSelect={selectEveryday} />
        </div>

        {isPc ? <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">{sheet}</div> : null}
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
  const words = wordsOfRoot(rootId);
  const grown = words.filter((w) => state.unlockedWords[w.id]).length;
  const { points, tier, rebound } = rootStanding(state, rootId, now);
  const firstLesson = words.map(lessonOfWord).find((l) => l !== null) ?? null;

  if (grown === 0 && !devMode) {
    return (
      <div className="flex min-h-[68px] items-center gap-3 rounded-xl px-3 py-2 text-ink-muted" aria-label={`Root ${ROOT_ENTITIES[rootId].latin}, not grown yet`} data-root={rootId} data-grown="0">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-dashed border-divider-strong">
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
      className={cn("relative flex min-h-[68px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors", active ? "bg-surface" : "hover:bg-surface")}
      data-root={rootId}
      data-grown={grown}
    >
      {active ? <motion.span layoutId="codex-active-row" transition={SPRING} aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-ink" /> : null}
      <RootRing points={points} tier={tier} index={index} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="inline-flex leading-[1.6]">
            <ArabicText className="text-[22px] text-gold-lip">{rootLetters(rootId)}</ArabicText>
          </span>
          <span className="truncate text-[14px] font-semibold text-ink">{root.core}</span>
        </span>
        <span className="text-[13px] text-ink-muted tabular-nums">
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

const SLOT_LABEL: Record<FamilySlot["kind"], string> = {
  action: CODEX_UI.slotAction,
  person: CODEX_UI.slotPerson,
  place: CODEX_UI.slotPlace,
  tool: CODEX_UI.slotTool,
  result: CODEX_UI.slotResult,
};

function alsoLabel(word: WordEntity): string {
  if (word.role === "tool") return CODEX_UI.slotTool;
  if (word.role === "place") return CODEX_UI.slotPlace;
  if (word.role === "verb") return CODEX_UI.slotAction;
  return CODEX_UI.slotThing;
}

/** The specimen sheet for one root: its letters (tap to hear), meaning, mastery, family grid and pattern notes. */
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
  const root = ROOTS[rootId];
  const subtitle = rootSubtitle(rootId);
  const { points, tier, peak, rebound } = rootStanding(state, rootId, now);
  const toNext = tierProgress(points);
  const { slots, also } = familySlots(rootId);
  const seen = (w: WordEntity) => devMode || state.unlockedWords[w.id] !== undefined;
  // The key goes only where a word shows both colors: a patterned word in the grid.
  const showsBoth = slots.some((s) => s.word && s.word.pattern && seen(s.word));
  const patterns = rootPatterns(rootId);
  const letterKeys = root.letters.map((g) => letterByGlyph(g)?.audioKey).filter((k): k is string => Boolean(k));
  const hearing = playing === "root";

  return (
    <article className="flex flex-col rounded-2xl border border-divider bg-surface-elevated edge-light" aria-label={`Root ${ROOT_ENTITIES[rootId].latin}`} data-qa="codex-sheet" data-root={rootId}>
      <header className="grid gap-5 border-b border-divider p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-8 sm:p-7">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-muted">
            Root · {ROOT_ENTITIES[rootId].latin}
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: TAP_SCALE }}
            onClick={() => void play("root", letterKeys)}
            aria-label={CODEX_UI.hearRoot}
            data-playing={hearing ? "1" : undefined}
            className="group mt-1 -ml-2 flex items-center gap-4 rounded-2xl px-2 py-1 transition-colors hover:bg-surface"
            data-qa="codex-hear-root"
          >
            <span dir="rtl" className="flex items-center gap-4 sm:gap-5">
              {root.letters.map((l, i) => (
                <ArabicText key={i} className="text-[64px] text-gold-lip sm:text-[80px]">
                  {l}
                </ArabicText>
              ))}
            </span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-divider bg-surface text-ink-muted group-hover:text-ink">
              {hearing ? <AudioWave on className="text-gold-lip" /> : <CustomGlyph name="speaker" size={18} />}
            </span>
          </motion.button>
          <p className="mt-1 text-[17px] font-semibold text-ink">
            {CODEX_UI.coreMeaning}: {root.core}
          </p>
          {subtitle ? <CopyText line={subtitle} className="mt-0.5 block text-[15px] text-ink-muted" /> : null}
        </div>
        <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-3">
          <RootRing points={points} tier={tier} size={64} />
          <div className="flex min-w-[160px] flex-1 flex-col gap-1.5 sm:flex-none">
            <span className="text-[14px] font-semibold text-ink tabular-nums sm:text-right" data-qa="codex-stars">
              {fillTemplate(CODEX_UI.masteryStars, { tier: String(tier) })}
            </span>
            <ProgressBar value={Math.round(toNext.fraction * 100)} max={100} tone="gold" size="sm" label={`Root ${ROOT_ENTITIES[rootId].latin}: progress toward the next star`} />
            {rebound ? (
              <span className="mt-1 inline-flex w-fit items-center rounded-full border border-divider bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-ink sm:self-end" data-qa="codex-muscle-memory">
                {fillTemplate(MASTERY_UI.muscleMemoryShort, { peak: `${peak}★` })}
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <section className="flex flex-col gap-4 border-b border-divider p-5 sm:p-7" aria-label={CODEX_UI.familyTitle}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[16px] font-bold tracking-[-0.01em] text-ink">{CODEX_UI.familyTitle}</h3>
          {showsBoth ? <RoleKey /> : null}
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {slots.map((slot, i) => (
            <FamilySlotCard key={slot.id} slot={slot} index={i} seen={slot.word ? seen(slot.word) : false} selected={slot.word?.id === wordId} onSelect={onSelectWord} />
          ))}
        </div>
        {also.length > 0 ? (
          <div className="flex flex-col gap-2 pt-1">
            <h4 className="text-[13px] font-semibold text-ink-muted">{CODEX_UI.alsoTitle}</h4>
            <ul className="flex flex-wrap gap-2">
              {also.map((w) => (
                <li key={w.id}>
                  {seen(w) ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: TAP_SCALE }}
                      onClick={() => {
                        onSelectWord(w.id);
                        void play(w.id, [wordAudioKey(w.id)]);
                      }}
                      aria-pressed={wordId === w.id}
                      data-playing={playing === w.id ? "1" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border bg-surface px-3 py-1 text-left transition-colors",
                        wordId === w.id ? "border-ink" : "border-divider hover:border-divider-strong",
                      )}
                      data-word={w.id}
                    >
                      <span className="text-[13px] font-semibold text-ink-muted">{alsoLabel(w)}</span>
                      <span aria-hidden className="text-ink-muted">
                        ·
                      </span>
                      <ArabicRoles className="text-[24px] text-ink" roles={wordLetterRoles(w.id)} />
                      <span aria-hidden className="text-ink-muted">
                        ·
                      </span>
                      <CopyText line={wordGloss(w)} className="text-[14px] text-ink" />
                    </motion.button>
                  ) : (
                    <span className="flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-divider px-3 text-[13px] text-ink-muted">
                      <CustomGlyph name="lock" size={14} />
                      {alsoLabel(w)} · {lessonOfWord(w) ? fillTemplate(CODEX_UI.slotLocked, { lesson: lessonLabel(lessonOfWord(w)!) }) : CODEX_UI.slotLater}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {patterns.length > 0 ? (
        <section className="flex flex-col gap-3 border-b border-divider p-5 sm:p-7" aria-label={CODEX_UI.shapesTitle}>
          <h3 className="text-[16px] font-bold tracking-[-0.01em] text-ink">{CODEX_UI.shapesTitle}</h3>
          <ul className="flex flex-col divide-y divide-divider">
            {patterns.map((id) => {
              const p = PATTERN_ENTITIES[id];
              return (
                <li key={id} className="grid gap-1 py-3 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4">
                  <span className="flex items-center gap-2.5">
                    <span className="text-[14px] font-bold text-ink">{p.tagLabel === "Already done" ? CODEX_UI.slotResult : p.tagLabel}</span>
                    <ArabicText className="text-[22px] text-ink-muted">{p.arabicTemplate}</ArabicText>
                  </span>
                  <p className="text-[15px] leading-relaxed text-ink-muted">{p.plainRule}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className="p-4 sm:p-6">
        <WordInspector key={wordId} wordId={wordId} onCraft={onCraft} />
      </div>
    </article>
  );
}

function FamilySlotCard({ slot, index, seen, selected, onSelect }: { slot: FamilySlot; index: number; seen: boolean; selected: boolean; onSelect: (id: WordId) => void }) {
  const { playing, play } = useTapAudio();
  const label = SLOT_LABEL[slot.kind];
  const word = slot.word;
  const frame = (body: ReactNode, extra?: string) => (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING, delay: index * 0.06 }}
      className={cn("flex min-h-[150px] flex-col rounded-xl border p-3.5", extra)}
      data-slot={slot.id}
    >
      {body}
    </motion.div>
  );

  if (!word || !seen) {
    const lesson = word ? lessonOfWord(word) : null;
    return frame(
      <>
        <span className="text-[13px] font-semibold text-ink-muted">{label}</span>
        <span className="mt-auto flex items-center gap-2 text-[13px] leading-snug text-ink-muted">
          <CustomGlyph name="lock" size={14} />
          {lesson ? fillTemplate(CODEX_UI.slotLocked, { lesson: lessonLabel(lesson) }) : CODEX_UI.slotLater}
        </span>
      </>,
      "border-dashed border-divider bg-transparent",
    );
  }

  const on = playing === word.id;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: TAP_SCALE }}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING, delay: index * 0.06 }}
      onClick={() => {
        onSelect(word.id);
        void play(word.id, [wordAudioKey(word.id)]);
      }}
      aria-pressed={selected}
      aria-label={`${label}: hear the word and see its details`}
      data-playing={on ? "1" : undefined}
      className={cn(
        "flex min-h-[150px] flex-col items-start rounded-xl border bg-surface p-3.5 text-left transition-colors",
        selected ? "border-ink" : "border-divider hover:border-divider-strong",
      )}
      data-slot={slot.id}
      data-word={word.id}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-ink-muted">{label}</span>
        <span className="text-ink-muted">{on ? <AudioWave on /> : <CustomGlyph name="speaker" size={14} />}</span>
      </span>
      <span className="mt-1 inline-flex self-end leading-[1.6]">
        <ArabicRoles className="text-[34px] text-ink" roles={wordLetterRoles(word.id)} show={["root", "pattern"]} />
      </span>
      <span className="mt-auto flex flex-col">
        <span className="text-[13px] text-ink-muted italic">{wordTransliteration(word.id)}</span>
        <CopyText line={wordGloss(word)} className="text-[15px] font-semibold text-ink" />
      </span>
    </motion.button>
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
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-canvas"
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={SPRING}
      data-qa="root-sheet"
    >
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center border-b border-divider bg-canvas px-3">
        <button type="button" onClick={onClose} className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-ink-muted hover:text-ink" data-qa="codex-back">
          <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
          {CODEX_UI.backToIndex}
        </button>
      </header>
      <div className="px-3 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
    </motion.div>
  );
}
