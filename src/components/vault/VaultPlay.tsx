"use client";

import { useEffect, useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, ProgressBar, SurfacePlate } from "@/components/ceramic";
import { FullScreenOverlay } from "@/components/lesson/FullScreenOverlay";
import { wordAudioKey } from "@/data/audioManifest";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import type { WordProgress } from "@/engine/gameTypes";
import {
  GLAZE_LADDER,
  MAX_FORGE_TILES,
  commitForge,
  lockAnswer,
  previewForge,
  redraw,
  startVault,
  type ForgeResult,
  type LockPrompt,
  type VaultRun,
  type VaultSetup,
} from "@/engine/vaultSim";
import { playAudio, playVaultCue, stopAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useDevMode } from "@/lib/devMode";
import { useAudioStatus } from "@/hooks/useAudioStatus";
import { LOCK_TEXT, meaningLockLabel, tileMathLine } from "@/lib/vaultInfo";
import { useBadraStore } from "@/store/useBadraStore";
import { HandTile } from "./HandTile";

const glazeText = (g: number) => `×${g.toFixed(1)}`;

function LockPanel({ lock, onHear }: { lock: LockPrompt; onHear: () => void }) {
  const dev = useDevMode();
  const { blocked } = useAudioStatus();
  const target = lock.kind === "root_chain" ? `root:${lock.rootId}` : lock.wordId;
  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-2 text-center" aria-live="polite" data-qa="lock" data-lock-kind={lock.kind} data-lock-target={dev ? target : undefined}>
      <p className="text-sm font-bold text-play">{LOCK_TEXT[lock.kind].name}</p>
      {lock.kind === "meaning" ? (
        <>
          <p className="text-[15px] text-ink-muted">Forge the word that means</p>
          <p className="text-[28px] leading-tight font-extrabold text-ink" data-qa="lock-meaning">
            <span className="text-play">{meaningLockLabel(lock.wordId).role}:</span> {meaningLockLabel(lock.wordId).meaning}
          </p>
        </>
      ) : lock.kind === "whisper" ? (
        <>
          <p className="text-[15px] text-ink-muted">Forge the word you hear</p>
          <CeramicButton variant={blocked ? "play" : "neutral"} size="lg" onClick={onHear} aria-label="Hear the whisper" data-blocked={blocked ? "1" : undefined}>
            <CustomGlyph name="speaker" size={22} />
            {blocked ? "Tap to hear" : "Hear it"}
            <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
              Space
            </span>
          </CeramicButton>
        </>
      ) : (
        <>
          <p className="text-[15px] text-ink-muted">Forge {lock.minTiles > 1 ? `${lock.minTiles} or more tiles` : "a tile"} from the root</p>
          <ArabicText variant="calligraphy" className="text-[44px] text-learn">
            {ROOTS[lock.rootId].letters.join("-")}
          </ArabicText>
        </>
      )}
      <span className="rounded-lg border border-divider bg-surface px-2 py-0.5 text-xs font-bold text-ink-muted" data-qa="lock-bonus">
        Lock bonus ?× — revealed when you forge
      </span>
    </SurfacePlate>
  );
}

