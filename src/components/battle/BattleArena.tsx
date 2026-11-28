"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { useNavTakeover } from "@/components/nav/NavShell";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { STAGES, stageByIndex, type StageConfig } from "@/data/mvpStages";
import type { WordId } from "@/data/types";
import { boardFromState, familyStatus, hasAnyUnit, resolveSeal, simulateBattle, type BattleResult, type FamilyStatus } from "@/engine/battleSim";
import { deployedWordIds, isStageUnlocked } from "@/engine/gameState";
import type { Milestone } from "@/engine/gameTypes";
import { isEquipSlotUnlocked, isFeatureUnlocked } from "@/engine/milestones";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { PC_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { useBadraStore, type ActionResult } from "@/store/useBadraStore";
import { BossSealModal } from "./BossSealModal";
import { EnemyGrid, PlayerGrid, chipForm } from "./SquadBoard";
import { useBattlePlayback } from "./useBattlePlayback";
import { WordBench } from "./WordBench";

type Phase = "edit" | "seal" | "playing" | "result";

interface Outcome {
  victory: boolean;
  ink: number;
  firstClear: boolean;
  milestoneBefore: Milestone;
  milestoneAfter: Milestone;
  reason?: string;
}

const MILESTONE_UNLOCKS: Partial<Record<Milestone, string>> = {
  2: "Root Garden, Idle Ink, the Ward slot and Family Bonuses are open.",
  4: "Chapter 2 stages and 2★ / 3★ challenges are open.",
};

/**
 * `/battle` 3×2 Auto-Battler (SPEC §3, §6). Mobile: stage + boss hint → squad grid → tabbed bench with a
 * pinned Battle CTA (collapses during playback). PC: top bar → player grid vs enemy grid → wide bench.
 */
export function BattleArena() {
  const isPc = useMediaQuery(PC_QUERY);
  const store = useBadraStore();
  const [stageIndex, setStageIndex] = useState<number | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("edit");
  const [result, setResult] = useState<BattleResult | null>(null);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [message, setMessage] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const milestone = store.milestone;
  const board = useMemo(() => boardFromState(store), [store]);
  const familyOn = isFeatureUnlocked("familyBonus", milestone);
  const families = useMemo(() => familyStatus(board, familyOn), [board, familyOn]);
  const openStages = STAGES.filter((s) => isStageUnlocked(store, s.stageIndex));
  const defaultIndex = isStageUnlocked(store, store.highestStageCleared + 1) ? store.highestStageCleared + 1 : (openStages.at(-1)?.stageIndex ?? 1);
  const stage = stageByIndex(stageIndex ?? defaultIndex) ?? STAGES[0];
  const preview = useMemo(() => simulateBattle(board, stage, 0, false, { familyBonus: familyOn }), [board, stage, familyOn]);
  const roster = result?.roster ?? preview.roster;

  const playback = useBattlePlayback(phase === "playing" || phase === "result" ? result : null, speed, {
    resonanceWord: (slot) => store.squad.units[slot] ?? undefined,
    sealWord: stage.seal?.wordId,
  });
  useNavTakeover(phase === "playing");

  // Playback finished → record the clear (first clear pays Ink and may raise the Milestone).
  const recorded = useRef<BattleResult | null>(null);
  useEffect(() => {
    // Only this battle's playback can finish it: right after a new result is set, the playback state
    // still belongs to the previous battle for one render.
    if (phase !== "playing" || !result || playback.state.source !== result || !playback.state.finished || recorded.current === result) return;
    recorded.current = result;
    const before = useBadraStore.getState();
    const firstClear = stage.stageIndex > before.highestStageCleared;
    let r: ActionResult = { ok: true };
    if (result.outcome === "victory") r = before.recordStageClear(stage.stageIndex);
    const after = useBadraStore.getState();
    queueMicrotask(() => {
      setOutcome({
        victory: result.outcome === "victory",
        ink: result.outcome === "victory" && firstClear && r.ok ? stage.inkReward : 0,
        firstClear,
        milestoneBefore: before.milestone,
        milestoneAfter: after.milestone,
        reason: r.ok ? undefined : r.reason,
      });
      setPhase("result");
    });
  }, [phase, result, playback.state.source, playback.state.finished, stage]);

  if (!store.hydrated) {
    return (
      <SurfacePlate padding="lg" className="min-h-72">
        <span className="sr-only">Loading the arena</span>
      </SurfacePlate>
    );
  }
  if (milestone < 1) {
    return (
      <SurfacePlate padding="lg" className="flex items-center gap-3">
        <CustomGlyph name="battle" size={26} className="text-play" />
        <p className="text-[15px] text-ink">Finish Lesson 1-1 to field your first two tiles.</p>
      </SurfacePlate>
    );
  }

  const act = (r: ActionResult) => setMessage(r.ok ? null : r.reason);
  const deployed = deployedWordIds(store);
  const editing = phase === "edit";

  const removeTile = (id: WordId) => {
    const { squad } = store;
    const unitSlot = squad.units.indexOf(id);
    const toolSlot = squad.tools.indexOf(id);
    if (unitSlot >= 0) return act(store.clearSlot(unitSlot));
    if (toolSlot >= 0) return act(store.equipTool(toolSlot, null));
    if (squad.frontTerrain === id) return act(store.setTerrain("front", null));
    if (squad.backTerrain === id) return act(store.setTerrain("back", null));
    if (squad.ward === id) return act(store.setWard(null));
  };

  const onBenchTile = (id: WordId) => {
    if (deployed.has(id)) return removeTile(id);
    const { squad } = store;
    switch (WORDS[id].role) {
      case "unit": {
        const target = selectedSlot !== null && squad.units[selectedSlot] === null ? selectedSlot : squad.units.indexOf(null);
        if (target < 0) return setMessage("Every slot is full — remove a unit first.");
        act(store.deployUnit(target, id));
        setSelectedSlot(null);
        return;
      }
      case "tool": {
        const hosts = squad.units.map((u, i) => (u ? i : -1)).filter((i) => i >= 0);
        if (hosts.length === 0) return setMessage("Tools attach to a Unit — deploy a Unit first.");
        const target = selectedSlot !== null && squad.units[selectedSlot] ? selectedSlot : (hosts.find((i) => squad.tools[i] === null) ?? hosts[0]);
        return act(store.equipTool(target, id));
      }
      case "place":
        return act(store.setTerrain(!squad.frontTerrain ? "front" : !squad.backTerrain ? "back" : "front", id));
      case "ward":
        return act(store.setWard(id));
    }
  };

  const onSlot = (slot: number) => {
    if (store.squad.units[slot] && selectedSlot === slot) {
      act(store.clearSlot(slot));
      setSelectedSlot(null);
      return;
    }
    setSelectedSlot(selectedSlot === slot ? null : slot);
  };

  const run = (sealBroken: boolean) => {
    const r = simulateBattle(board, stage, `${stage.id}:${Date.now()}`, sealBroken, { familyBonus: familyOn });
    recorded.current = null;
    setOutcome(null);
    setResult(r);
    setPhase("playing");
  };

  const startBattle = () => {
    if (!hasAnyUnit(board)) return setMessage("Deploy at least one Unit first.");
    setMessage(null);
    setSelectedSlot(null);
    if (stage.seal && resolveSeal(board, stage, false).active) return setPhase("seal");
    run(false);
  };

  const backToSquad = () => {
    setPhase("edit");
    setResult(null);
    setOutcome(null);
  };

  const showTools = isEquipSlotUnlocked("tool", milestone);
  const showWard = isEquipSlotUnlocked("ward", milestone);
  const sealPreview = stage.seal ? resolveSeal(board, stage, false) : null;

  const playerGrid = (
    <PlayerGrid
      squad={store.squad}
      unlocked={store.unlockedWords}
      roster={roster}
      playback={phase === "edit" ? null : playback.state}
      editing={editing}
      selectedSlot={selectedSlot}
      showTools={showTools}
      onSlot={onSlot}
      onRemoveTerrain={(row) => act(store.setTerrain(row, null))}
    />
  );
  const enemyGrid = <EnemyGrid stage={stage} playback={phase === "edit" ? null : playback.state} />;

  return (
    <div className="flex flex-col gap-4 pb-24 lg:pb-0" data-phase={phase}>
      {/* Top bar: stage selector, boss hint, Family Bonuses */}
      <SurfacePlate padding="sm" className="flex flex-col gap-3 px-4 lg:flex-row lg:items-center lg:justify-between" aria-label="Stage">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold text-ink-muted">
            Stage {stage.id}
            {stage.isBossStage ? " · Boss" : ""}
          </p>
          <h2 className={cn("text-xl leading-tight font-extrabold", stage.isBossStage ? "text-play" : "text-ink")}>{stage.name}</h2>
          {editing ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a stage">
              {openStages.map((s) => (
                <CeramicButton key={s.id} size="sm" variant={s.stageIndex === stage.stageIndex ? "play" : "neutral"} aria-pressed={s.stageIndex === stage.stageIndex} onClick={() => setStageIndex(s.stageIndex)} data-stage={s.id}>
                  {s.id}
                  {s.stageIndex <= store.highestStageCleared ? <CustomGlyph name="check" size={14} /> : null}
                </CeramicButton>
              ))}
            </div>
          ) : null}
        </div>
        {stage.seal ? <BossHint stage={stage} sealActive={sealPreview?.active ?? true} /> : <EnemySummary stage={stage} />}
        {familyOn ? <FamilyBar families={families} /> : null}
      </SurfacePlate>

      {isPc ? (
        <div className="grid grid-cols-2 gap-6">
          <SurfacePlate padding="md">{playerGrid}</SurfacePlate>
          <SurfacePlate padding="md">{enemyGrid}</SurfacePlate>
        </div>
      ) : (
        <>
          {!editing ? <SurfacePlate padding="sm">{enemyGrid}</SurfacePlate> : null}
          <SurfacePlate padding="sm">{playerGrid}</SurfacePlate>
        </>
      )}

      {editing && showWard ? (
        <SurfacePlate padding="sm" className="flex items-center justify-between gap-3 px-4" aria-label="Ward slot" data-qa="ward-slot">
          <span className="text-xs font-bold text-ink-muted">Ward slot</span>
          {store.squad.ward && store.unlockedWords[store.squad.ward] ? (
            <CeramicButton size="sm" variant="neutral" onClick={() => act(store.setWard(null))} aria-label={`Remove ${WORDS[store.squad.ward].english} ward`} data-ward={store.squad.ward}>
              <ArabicText variant="calligraphy" className="text-lg">
                {chipForm(store.squad.ward, store.unlockedWords[store.squad.ward]!.starTier)}
              </ArabicText>
              <span className="text-[11px]">{WORDS[store.squad.ward].english}</span>
            </CeramicButton>
          ) : (
            <span className="text-[11px] text-ink-muted">Empty — pick from the Wards tab</span>
          )}
        </SurfacePlate>
      ) : null}

      {message ? (
        <p className="text-center text-sm font-semibold text-error-lip" role="status">
          {message}
        </p>
      ) : null}

      {editing && !hasAnyUnit(board) ? (
        <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between" data-qa="auto-deploy-helper">
          <p className="text-[15px] text-ink">Your board is empty. Deploy a Unit to battle — or let Badra pick a squad from your tiles.</p>
          <CeramicButton variant="learn" onClick={() => act(store.autoDeploy(stage.stageIndex))} data-qa="auto-deploy">
            Auto-Deploy Best Squad
          </CeramicButton>
        </SurfacePlate>
      ) : null}

      {editing ? (
        <>
          <SurfacePlate padding="md">
            <WordBench milestone={milestone} unlocked={store.unlockedWords} deployed={deployed} onTile={onBenchTile} />
            <p className="mt-1 text-xs text-ink-muted">Tap a tile to deploy it, or tap it again to bench it. Tap an empty slot first to choose where a Unit goes; tap a Unit twice to remove it.</p>
          </SurfacePlate>
          <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 lg:static">
            <CeramicButton variant="play" size="lg" fullWidth onClick={startBattle} disabled={!hasAnyUnit(board)} data-qa="battle-cta">
              <CustomGlyph name="battle" size={20} />
              Battle
            </CeramicButton>
          </div>
        </>
      ) : null}

      {phase === "playing" ? (
        <PlaybackControls speed={speed} setSpeed={setSpeed} tick={playback.state.tick} onSkip={playback.skip} />
      ) : null}

      {phase === "seal" && stage.seal ? <BossSealModal stage={stage} onResolve={run} onClose={() => setPhase("edit")} /> : null}

      {phase === "result" && outcome ? (
        <ResultModal outcome={outcome} stage={stage} result={result!} onClose={backToSquad} onNext={() => {
          const next = stageByIndex(stage.stageIndex + 1);
          if (next && isStageUnlocked(useBadraStore.getState(), next.stageIndex)) setStageIndex(next.stageIndex);
          backToSquad();
        }} />
      ) : null}
    </div>
  );
}

