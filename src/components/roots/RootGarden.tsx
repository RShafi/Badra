"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { useNavTakeover } from "@/components/nav/NavShell";
import { lessonLabel } from "@/data/mvpCurriculum";
import { ROOTS, ROOT_IDS, wordsOfRoot } from "@/data/mvpLexicon";
import type { RootId, WordId } from "@/data/types";
import { isRootUnlocked } from "@/engine/gameState";
import { TAB_MILESTONE } from "@/engine/milestones";
import { PC_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { cn } from "@/lib/cn";
import { useDevModeOn } from "@/store/devMode";
import { MASTERY_UI } from "@/data/promptTemplates";
import { effectiveRoot, muscleMemoryActive } from "@/engine/rootMastery";
import { useNow } from "@/hooks/useNow";
import { useBadraStore } from "@/store/useBadraStore";
import { EarlyCraftModal } from "./EarlyCraftModal";
import { EverydayWordsShelf } from "./EverydayWordsShelf";
import { FamilyTree, defaultWordOf } from "./FamilyTree";
import { WordInspector } from "./WordInspector";

type Selection = { rootId: RootId | null; wordId: WordId };

/**
 * Living Root Garden (SPEC §3). Mobile: 2-column Root grid, tapping opens a slide-over Family Tree +
 * Word Inspector. PC: 40/60 Split Codex. The Everyday Words shelf sits directly under the 5-Root grid.
 * Dev Mode opens the garden before its milestone and every root family, labeled "Dev preview" where the
 * learner has grown nothing yet (their real counts stay as they are).
 */
export function RootGarden() {
  const isPc = useMediaQuery(PC_QUERY);
  const devMode = useDevModeOn();
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const state = useBadraStore();
  const [picked, setPicked] = useState<Selection | null>(null);
  const [crafting, setCrafting] = useState<WordId | null>(null);

  if (!hydrated) {
    return (
      <SurfacePlate padding="lg" className="min-h-72">
        <span className="sr-only">Loading your garden</span>
      </SurfacePlate>
    );
  }

  if (state.milestone < TAB_MILESTONE.roots && !devMode) {
    return (
      <SurfacePlate padding="lg" className="flex items-center gap-3">
        <CustomGlyph name="roots" size={26} className="text-learn" />
        <p className="text-[15px] text-ink">Crack your first Vault to open the Root Garden.</p>
      </SurfacePlate>
    );
  }

  const firstRoot = ROOT_IDS.find((r) => isRootUnlocked(state, r)) ?? "ktb";
  // PC always shows a selection; mobile shows the sheet only after a tap.
  const pcSelection: Selection = picked ?? { rootId: firstRoot, wordId: defaultWordOf(firstRoot, state.unlockedWords) };
  const selection = isPc ? pcSelection : picked;

  const selectRoot = (rootId: RootId) => setPicked({ rootId, wordId: defaultWordOf(rootId, state.unlockedWords) });
  const selectWord = (wordId: WordId) => setPicked((cur) => ({ rootId: cur?.rootId ?? (isPc ? pcSelection.rootId : null), wordId }));
  const selectEveryday = (wordId: WordId) => setPicked({ rootId: null, wordId });

  const detail = selection ? (
    <div className="flex flex-col gap-4">
      {selection.rootId ? <FamilyTree rootId={selection.rootId} selected={selection.wordId} onSelect={selectWord} /> : null}
      <WordInspector key={selection.wordId} wordId={selection.wordId} onCraft={setCrafting} />
    </div>
  ) : null;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[40fr_60fr] lg:gap-6">
        <div className="flex flex-col gap-4">
          <ul className="grid grid-cols-2 gap-3" aria-label="Roots">
            {ROOT_IDS.map((rootId) => (
              <li key={rootId}>
                <RootTile rootId={rootId} devMode={devMode} active={selection?.rootId === rootId} onOpen={() => selectRoot(rootId)} />
              </li>
            ))}
          </ul>
          <EverydayWordsShelf selected={selection?.rootId === null ? selection.wordId : null} onSelect={selectEveryday} />
        </div>

        {isPc ? <div className="lg:sticky lg:top-8 lg:self-start">{detail}</div> : null}
      </div>

      {!isPc ? (
        <AnimatePresence>{picked ? <MobileSheet key="sheet" onClose={() => setPicked(null)}>{detail}</MobileSheet> : null}</AnimatePresence>
      ) : null}

      {crafting ? <EarlyCraftModal wordId={crafting} onClose={() => setCrafting(null)} /> : null}
    </>
  );
}

