"use client";

import { useMemo, useRef, useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { CHARMS_BY_WORD, PRACTICE_VAULT, PRACTICE_WORDS, VAULTS, vaultByIndex, type VaultConfig } from "@/data/mvpVaults";
import { wordAudioKey } from "@/data/audioManifest";
import { playAudio } from "@/lib/audio";
import type { WordId } from "@/data/types";
import { isVaultUnlocked, vaultPool } from "@/engine/gameState";
import type { Milestone } from "@/engine/gameTypes";
import { HAND_SIZE, type VaultRun, type VaultSetup } from "@/engine/vaultSim";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { cn } from "@/lib/cn";
import { LOCK_TEXT } from "@/lib/vaultInfo";
import { useBadraStore, type ActionResult } from "@/store/useBadraStore";
import { BossLockModal } from "./BossLockModal";
import { VaultPlay } from "./VaultPlay";
import { Workbench } from "./Workbench";

type Phase = "bench" | "seal" | "play" | "result";

interface Outcome {
  cracked: boolean;
  score: number;
  ink: number;
  firstClear: boolean;
  milestoneBefore: Milestone;
  milestoneAfter: Milestone;
  reason?: string;
}

const MILESTONE_UNLOCKS: Partial<Record<Milestone, string>> = {
  2: "The Root Garden, Idle Ink and Ward charms are open.",
  4: "Chapter 2 Vaults and 2★ / 3★ challenges are open.",
};

function VaultCard({ vault, cleared }: { vault: VaultConfig; cleared: boolean }) {
  const lock = LOCK_TEXT[vault.lockKind];
  const seal = vault.bossLock ? WORDS[vault.bossLock.wordId] : null;
  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col gap-3" data-qa="vault-card" data-vault={vault.id}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={cn("text-sm font-bold", vault.isBoss ? "text-play" : "text-ink-muted")}>
            {vault.id === "practice" ? "Practice · not saved" : `${vault.isBoss ? "Boss Vault" : "Vault"} ${vault.id}`}
            {cleared ? " · cracked" : ""}
          </p>
          <h2 className="text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{vault.name}</h2>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-divider bg-surface text-play">
          <CustomGlyph name="vault" size={24} />
        </span>
      </div>
      <p className="text-[15px] text-ink">
        <span className="font-bold">{lock.name}.</span> {lock.how}
      </p>
      <ol className="flex flex-wrap gap-1.5 text-xs font-semibold text-ink-muted" aria-label="Lock for each Forge" data-qa="lock-sequence">
        {vault.lockKinds.slice(0, vault.forges).map((kind, i) => (
          <li key={i} className="rounded-lg border border-divider bg-surface px-2 py-1">
            Forge {i + 1}: {LOCK_TEXT[kind].name}
          </li>
        ))}
      </ol>
      <ul className="flex flex-wrap gap-2 text-xs font-bold text-ink" aria-label="Vault rules">
        <li className="rounded-lg border border-divider bg-surface px-2 py-1">Target {vault.targetScore}</li>
        <li className="rounded-lg border border-divider bg-surface px-2 py-1">{vault.forges} Forges</li>
        <li className="rounded-lg border border-divider bg-surface px-2 py-1">{vault.redraws === 0 ? "No Redraw" : `${vault.redraws} Redraw`}</li>
        {vault.inkReward > 0 ? <li className="rounded-lg border border-divider bg-surface px-2 py-1 text-gold-lip">+{vault.inkReward} Ink first crack</li> : null}
      </ul>
      {seal && vault.bossLock ? (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">
          <CustomGlyph name="lock" size={16} className="text-error" />
          Boss Lock word
          <ArabicText variant="calligraphy" className="text-2xl text-ink">
            {seal.voweled}
          </ArabicText>
          · spot its root, or forge a
          <ArabicText variant="calligraphy" className="text-lg text-learn">
            {ROOTS[vault.bossLock.counterRootId].letters.join("-")}
          </ArabicText>
          tile to break it.
        </p>
      ) : null}
      <p className="text-xs text-ink-muted">Glaze Streak: hit the Lock to climb ×1.0 → ×1.5 → ×2.5; a 2+ same-root chain climbs one more. A miss burns the Forge and resets it. Failing is free — just try again.</p>
    </SurfacePlate>
  );
}