function BossHint({ stage, sealActive }: { stage: StageConfig; sealActive: boolean }) {
  const seal = stage.seal!;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-divider bg-surface-elevated px-3 py-1.5" data-qa="boss-hint">
      <ArabicText variant="calligraphy" className="text-[30px] text-error">
        {WORDS[seal.wordId].voweled}
      </ArabicText>
      <p className="text-xs text-ink-muted">
        {sealActive ? (
          <>
            Seal word. Field a{" "}
            <ArabicText variant="calligraphy" className="text-base text-learn">
              {ROOTS[seal.counterRootId].letters.join("-")}
            </ArabicText>{" "}
            tile or spot its root to break the {Math.round(seal.damageReduction * 100)}% seal.
          </>
        ) : (
          <span className="font-bold text-learn">Your squad shatters this seal.</span>
        )}
      </p>
    </div>
  );
}

function EnemySummary({ stage }: { stage: StageConfig }) {
  return (
    <p className="text-xs text-ink-muted">
      {stage.enemies.length} {stage.enemies.length === 1 ? "enemy" : "enemies"} · {stage.enemies.reduce((s, e) => s + e.hp, 0)} total HP · +{stage.inkReward} Ink first clear
    </p>
  );
}

function FamilyBar({ families }: { families: FamilyStatus[] }) {
  if (families.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Family Bonuses" data-qa="family-bar">
      {families.map((f) => (
        <li
          key={f.rootId}
          className={cn("flex items-center gap-1.5 rounded-lg border px-2 text-[11px] font-bold", f.bonus > 0 ? "border-learn text-learn" : "border-divider text-ink-muted")}
          data-family={f.rootId}
          data-count={f.count}
        >
          <ArabicText variant="calligraphy" className="text-base">
            {ROOTS[f.rootId].letters.join("-")}
          </ArabicText>
          {f.count >= 3 ? `${f.count}/3 · +40% · Resonance` : `${f.count}/2${f.bonus > 0 ? " · +20%" : ""}`}
        </li>
      ))}
    </ul>
  );
}

