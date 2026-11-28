"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";
import { ArabicText, CeramicButton, CustomGlyph, ProgressBar, SurfacePlate } from "@/components/ceramic";
import { WORDS } from "@/data/mvpLexicon";
import type { StageConfig } from "@/data/mvpStages";
import type { WordId } from "@/data/types";
import type { CombatantSnapshot } from "@/engine/battleSim";
import type { SquadState, WordProgress } from "@/engine/gameTypes";
import { cn } from "@/lib/cn";
import { fighterKey, type FighterKey, type PlaybackState } from "./useBattlePlayback";

const ROWS = [
  { label: "Front", slots: [0, 1, 2] },
  { label: "Back", slots: [3, 4, 5] },
] as const;

const FLOAT_TONE = {
  damage: "text-error-lip",
  crit: "text-error-lip font-extrabold",
  heal: "text-learn",
  shield: "text-ink-muted",
  resonance: "text-gold-lip font-extrabold",
} as const;

/** Short Arabic form for a tile chip: 1★ voweled, otherwise the 2★ partial (3★ never appears alone). */
export function chipForm(wordId: WordId, star: number) {
  const w = WORDS[wordId];
  return star === 1 ? w.voweled : w.partial;
}

function Floaters({ k, playback }: { k: FighterKey; playback: PlaybackState | null }) {
  const mine = playback?.floaters.filter((f) => f.key === k) ?? [];
  return (
    <span className="pointer-events-none absolute inset-x-0 -top-1 flex flex-col items-center" aria-hidden>
      <AnimatePresence>
        {mine.map((f) => (
          <motion.span
            key={f.id}
            initial={{ y: 6, opacity: 0 }}
            animate={{ y: -14, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className={cn("text-sm font-bold tabular-nums", FLOAT_TONE[f.tone])}
            data-floater={f.tone}
          >
            {f.text}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

/** Live fighter body (HP bar, shield, floaters, KO / strike / resonance states). */
function FighterBody({ k, name, arabic, maxHp, playback, children, boss }: { k: FighterKey; name: string; arabic?: string; maxHp: number; playback: PlaybackState | null; children?: ReactNode; boss?: boolean }) {
  const hp = playback?.hp[k] ?? maxHp;
  const shield = playback?.shield[k] ?? 0;
  const ko = playback?.ko.includes(k) ?? false;
  const flashing = playback?.flashing.includes(k) ?? false;
  const striking = playback?.striking.includes(k) ?? false;
  return (
    <motion.div
      className={cn("relative flex w-full flex-col items-center gap-1", ko && "opacity-35")}
      animate={striking ? { y: [0, -4, 0] } : { y: 0 }}
      transition={{ duration: 0.18 }}
      data-fighter={k}
      data-ko={ko ? "1" : undefined}
    >
      {flashing ? <span aria-hidden className="absolute -inset-1 rounded-xl border-2 border-gold" data-qa="resonance-flash" /> : null}
      <Floaters k={k} playback={playback} />
      {arabic ? (
        <ArabicText variant="calligraphy" className="text-[24px] text-ink">
          {arabic}
        </ArabicText>
      ) : null}
      <span className={cn("text-xs font-bold text-ink", boss && "text-play")}>{name}</span>
      {children}
      <ProgressBar value={hp} max={maxHp} tone={k.startsWith("enemy") ? "play" : "learn"} size="sm" label={`${name} HP`} />
      <span className="text-[11px] font-semibold text-ink-muted tabular-nums">
        {Math.round(hp)}/{maxHp}
        {shield > 0 ? ` · +${shield} shield` : ""}
      </span>
    </motion.div>
  );
}

/** Player 3×2 grid. Edit mode: tap an empty slot to target it, tap a unit to select / remove it. */
export function PlayerGrid({
  squad,
  unlocked,
  roster,
  playback,
  editing,
  selectedSlot,
  showTools,
  onSlot,
  onRemoveTerrain,
}: {
  squad: SquadState;
  unlocked: Partial<Record<WordId, WordProgress>>;
  /** Fighters after all multipliers (preview before a battle, the real roster during one). */
  roster: readonly CombatantSnapshot[];
  /** Null outside playback. */
  playback: PlaybackState | null;
  editing: boolean;
  selectedSlot: number | null;
  showTools: boolean;
  onSlot: (slot: number) => void;
  onRemoveTerrain: (row: "front" | "back") => void;
}) {
  return (
    <div className="flex flex-col gap-3" aria-label="Your squad">
      {ROWS.map((row) => {
        const terrainId = row.label === "Front" ? squad.frontTerrain : squad.backTerrain;
        const terrain = terrainId ? unlocked[terrainId] : undefined;
        return (
          <div key={row.label} className="flex flex-col gap-1.5" data-row={row.label.toLowerCase()}>
            <div className="flex min-h-9 items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink-muted">{row.label} row</span>
              {terrainId && terrain ? (
                editing ? (
                  <CeramicButton size="sm" variant="neutral" onClick={() => onRemoveTerrain(row.label === "Front" ? "front" : "back")} aria-label={`Remove ${WORDS[terrainId].english} from ${row.label} row`} data-terrain={terrainId}>
                    <ArabicText variant="calligraphy" className="text-lg">
                      {chipForm(terrainId, terrain.starTier)}
                    </ArabicText>
                    <span className="text-[11px]">{row.label === "Front" ? "+20% HP" : "+20% ATK"}</span>
                  </CeramicButton>
                ) : (
                  <span className="flex items-center gap-1.5 rounded-lg border border-divider bg-surface-elevated px-2 text-[11px] font-semibold text-ink-muted" data-terrain={terrainId}>
                    <ArabicText variant="calligraphy" className="text-lg text-ink">
                      {chipForm(terrainId, terrain.starTier)}
                    </ArabicText>
                    {row.label === "Front" ? "+20% HP" : "+20% ATK"}
                  </span>
                )
              ) : (
                <span className="text-[11px] text-ink-muted">No Place</span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {row.slots.map((slot) => {
                const unitId = squad.units[slot];
                const toolId = squad.tools[slot];
                const unit = unitId ? unlocked[unitId] : undefined;
                const tool = toolId ? unlocked[toolId] : undefined;
                const k = fighterKey("player", slot);
                const snap = roster.find((c) => c.side === "player" && c.slot === slot);
                const body =
                  unitId && unit ? (
                    <FighterBody k={k} name={WORDS[unitId].english} arabic={chipForm(unitId, unit.starTier)} maxHp={snap?.maxHp ?? 0} playback={playback}>
                      {showTools ? (
                        toolId && tool ? (
                          <span className="flex items-center gap-1 rounded-md border border-divider bg-surface px-1.5 text-[10px] font-semibold text-ink-muted" data-tool={toolId}>
                            <ArabicText variant="calligraphy" className="text-sm text-ink">
                              {chipForm(toolId, tool.starTier)}
                            </ArabicText>
                            Tool
                          </span>
                        ) : (
                          <span className="text-[10px] text-ink-muted">No tool</span>
                        )
                      ) : null}
                    </FighterBody>
                  ) : null;

                if (!editing) {
                  return (
                    <SurfacePlate key={slot} tone={unitId ? "elevated" : "surface"} padding="none" className="flex min-h-[124px] items-center justify-center px-1.5 py-2" data-slot={slot}>
                      {body ?? <span className="sr-only">Empty slot {slot + 1}</span>}
                    </SurfacePlate>
                  );
                }
                return (
                  <CeramicButton
                    key={slot}
                    variant="neutral"
                    onClick={() => onSlot(slot)}
                    aria-pressed={selectedSlot === slot}
                    aria-label={unitId ? `${WORDS[unitId].english} in slot ${slot + 1}` : `Empty slot ${slot + 1}`}
                    className={cn("min-h-[124px] flex-col px-1.5 py-2", !unitId && "text-divider", selectedSlot === slot && "translate-y-[2px] bg-surface shadow-[0_1px_0_var(--ink)]")}
                    data-slot={slot}
                  >
                    {body ?? <CustomGlyph name="seed" size={20} />}
                  </CeramicButton>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Enemy / Boss side. Boss shows its seal state. */
export function EnemyGrid({ stage, playback }: { stage: StageConfig; playback: PlaybackState | null }) {
  const sealActive = playback ? playback.sealActive : stage.seal !== undefined;
  const exposed = playback ? playback.tick < playback.exposedUntil : false;
  return (
    <div className="flex flex-col gap-3" aria-label="Enemies">
      {ROWS.map((row) => {
        const enemies = stage.enemies.filter((e) => (row.slots as readonly number[]).includes(e.slot));
        if (enemies.length === 0) return null;
        return (
          <div key={row.label} className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-ink-muted">
              {row.label} row{exposed ? " · Exposed +15%" : ""}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {row.slots.map((slot) => {
                const e = enemies.find((x) => x.slot === slot);
                if (!e) return <span key={slot} />;
                return (
                  <SurfacePlate key={slot} tone="elevated" padding="none" className={cn("flex min-h-[124px] items-center justify-center px-1.5 py-2", e.isBoss && "col-span-1 border-play")} data-enemy={slot}>
                    <FighterBody k={fighterKey("enemy", slot)} name={e.name ?? "Enemy"} maxHp={e.hp} playback={playback} boss={e.isBoss}>
                      {e.isBoss && stage.seal ? (
                        <span className={cn("flex items-center gap-1 text-[10px] font-bold", sealActive ? "text-error" : "text-learn")} data-qa="seal-state">
                          <CustomGlyph name="lock" size={12} />
                          {sealActive ? `Sealed −${Math.round(stage.seal.damageReduction * 100)}%` : "Seal shattered"}
                        </span>
                      ) : null}
                    </FighterBody>
                  </SurfacePlate>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