function ResultModal({ outcome, vault, onRetry, onClose, onNext }: { outcome: Outcome; vault: VaultConfig; onRetry: () => void; onClose: () => void; onNext: () => void }) {
  const next = vaultByIndex(vault.vaultIndex + 1);
  useLessonKeys({ onEnter: outcome.cracked && next ? onNext : onRetry, onEscape: onClose }, { modal: true });
  const unlock = outcome.milestoneAfter > outcome.milestoneBefore ? MILESTONE_UNLOCKS[outcome.milestoneAfter] : undefined;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[color-mix(in_srgb,var(--ink)_35%,transparent)] p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <SurfacePlate tone="elevated" padding="lg" className="flex w-full max-w-sm flex-col gap-4" data-qa={outcome.cracked ? "cracked" : "held"}>
        <div>
          <p className={cn("text-sm font-bold", outcome.cracked ? "text-learn" : "text-play")}>
            Vault {vault.id} · {outcome.score} / {vault.targetScore}
          </p>
          <h2 id="result-title" className="text-[28px] font-extrabold tracking-[-0.02em] text-ink">
            {outcome.cracked ? "Vault cracked" : "The Vault held"}
          </h2>
        </div>
        {outcome.cracked ? (
          <p className="flex items-center gap-1.5 text-lg font-extrabold text-gold-lip" data-qa="vault-ink">
            <CustomGlyph name="ink" size={20} />
            {outcome.firstClear ? `+${outcome.ink} Ink · first crack` : "Already cracked — no extra Ink"}
          </p>
        ) : (
          <p className="text-[15px] text-ink-muted">
            No cost to try again. Read each Lock carefully, chain tiles that share a root, and try a different Workbench Charm.
          </p>
        )}
        {unlock ? (
          <SurfacePlate padding="sm" className="px-3 text-[15px] font-semibold text-learn" data-qa="milestone-unlock">
            {unlock}
          </SurfacePlate>
        ) : null}
        {outcome.reason ? <p className="text-sm text-error-lip">{outcome.reason}</p> : null}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          {outcome.cracked && next ? (
            <CeramicButton variant="play" fullWidth onClick={onNext} data-qa="next-vault">
              Next Vault
            </CeramicButton>
          ) : (
            <CeramicButton variant="play" fullWidth onClick={onRetry} data-qa="retry">
              Try again
            </CeramicButton>
          )}
          <CeramicButton variant="neutral" fullWidth onClick={onClose}>
            Back to Workbench
          </CeramicButton>
        </div>
      </SurfacePlate>
    </div>
  );
}

/**
 * `/vaults` Word-Forge Vaults (SPEC §3, §10C). Mobile: Vault picker → Vault card → Workbench → pinned
 * `Open Vault` CTA. PC: Vault card + Workbench side by side. Opening a Vault runs it full-screen.
 */
