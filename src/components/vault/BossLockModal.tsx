"use client";

import { useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { FullScreenOverlay } from "@/components/lesson/FullScreenOverlay";
import { RootSpotter } from "@/components/lesson/exercises/RootSpotter";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { VaultConfig } from "@/data/mvpVaults";

/**
 * Boss Lock-Break (SPEC §6, §10C): an untimed ceramic challenge before a boss Vault opens. Spotting the
 * seal word's 3 root letters (RootSpotter) breaks the Boss Lock; otherwise every Forge scores ×0.4
 * until a hit with a counter-root tile breaks it. A مِفْتَاح charm breaks the `fth` lock for you, so
 * the arena skips this modal in that case.
 */
export function BossLockModal({ vault, onResolve, onClose }: { vault: VaultConfig; onResolve: (cracked: boolean) => void; onClose: () => void }) {
  const lock = vault.bossLock!;
  const word = WORDS[lock.wordId];
  const counter = ROOTS[lock.counterRootId];
  const [phase, setPhase] = useState<"intro" | "spot">("intro");

  return (
    <FullScreenOverlay label="Boss Lock" onClose={onClose} header={<span className="text-sm font-semibold text-play">Boss Vault {vault.id}</span>}>
      {phase === "intro" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col items-center gap-4 text-center" data-qa="seal-intro">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-divider bg-surface text-error">
            <CustomGlyph name="lock" size={26} />
          </span>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{vault.name} has a Boss Lock</h1>
          <ArabicText variant="calligraphy" className="text-[56px] text-error">
            {word.voweled}
          </ArabicText>
          <p className="max-w-prose text-[15px] text-ink-muted">
            While it holds, every Forge scores {Math.round(lock.scoreFactor * 100)}%. Spot the seal word&apos;s 3 root letters to break it — no
            timer. (Or forge a{" "}
            <ArabicText variant="calligraphy" className="text-lg text-learn">
              {counter.letters.join("-")}
            </ArabicText>{" "}
            tile that hits the Lock, and it breaks mid-Vault.)
          </p>
          <CeramicButton variant="play" size="lg" onClick={() => setPhase("spot")}>
            Break the Boss Lock
          </CeramicButton>
          <CeramicButton variant="neutral" onClick={() => onResolve(false)}>
            Open it locked
          </CeramicButton>
        </SurfacePlate>
      ) : (
        <div data-step="root_spotter" data-qa="seal-spotter">
          <RootSpotter
            word={word.voweled}
            rootLetters={counter.letters}
            eyebrow="Boss Lock-Break"
            title="Tap the 3 root letters to break the lock"
            continueLabel="Into the Vault"
            onComplete={(outcome) => onResolve(outcome.correct)}
          />
        </div>
      )}
    </FullScreenOverlay>
  );
}