function StatusBar({ setup, run }: { setup: VaultSetup; run: VaultRun }) {
  const { vault } = setup;
  return (
    <div className="flex flex-col gap-2" data-qa="vault-status">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-bold text-ink" data-qa="vault-score">
          {run.score} / {vault.targetScore}
        </span>
        <span className="font-semibold text-ink-muted">
          Forge {Math.min(vault.forges - run.forgesLeft + 1, vault.forges)} of {vault.forges}
          {vault.redraws > 0 ? ` · Redraw ${run.redrawsLeft}` : ""}
        </span>
      </div>
      <ProgressBar value={Math.min(run.score, vault.targetScore)} max={vault.targetScore} label="Vault score" size="sm" />
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="flex items-center gap-1 rounded-lg border border-divider bg-surface px-2 py-1 text-gold-lip" data-qa="glaze">
          Glaze {glazeText(GLAZE_LADDER[run.glazeStep])}
        </span>
        {run.glazeGuardReady ? <span className="rounded-lg border border-divider bg-surface px-2 py-1 text-learn">Glaze guarded</span> : null}
        {vault.bossLock ? (
          <span className={cn("flex items-center gap-1 rounded-lg border border-divider bg-surface px-2 py-1", run.bossLockActive ? "text-error" : "text-learn")} data-qa="boss-lock">
            <CustomGlyph name="lock" size={14} />
            {run.bossLockActive ? `Boss Lock holds · ×${vault.bossLock.scoreFactor}` : "Boss Lock broken"}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function MissReason({ result }: { result: ForgeResult }) {
  if (result.miss === "too_few") return <>A Root Chain needs {result.lock.kind === "root_chain" ? result.lock.minTiles : 2} or more tiles from its root.</>;
  if (result.miss === "off_target") {
    return result.lock.kind === "root_chain" ? <>Every tile must come from the Lock&apos;s root.</> : <>Every extra tile must share the target&apos;s root.</>;
  }
  return <>The Lock wanted:</>;
}

function Reveal({ result, run, onNext }: { result: ForgeResult; run: VaultRun; onNext: () => void }) {
  const answer = lockAnswer(result);
  const last = run.status !== "open";
  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col gap-3" aria-live="polite" data-qa="forge-reveal" data-hit={result.hit ? "1" : "0"}>
      {result.hit ? (
        <>
          <p className="flex items-center gap-2 text-lg font-extrabold text-learn-lip">
            <CustomGlyph name="check" size={20} />
            Lock hit — ×{result.lockMultiplier}
          </p>
          <p className="text-[15px] text-ink">
            Power {result.power} × Lock {result.lockMultiplier} × Glaze {glazeText(result.glaze)}
            {result.sealFactor < 1 ? ` × Boss Lock ${result.sealFactor}` : ""} = <span className="font-extrabold">+{result.score}</span>
          </p>
          {result.chain ? <p className="text-sm font-semibold text-gold-lip">Root chain! Your Glaze climbs an extra step.</p> : null}
        </>
      ) : (
        <>
          <p className="text-lg font-extrabold text-error-lip">Missed — this Forge burned</p>
          <p className="flex flex-wrap items-center gap-x-2 text-[15px] text-ink">
            <MissReason result={result} />
            {result.miss === "no_target" || result.miss === undefined
              ? answer.map((id) => (
                  <span key={id} className="inline-flex items-center gap-1">
                    <ArabicText variant="calligraphy" className="text-2xl text-learn">
                      {WORDS[id].voweled}
                    </ArabicText>
                    = {WORDS[id].english}
                  </span>
                ))
              : null}
          </p>
          <p className="text-sm text-ink-muted">{result.guardUsed ? "Your Ward kept the Glaze Streak." : "Glaze Streak reset to ×1.0."}</p>
        </>
      )}
      {result.lockBroken ? (
        <p className="text-sm font-bold text-learn">Boss Lock broken!{result.breakBonus ? ` +${result.breakBonus}` : ""}</p>
      ) : null}
      <div className="flex flex-wrap justify-center gap-3" aria-label="Forged tiles">
        {result.played.map((id) => (
          <span key={id} className="flex flex-col items-center text-center">
            <ArabicText variant="calligraphy" className="text-[28px] text-ink">
              {WORDS[id].voweled}
            </ArabicText>
            <span className="text-xs font-semibold text-ink-muted">{WORDS[id].english}</span>
          </span>
        ))}
      </div>
      <CeramicButton variant="play" size="lg" fullWidth onClick={onNext} data-qa="next-forge">
        {last ? "See the result" : "Next forge"}
        <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
          Enter
        </span>
      </CeramicButton>
    </SurfacePlate>
  );
}

/**
 * Active Vault (SPEC §10C): Lock → pick 1–3 hand tiles → Forge (the `?×` Lock bonus resolves only now)
 * → reveal → next Forge. Keys: `1`–`5` pick tiles, `Enter` forge / next, `Space` hear the whisper,
 * `Esc` leave (free).
 */
export function VaultPlay({
  setup,
  unlocked,
  onExit,
  onFinished,
}: {
  setup: VaultSetup;
  unlocked: Partial<Record<WordId, WordProgress>>;
  onExit: () => void;
  onFinished: (run: VaultRun) => void;
}) {
  const [run, setRun] = useState<VaultRun>(() => startVault(setup));
  const [selected, setSelected] = useState<WordId[]>([]);
  const [reveal, setReveal] = useState<ForgeResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const lock = run.lock;

  const hear = () => {
    if (lock.kind === "whisper") void playAudio(wordAudioKey(lock.wordId));
  };

  // Tap-to-play (v0.1.8): a new Whisper Lock plays on its own only with "Auto-play listening drills" on.
  useEffect(() => {
    if (reveal || run.status !== "open" || lock.kind !== "whisper" || !useBadraStore.getState().autoPlayDrills) return;
    void playAudio(wordAudioKey(lock.wordId));
  }, [reveal, run.status, lock]);

  // Tab hidden → silence (nothing else runs on a timer).
  useEffect(() => {
    const onVisibility = () => document.hidden && stopAudio();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  useEffect(() => () => stopAudio(), []);

  const toggle = (id: WordId) => {
    if (reveal) return;
    setMessage(null);
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < MAX_FORGE_TILES ? [...s, id] : s));
  };

  const forge = () => {
    if (reveal || selected.length === 0) return;
    const r = commitForge(setup, run, selected);
    if (!r.ok) return setMessage(r.reason);
    if (r.result?.lockBroken && setup.vault.bossLock) playVaultCue(wordAudioKey(setup.vault.bossLock.wordId));
    setRun(r.run);
    setReveal(r.result!);
    setSelected([]);
  };

  const doRedraw = () => {
    if (reveal) return;
    const r = redraw(setup, run, selected);
    if (!r.ok) return setMessage(r.reason);
    setRun(r.run);
    setSelected([]);
    setMessage(selected.length > 0 ? `Swapped ${selected.length} tile${selected.length === 1 ? "" : "s"} · a fresh Lock is up.` : "New hand · a fresh Lock is up.");
  };

  const next = () => {
    if (!reveal) return;
    setReveal(null);
    if (run.status !== "open") onFinished(run);
  };

  const keys = {
    onNumber: (n: number) => run.hand[n - 1] && toggle(run.hand[n - 1]),
    onEnter: () => (reveal ? next() : forge()),
    onSpace: hear,
  };

  const preview = previewForge(setup, run, selected);
  // Tutorial Vaults (1-1 – 1-3): point out chaining, from the public root markers only (never the Lock).
  const soloRoot = selected.length === 1 ? WORDS[selected[0]].rootId : null;
  const chainHint =
    setup.vault.vaultIndex <= 3 && soloRoot ? run.hand.filter((id) => id !== selected[0] && WORDS[id].rootId === soloRoot).slice(0, MAX_FORGE_TILES - 1).length : 0;

  return (
    <FullScreenOverlay
      keys={keys}
      label={setup.vault.id === "practice" ? "Practice Vault" : `Vault ${setup.vault.id}`}
      onClose={onExit}
      header={<span className="text-sm font-semibold text-play">{setup.vault.id === "practice" ? "Practice Vault" : `Vault ${setup.vault.id} · ${setup.vault.name}`}</span>}
    >
      <div className="flex flex-col gap-4" data-qa="vault-play" data-status={run.status}>
        <StatusBar setup={setup} run={run} />

        {reveal ? <Reveal result={reveal} run={run} onNext={next} /> : <LockPanel lock={lock} onHear={hear} />}

        {!reveal ? (
          <>
            <section aria-label="Your hand" data-qa="hand">
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {run.hand.map((id, i) => (
                  <HandTile
                    key={id}
                    wordId={id}
                    star={unlocked[id]?.starTier ?? 1}
                    selected={selected.includes(id)}
                    onClick={() => toggle(id)}
                    keyHint={i + 1}
                  />
                ))}
              </div>
            </section>

            <SurfacePlate padding="sm" className="flex flex-col gap-1 px-4 text-[15px] text-ink" data-qa="forge-preview" aria-live="polite">
              {selected.length === 0 ? (
                <span className="text-ink-muted">Pick 1–3 tiles. Tiles that share a root can chain together.</span>
              ) : (
                <>
                  <span>
                    Power <span className="font-extrabold">{preview.power}</span>
                    <span className="text-ink-muted"> ({preview.tiles.map((t) => t.power).join(" + ")})</span>
                  </span>
                  <ul className="flex flex-col gap-0.5 text-xs text-ink-muted" data-qa="tile-math">
                    {preview.tiles.map((t) => (
                      <li key={t.wordId} className="flex flex-wrap items-center gap-x-1.5">
                        <ArabicText variant="calligraphy" className="text-base text-ink">
                          {WORDS[t.wordId].voweled}
                        </ArabicText>
                        {tileMathLine(t, unlocked[t.wordId]?.starTier ?? 1, unlocked[t.wordId]?.level ?? 1)}
                      </li>
                    ))}
                  </ul>
                  <span className="text-ink-muted">
                    × Glaze {glazeText(preview.glaze)} × Lock <span className="font-bold text-ink">?×</span>
                    {preview.sealFactor < 1 ? ` × Boss Lock ${preview.sealFactor}` : ""}
                  </span>
                </>
              )}
            </SurfacePlate>

            {chainHint ? (
              <p className="text-center text-sm font-semibold text-gold-lip" data-qa="chain-hint">
                Tip: {chainHint} more tile{chainHint === 1 ? "" : "s"} in your hand share{chainHint === 1 ? "s" : ""} this root — add {chainHint === 1 ? "it" : "them"} to chain the Forge.
              </p>
            ) : null}
            {message ? <p className="text-center text-sm font-semibold text-ink-muted">{message}</p> : null}

            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <CeramicButton variant="play" size="lg" fullWidth disabled={selected.length === 0} onClick={forge} data-qa="forge">
                Forge{selected.length > 0 ? ` ${selected.length} tile${selected.length === 1 ? "" : "s"}` : ""}
                <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
                  Enter
                </span>
              </CeramicButton>
              {setup.vault.redraws > 0 ? (
                <CeramicButton variant="neutral" size="lg" fullWidth disabled={run.redrawsLeft === 0} onClick={doRedraw} data-qa="redraw">
                  {selected.length > 0 ? `Redraw ${selected.length}` : "Redraw hand"} ({run.redrawsLeft} left)
                </CeramicButton>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </FullScreenOverlay>
  );
}