export function VaultArena() {
  const store = useBadraStore();
  const [vaultIndex, setVaultIndex] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("bench");
  const [setup, setSetup] = useState<VaultSetup | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const runCount = useRef(0);

  const openVaults = VAULTS.filter((v) => isVaultUnlocked(store, v.vaultIndex));
  const defaultIndex = isVaultUnlocked(store, store.highestVaultCleared + 1) ? store.highestVaultCleared + 1 : (openVaults.at(-1)?.vaultIndex ?? 1);
  const vault = vaultByIndex(vaultIndex ?? defaultIndex) ?? VAULTS[0];
  const pool = useMemo(() => vaultPool(store), [store]);

  if (!store.hasHydrated) {
    return (
      <SurfacePlate padding="lg" className="min-h-72">
        <span className="sr-only">Loading the Vaults</span>
      </SurfacePlate>
    );
  }
  if (store.milestone < 1) return <PracticeVault />;

  const act = (r: ActionResult) => setMessage(r.ok ? null : r.reason);
  const toggleCharm = (id: WordId) => act(store.charms.includes(id) ? store.unslotCharm(id) : store.slotCharm(id));

  const begin = (sealCracked: boolean) => {
    runCount.current += 1;
    setSetup({ vault, pool: vaultPool(useBadraStore.getState()), charms: [...store.charms], sealCracked, seed: `${vault.id}:${runCount.current}:${Date.now()}` });
    setOutcome(null);
    setPhase("play");
  };

  const open = () => {
    if (pool.length === 0) return setMessage("Learn a word first — your hand is made of the words you've unlocked.");
    setMessage(null);
    const keyBreaks = vault.bossLock && store.charms.some((id) => {
      const effect = CHARMS_BY_WORD[id]?.effect;
      return effect?.type === "key" && effect.breaksRootId === vault.bossLock!.counterRootId;
    });
    if (vault.bossLock && !keyBreaks) return setPhase("seal");
    begin(false);
  };

  const finished = (run: VaultRun) => {
    const before = useBadraStore.getState();
    const firstClear = vault.vaultIndex > before.highestVaultCleared;
    let r: ActionResult = { ok: true };
    if (run.status === "cracked") r = before.recordVaultClear(vault.vaultIndex);
    const after = useBadraStore.getState();
    setOutcome({
      cracked: run.status === "cracked",
      score: run.score,
      ink: run.status === "cracked" && firstClear && r.ok ? vault.inkReward : 0,
      firstClear,
      milestoneBefore: before.milestone,
      milestoneAfter: after.milestone,
      reason: r.ok ? undefined : r.reason,
    });
    setPhase("result");
  };

  const backToBench = () => {
    setPhase("bench");
    setSetup(null);
    setOutcome(null);
  };

  return (
    <div className="flex flex-col gap-4 pb-24 lg:pb-0" data-phase={phase}>
      {/* The whole ladder (1-1 … 2-5) is always shown; locked Vaults say what opens them. */}
      <div className="flex snap-x gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Vaults" data-qa="vault-ladder">
        {VAULTS.map((v) => {
          const open = isVaultUnlocked(store, v.vaultIndex);
          const why = open ? "" : v.chapter === 2 && store.milestone < 4 ? "opens after Boss Vault 1-5" : `opens after Vault ${vaultByIndex(v.vaultIndex - 1)?.id ?? ""}`;
          return (
            <CeramicButton
              key={v.id}
              size="sm"
              role="tab"
              aria-selected={v.vaultIndex === vault.vaultIndex}
              aria-label={open ? `Vault ${v.id}${v.isBoss ? " (boss)" : ""}` : `Vault ${v.id}, locked: ${why}`}
              title={open ? undefined : `Locked: ${why}`}
              disabled={!open}
              variant={v.vaultIndex === vault.vaultIndex ? "play" : "neutral"}
              onClick={() => setVaultIndex(v.vaultIndex)}
              data-vault-tab={v.id}
              data-locked={open ? undefined : "1"}
              className="shrink-0 snap-start"
            >
              {open ? null : <CustomGlyph name="lock" size={14} />}
              {v.id}
              {v.vaultIndex <= store.highestVaultCleared ? <CustomGlyph name="check" size={14} /> : null}
            </CeramicButton>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="flex flex-col gap-4">
          <VaultCard vault={vault} cleared={vault.vaultIndex <= store.highestVaultCleared} />
          {vault.vaultIndex === 1 && store.highestVaultCleared === 0 ? (
            <SurfacePlate padding="sm" className="px-4 text-[15px] text-ink" data-qa="vault-tip">
              <span className="font-bold">First Vault tip:</span> read each Lock, then forge the tile that matches. Add tiles from the same root to
              chain them — chains climb the Glaze Streak twice as fast.
            </SurfacePlate>
          ) : null}
          <p className="text-sm text-ink-muted" data-qa="pool-size">
            Your hand draws {Math.min(HAND_SIZE, pool.length)} at a time from {pool.length} word{pool.length === 1 ? "" : "s"} — every unlocked word. Slotted charms stay in your deck too.
          </p>
        </div>
        <Workbench
          milestone={store.milestone}
          unlocked={store.unlockedWords}
          charms={store.charms}
          onToggle={toggleCharm}
          onAuto={() => act(store.autoSlotCharms(vault.vaultIndex))}
        />
      </div>

      {message ? <p className="text-sm font-semibold text-error-lip">{message}</p> : null}

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 lg:static">
        <CeramicButton variant="play" size="lg" fullWidth disabled={pool.length === 0} onClick={open} data-qa="open-vault">
          Open Vault {vault.id}
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
      </div>

      {phase === "seal" ? <BossLockModal vault={vault} onResolve={begin} onClose={backToBench} /> : null}
      {phase === "play" && setup ? <VaultPlay key={setup.seed} setup={setup} unlocked={store.unlockedWords} onExit={backToBench} onFinished={finished} /> : null}
      {phase === "result" && outcome ? (
        <ResultModal
          outcome={outcome}
          vault={vault}
          onRetry={() => (vault.bossLock ? open() : begin(setup?.sealCracked ?? false))}
          onClose={backToBench}
          onNext={() => {
            const next = vaultByIndex(vault.vaultIndex + 1);
            backToBench();
            if (next) setVaultIndex(next.vaultIndex);
          }}
        />
      ) : null}
    </div>
  );
}

/**
 * Practice Vault (Milestone 0, SPEC §3): the game is playable before any lesson. Teach first — the five
 * vetted Lesson 1-1 words with their Arabic, English and audio — then a 2-Forge Vault with an
 * Arabic-only hand. Nothing is saved (no Ink, no milestone); Lesson 1-1a unlocks the real Vaults path.
 */
function PracticeVault() {
  const [phase, setPhase] = useState<"teach" | "play" | "result">("teach");
  const [setup, setSetup] = useState<VaultSetup | null>(null);
  const [result, setResult] = useState<VaultRun | null>(null);
  const runs = useRef(0);

  const begin = () => {
    runs.current += 1;
    setSetup({
      vault: PRACTICE_VAULT,
      pool: PRACTICE_WORDS.map((wordId) => ({ wordId, star: 1, level: 1 })),
      charms: [],
      sealCracked: false,
      seed: `practice:${runs.current}:${Date.now()}`,
    });
    setResult(null);
    setPhase("play");
  };

  return (
    <div className="flex flex-col gap-4 pb-24 lg:pb-0" data-phase={`practice-${phase}`} data-qa="practice-vault">
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="flex flex-col gap-4">
          <VaultCard vault={PRACTICE_VAULT} cleared={false} />
          <SurfacePlate padding="sm" className="px-4 text-[15px] text-ink" data-qa="vault-tip">
            <span className="font-bold">How to play:</span> each Forge shows a Lock. Pick the tile that matches it, and add tiles that share its 3-letter
            root to chain them — chains score more. Practice is free and isn&apos;t saved; Lesson 1-1a starts the real Vaults.
          </SurfacePlate>
        </div>
        <section className="flex flex-col gap-3" aria-label="Meet your tiles" data-qa="practice-teach">
          <h2 className="text-lg font-extrabold text-ink">Meet your 5 tiles first</h2>
          <p className="text-sm text-ink-muted">Tap each word to hear it. In the Vault, your hand shows the Arabic only.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRACTICE_WORDS.map((id) => {
              const w = WORDS[id];
              return (
                <WordTile
                  key={id}
                  stars={1}
                  voweled={w.voweled}
                  english={w.english}
                  rootLetters={w.rootId ? ROOTS[w.rootId].letters : undefined}
                  showStars={false}
                  className="w-full"
                  onClick={() => void playAudio(wordAudioKey(id))}
                  aria-label={`Hear ${w.english}`}
                />
              );
            })}
          </div>
        </section>
      </div>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex flex-col gap-2 lg:static lg:flex-row-reverse">
        <CeramicButton variant="play" size="lg" fullWidth onClick={begin} data-qa="open-vault">
          Open Practice Vault
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
        <CeramicButton href="/learn/L1-1a" variant="neutral" size="lg" fullWidth>
          Start Lesson 1-1a
        </CeramicButton>
      </div>

      {phase === "play" && setup ? (
        <VaultPlay
          key={setup.seed}
          setup={setup}
          unlocked={{}}
          onExit={() => setPhase("teach")}
          onFinished={(run) => {
            setResult(run);
            setPhase("result");
          }}
        />
      ) : null}
      {phase === "result" && result ? <PracticeResult run={result} onRetry={begin} onClose={() => setPhase("teach")} /> : null}
    </div>
  );
}

function PracticeResult({ run, onRetry, onClose }: { run: VaultRun; onRetry: () => void; onClose: () => void }) {
  const cracked = run.status === "cracked";
  useLessonKeys({ onEnter: onRetry, onEscape: onClose }, { modal: true });
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[color-mix(in_srgb,var(--ink)_35%,transparent)] p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="practice-title">
      <SurfacePlate tone="elevated" padding="lg" className="flex w-full max-w-sm flex-col gap-4" data-qa={cracked ? "cracked" : "held"}>
        <div>
          <p className={cn("text-sm font-bold", cracked ? "text-learn" : "text-play")}>
            Practice Vault · {run.score} / {PRACTICE_VAULT.targetScore}
          </p>
          <h2 id="practice-title" className="text-[28px] font-extrabold tracking-[-0.02em] text-ink">
            {cracked ? "Vault cracked" : "The Vault held"}
          </h2>
        </div>
        <p className="text-[15px] text-ink-muted">
          {cracked
            ? "That's the game: read the Arabic, match the Lock, chain tiles that share a root. Lesson 1-1a teaches these letters properly and opens the real Vaults."
            : "No cost to try again. Chain tiles that share a root with the Lock's word — chains score much more."}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <CeramicButton href="/learn/L1-1a" variant="learn" fullWidth data-qa="practice-learn">
            Start Lesson 1-1a
          </CeramicButton>
          <CeramicButton variant="play" fullWidth onClick={onRetry} data-qa="retry">
            Play again
          </CeramicButton>
        </div>
        <CeramicButton variant="neutral" fullWidth onClick={onClose}>
          Back
        </CeramicButton>
      </SurfacePlate>
    </div>
  );
}
