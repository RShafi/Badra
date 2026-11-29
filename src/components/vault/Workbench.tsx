"use client";

import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { WORDS } from "@/data/mvpLexicon";
import { CHARMS, MAX_CHARMS, charmOf, charmSlotCount, type CharmKind } from "@/data/mvpVaults";
import type { WordId } from "@/data/types";
import type { Milestone, WordProgress } from "@/engine/gameTypes";
import { isCharmKindUnlocked } from "@/engine/milestones";
import { cn } from "@/lib/cn";
import { charmEffectLabel } from "@/lib/vaultInfo";

const KINDS: ReadonlyArray<{ kind: CharmKind; label: string }> = [
  { kind: "place", label: "Places" },
  { kind: "ward", label: "Wards" },
  { kind: "tool", label: "Tools" },
];

/** A charm word in its earned star form (Arabic only), compact. */
function CharmWord({ wordId, progress }: { wordId: WordId; progress?: WordProgress }) {
  const w = WORDS[wordId];
  const star = progress?.starTier ?? 1;
  return (
    <ArabicText variant="calligraphy" className="text-[28px] text-ink">
      {star === 1 ? w.voweled : star === 2 ? w.partial : w.unvoweled}
    </ArabicText>
  );
}

/**
 * Workbench Charms (SPEC §10C.5): up to 3 slotted Place / Ward / Tool words. Kinds appear as their
 * milestone unlocks them (M1 Places, M2 Wards, M3 Tools), and slots open one per milestone (1 at M1,
 * 2 at M2, 3 from M3). A slotted charm is a passive modifier and stays in the Forge deck as well.
 */
export function Workbench({
  milestone,
  unlocked,
  charms,
  onToggle,
  onAuto,
}: {
  milestone: Milestone;
  unlocked: Partial<Record<WordId, WordProgress>>;
  charms: readonly WordId[];
  onToggle: (wordId: WordId) => void;
  onAuto: () => void;
}) {
  const kinds = KINDS.filter((k) => isCharmKindUnlocked(k.kind, milestone));
  const available = CHARMS.filter((c) => unlocked[c.wordId] && isCharmKindUnlocked(c.kind, milestone));
  const open = charmSlotCount(milestone);
  const slots = Array.from({ length: MAX_CHARMS }, (_, i) => (i < open ? (charms[i] ?? null) : undefined));

  return (
    <section className="flex flex-col gap-3" aria-label="Workbench" data-qa="workbench">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold whitespace-nowrap text-ink">
          Workbench Charms{" "}
          <span className="text-sm font-semibold text-ink-muted">
            {charms.length}/{open}
          </span>
        </h2>
        {available.length > 0 ? (
          <CeramicButton size="sm" variant={charms.length === 0 ? "learn" : "neutral"} onClick={onAuto} data-qa="auto-slot" className="whitespace-nowrap">
            Auto-Slot Best Charms
          </CeramicButton>
        ) : null}
      </div>

      <p className="text-xs text-ink-muted">Charms are passive: each one changes your Forge math, and the word stays in your hand too.</p>
      <div className="grid grid-cols-3 gap-2" aria-label="Charm slots">
        {slots.map((id, i) =>
          id === undefined ? (
            <div key={i} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-divider text-center text-xs font-semibold text-ink-muted" data-charm-slot="locked">
              <CustomGlyph name="lock" size={16} />
              Opens at Milestone {i + 1}
            </div>
          ) : id ? (
            <SurfacePlate key={i} tone="elevated" padding="sm" className="flex min-h-24 flex-col items-center justify-center gap-1 text-center" data-charm-slot={id}>
              <CharmWord wordId={id} progress={unlocked[id]} />
              <span className="text-xs leading-snug text-ink-muted">
                <UiLabelText label={charmEffectLabel(charmOf(id)!.effect)} />
              </span>
            </SurfacePlate>
          ) : (
            <div key={i} className="flex min-h-24 items-center justify-center rounded-2xl border border-dashed border-divider text-xs font-semibold text-ink-muted" data-charm-slot="empty">
              Empty slot
            </div>
          ),
        )}
      </div>

      {available.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <CustomGlyph name="seed" size={16} />
          No charms yet — Place, Ward and Tool words grow from lessons and the Root Garden.
        </p>
      ) : (
        kinds.map(({ kind, label }) => {
          const items = available.filter((c) => c.kind === kind);
          if (items.length === 0) return null;
          return (
            <div key={kind} className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-ink">{label}</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {items.map((c) => {
                  const on = charms.includes(c.wordId);
                  const full = !on && charms.length >= open;
                  return (
                    <li key={c.wordId}>
                      <CeramicButton
                        variant="neutral"
                        fullWidth
                        onClick={() => onToggle(c.wordId)}
                        disabled={full}
                        aria-pressed={on}
                        data-charm={c.wordId}
                        className={cn("min-h-16 justify-start gap-3 px-3 py-2 text-left", on && "translate-y-[2px] bg-[color-mix(in_srgb,var(--learn)_12%,var(--surface-elevated))] shadow-[0_1px_0_var(--ink)]")}
                      >
                        <CharmWord wordId={c.wordId} progress={unlocked[c.wordId]} />
                        <span className="min-w-0 flex-1 text-sm leading-snug font-medium text-ink-muted">
                          <UiLabelText label={charmEffectLabel(c.effect)} />
                        </span>
                        <span className="text-xs font-bold text-ink">{on ? "Slotted" : full ? "Full" : "Slot"}</span>
                      </CeramicButton>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}
    </section>
  );
}
