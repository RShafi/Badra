"use client";

import { useState } from "react";
import { CeramicButton, CustomGlyph, WordTile } from "@/components/ceramic";
import { ROOTS, WORD_IDS, WORDS } from "@/data/mvpLexicon";
import type { BattleRole, WordId } from "@/data/types";
import type { WordProgress } from "@/engine/gameTypes";
import { isEquipSlotUnlocked } from "@/engine/milestones";
import type { Milestone } from "@/engine/gameTypes";
import { cn } from "@/lib/cn";
import { tileStatLines } from "@/lib/tileInfo";

const TABS: ReadonlyArray<{ role: BattleRole; label: string }> = [
  { role: "unit", label: "Units" },
  { role: "tool", label: "Tools" },
  { role: "place", label: "Places" },
  { role: "ward", label: "Wards" },
];

/** A Battle Tile in its earned star form (3★ is always shown inside its phrase, never alone). */
export function TileFace({
  wordId,
  progress,
  selected,
  onClick,
  size = "md",
  label,
}: {
  wordId: WordId;
  progress: WordProgress;
  selected?: boolean;
  onClick?: () => void;
  size?: "md" | "lg";
  label?: string;
}) {
  const w = WORDS[wordId];
  const common = { selected, onClick, size, roleLabel: label ?? `Lv ${progress.level}`, "aria-label": `${w.english}, ${progress.starTier} star, level ${progress.level}`, "data-tile": wordId } as const;
  if (progress.starTier === 1) return <WordTile {...common} stars={1} voweled={w.voweled} english={w.english} rootLetters={w.rootId ? ROOTS[w.rootId].letters : undefined} />;
  if (progress.starTier === 2) return <WordTile {...common} stars={2} partial={w.partial} />;
  return <WordTile {...common} stars={3} unvoweled={w.unvoweled} contextPhrase={w.phraseUnvoweled} />;
}

/**
 * Tabbed Word Bench (SPEC §3): derived Battle Tiles only (unit / tool / place / ward). Tabs for slot kinds
 * the milestone hasn't unlocked are not rendered (M1 Units + Places, M2 Wards, M3 Tools).
 * Tapping a tile deploys it; tapping a deployed tile returns it to the bench.
 */
export function WordBench({
  milestone,
  unlocked,
  deployed,
  onTile,
}: {
  milestone: Milestone;
  unlocked: Partial<Record<WordId, WordProgress>>;
  deployed: ReadonlySet<WordId>;
  onTile: (wordId: WordId) => void;
}) {
  const tabs = TABS.filter((t) => isEquipSlotUnlocked(t.role, milestone));
  const [tab, setTab] = useState<BattleRole>("unit");
  const active = tabs.some((t) => t.role === tab) ? tab : "unit";
  const tiles = WORD_IDS.filter((id) => WORDS[id].role === active && unlocked[id]);

  return (
    <section className="flex flex-col gap-3" aria-label="Word Bench" data-qa="bench">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} role="tablist">
        {tabs.map((t) => (
          <CeramicButton key={t.role} size="sm" role="tab" aria-selected={active === t.role} variant={active === t.role ? "learn" : "neutral"} onClick={() => setTab(t.role)} data-tab={t.role}>
            {t.label}
          </CeramicButton>
        ))}
      </div>
      {tiles.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <CustomGlyph name="seed" size={16} />
          No {TABS.find((t) => t.role === active)!.label.toLowerCase()} yet — they grow from lessons and the Root Garden.
        </p>
      ) : (
        <ul className="flex snap-x gap-3 overflow-x-auto px-1 pt-1 pb-3" role="tabpanel">
          {tiles.map((id) => (
            <li key={id} className={cn("flex w-40 shrink-0 snap-start flex-col gap-1")}>
              <TileFace wordId={id} progress={unlocked[id]!} selected={deployed.has(id)} onClick={() => onTile(id)} label={deployed.has(id) ? "On board" : undefined} />
              <span className="line-clamp-2 px-1 text-[11px] leading-snug text-ink-muted">{tileStatLines(id, unlocked[id]!.starTier, unlocked[id]!.level)[0]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