function PlaybackControls({ speed, setSpeed, tick, onSkip }: { speed: 1 | 2; setSpeed: (s: 1 | 2) => void; tick: number; onSkip: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3" data-qa="playback-controls">
      <span className="text-sm font-semibold text-ink-muted tabular-nums">{((tick * 250) / 1000).toFixed(1)}s / 20s</span>
      <div className="flex gap-2">
        {([1, 2] as const).map((s) => (
          <CeramicButton key={s} size="sm" variant={speed === s ? "play" : "neutral"} aria-pressed={speed === s} onClick={() => setSpeed(s)}>
            {s}×
          </CeramicButton>
        ))}
        <CeramicButton size="sm" variant="neutral" onClick={onSkip}>
          Skip
        </CeramicButton>
      </div>
    </div>
  );
}

function ResultModal({ outcome, stage, result, onClose, onNext }: { outcome: Outcome; stage: StageConfig; result: BattleResult; onClose: () => void; onNext: () => void }) {
  useLessonKeys({ onEnter: outcome.victory ? onNext : onClose, onEscape: onClose }, { modal: true });
  const unlock = outcome.milestoneAfter > outcome.milestoneBefore ? MILESTONE_UNLOCKS[outcome.milestoneAfter] : undefined;
  const next = stageByIndex(stage.stageIndex + 1);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[color-mix(in_srgb,var(--ink)_35%,transparent)] p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <SurfacePlate tone="elevated" padding="lg" className="flex w-full max-w-sm flex-col gap-4" data-qa={outcome.victory ? "victory" : "defeat"}>
        <div>
          <p className={cn("text-sm font-bold", outcome.victory ? "text-learn" : "text-play")}>
            Stage {stage.id} · {((result.ticks * 250) / 1000).toFixed(1)}s
          </p>
          <h2 id="result-title" className="text-[28px] font-extrabold tracking-[-0.02em] text-ink">
            {outcome.victory ? "Victory" : "Defeat"}
          </h2>
        </div>
        {outcome.victory ? (
          <p className="flex items-center gap-1.5 text-lg font-extrabold text-gold-lip" data-qa="stage-ink">
            <CustomGlyph name="ink" size={20} />
            {outcome.firstClear ? `+${outcome.ink} Ink · first clear` : "Already cleared — no extra Ink"}
          </p>
        ) : (
          <p className="text-[15px] text-ink-muted">
            {result.sealActive ? "The seal held. Spot its root letters, or field a tile from its counter-root. " : ""}
            Try adding a Place or Ward, upgrading levels in the Root Garden, or glazing tiles to 2★ with reviews.
          </p>
        )}
        {unlock ? (
          <SurfacePlate padding="sm" className="px-3 text-[15px] font-semibold text-learn" data-qa="milestone-unlock">
            {unlock}
          </SurfacePlate>
        ) : null}
        {outcome.reason ? <p className="text-sm text-error-lip">{outcome.reason}</p> : null}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          {outcome.victory && next ? (
            <CeramicButton variant="play" fullWidth onClick={onNext}>
              Next stage
            </CeramicButton>
          ) : null}
          <CeramicButton variant="neutral" fullWidth onClick={onClose}>
            Back to squad
          </CeramicButton>
        </div>
      </SurfacePlate>
    </div>
  );
}