function RootTile({ rootId, devMode, active, onOpen }: { rootId: RootId; devMode: boolean; active: boolean; onOpen: () => void }) {
  const unlockedWords = useBadraStore((s) => s.unlockedWords);
  const rootMastery = useBadraStore((s) => s.mastery.roots[rootId]);
  const now = useNow();
  const root = ROOTS[rootId];
  // Root Mastery (SPEC §13): the tier as it stands today (gentle decay included), and a calm cue when it
  // drifted below its peak, never a warning.
  const tier = rootMastery && now !== null ? effectiveRoot(rootMastery, now).currentTier : (rootMastery?.currentTier ?? 0);
  const rebound = rootMastery && now !== null ? muscleMemoryActive(rootMastery, now) : false;
  const words = wordsOfRoot(rootId);
  const grown = words.filter((w) => unlockedWords[w.id]).length;
  const mastered = grown === words.length;
  const firstLesson = words[0].lessonId;

  if (grown === 0 && !devMode) {
    return (
      <SurfacePlate padding="sm" className="flex min-h-28 flex-col justify-between gap-1 text-ink-muted" aria-label={`${root.core} root, not grown`} data-root={rootId} data-grown="0">
        <span className="flex items-center justify-between">
          <ArabicText variant="calligraphy" className="text-[28px] text-ink-muted">
            {root.letters.join("-")}
          </ArabicText>
          <CustomGlyph name="lock" size={18} />
        </span>
        <span className="text-xs font-semibold">Grows in Lesson {lessonLabel(firstLesson)}</span>
      </SurfacePlate>
    );
  }

  return (
    <CeramicButton
      variant="neutral"
      fullWidth
      onClick={onOpen}
      aria-pressed={active}
      aria-label={`${root.core} root, ${grown} of ${words.length} words`}
      className={cn("min-h-28 flex-col items-stretch gap-1 px-3 py-2", active && "translate-y-[2px] bg-surface shadow-[0_1px_0_var(--ink)]")}
      data-root={rootId}
      data-grown={grown}
    >
      <span className="flex items-center justify-between">
        <ArabicText variant="calligraphy" className="text-[30px] text-learn">
          {root.letters.join("-")}
        </ArabicText>
        {mastered ? <CustomGlyph name="star" size={18} className="text-gold-lip" title="Family mastered" /> : null}
      </span>
      <span className="flex items-center justify-between gap-2 text-left text-sm font-bold text-ink">
        <span>
          {root.core} · {grown}/{words.length}
        </span>
        <span className="text-gold-lip tabular-nums" aria-label={`${MASTERY_UI.rootTier}: ${tier} of 3 stars`} data-qa="root-tier" data-tier={tier}>
          {tier}★
        </span>
      </span>
      {rebound ? (
        <span className="text-left text-xs font-semibold text-learn" data-qa="root-rebound">
          {MASTERY_UI.readyToSharpen}
        </span>
      ) : null}
      {grown === 0 ? (
        <span className="text-left text-xs font-semibold text-gold-lip" data-qa="dev-preview-root">
          Dev preview
        </span>
      ) : null}
    </CeramicButton>
  );
}

function MobileSheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useNavTakeover(true);
  useLessonKeys({ onEscape: onClose });
  const reduced = useReducedMotion();
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Root family"
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-canvas"
      initial={reduced ? false : { x: "100%" }}
      animate={{ x: 0 }}
      exit={reduced ? { opacity: 0 } : { x: "100%" }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      data-qa="root-sheet"
    >
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center border-b border-divider bg-canvas px-4">
        <button type="button" onClick={onClose} className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-ink-muted hover:text-ink">
          <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
          Roots
        </button>
      </header>
      <div className="px-4 py-4">{children}</div>
    </motion.div>
  );
}
