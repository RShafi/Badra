"use client";

import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { ROOTS, isPatternRole, wordsOfRoot } from "@/data/mvpLexicon";
import type { RootId, WordId } from "@/data/types";
import { ROOT_FAMILY_BONUS } from "@/engine/idleEconomy";
import { cn } from "@/lib/cn";
import { getLabel, labelText, roleLabel } from "@/lib/uiLabels";
import { useBadraStore, useUiTier } from "@/store/useBadraStore";

/** A root's family: Foundation words, then derived pattern words. Selecting a word drives the inspector. */
export function FamilyTree({ rootId, selected, onSelect }: { rootId: RootId; selected: WordId | null; onSelect: (id: WordId) => void }) {
  const tier = useUiTier();
  const unlocked = useBadraStore((s) => s.unlockedWords);
  const root = ROOTS[rootId];
  const words = wordsOfRoot(rootId);
  const grown = words.filter((w) => unlocked[w.id]).length;
  const mastered = grown === words.length;
  const groups = [
    { label: "Root Foundation", items: words.filter((w) => !isPatternRole(w.role)) },
    { label: "Pattern Words", items: words.filter((w) => isPatternRole(w.role)) },
  ];

  return (
    <SurfacePlate padding="md" className="flex flex-col gap-4" aria-label={`${root.core} family`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <ArabicText variant="calligraphy" className="text-[36px] text-learn">
            {root.letters.join("-")}
          </ArabicText>
          <p className="text-sm text-ink-muted">
            <UiLabelText label={getLabel("root", tier)} /> · {root.core} · {grown}/{words.length} grown
          </p>
        </div>
        {mastered ? (
          <span className="flex flex-col items-end gap-0.5 text-right" data-qa="mastery-badge">
            <span className="flex items-center gap-1 rounded-full border border-gold-lip bg-[color-mix(in_srgb,var(--gold)_22%,var(--surface-elevated))] px-2.5 py-0.5 text-xs font-extrabold text-ink">
              <CustomGlyph name="star" size={14} className="text-gold-lip" />
              Family mastered
            </span>
            <span className="text-xs font-semibold text-gold-lip">+{Math.round(ROOT_FAMILY_BONUS * 100)}% Idle Ink</span>
          </span>
        ) : null}
      </div>

      {groups.map((g) =>
        g.items.length ? (
          <div key={g.label} className="flex flex-col gap-2">
            <h4 className="text-xs font-bold text-ink-muted">{g.label}</h4>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {g.items.map((w) => {
                const p = unlocked[w.id];
                const role = isPatternRole(w.role) ? labelText(roleLabel(w.role, 1)) : w.role === "verb" ? "Action" : "Thing";
                return (
                  <li key={w.id}>
                    <CeramicButton
                      variant="neutral"
                      fullWidth
                      aria-pressed={selected === w.id}
                      onClick={() => onSelect(w.id)}
                      className={cn("min-h-14 justify-between gap-2 px-3", selected === w.id && "translate-y-[2px] bg-surface shadow-[0_1px_0_var(--ink)]", !p && "text-ink-muted")}
                      data-word={w.id}
                      data-grown={p ? "1" : "0"}
                    >
                      <span className="flex flex-col items-start text-left leading-tight">
                        <span className="text-sm font-bold">{w.english}</span>
                        <span className="text-[11px] font-semibold text-ink-muted">
                          {p ? `${p.starTier}★ · ${role}` : w.craftInkCost !== null ? `Craft · ${w.craftInkCost} Ink` : "Not grown yet"}
                        </span>
                      </span>
                      {p ? (
                        <ArabicText variant="calligraphy" className="text-2xl">
                          {p.starTier === 1 ? w.voweled : w.partial}
                        </ArabicText>
                      ) : (
                        <CustomGlyph name="lock" size={18} />
                      )}
                    </CeramicButton>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null,
      )}
    </SurfacePlate>
  );
}

/** First grown word of a family (falls back to the first word). */
export function defaultWordOf(rootId: RootId, unlocked: Partial<Record<WordId, unknown>>): WordId {
  const words = wordsOfRoot(rootId);
  return (words.find((w) => unlocked[w.id]) ?? words[0]).id;
}

