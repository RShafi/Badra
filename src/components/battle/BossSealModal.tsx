"use client";

import { useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { FullScreenOverlay } from "@/components/lesson/FullScreenOverlay";
import { RootSpotter } from "@/components/lesson/exercises/RootSpotter";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { StageConfig } from "@/data/mvpStages";

/**
 * Boss Lock-Break (SPEC §6): an untimed ceramic seal challenge before a boss stage. Cracking the seal
 * word's 3 root letters (RootSpotter) shatters the 60% Damage Reduction Seal. Fielding a counter-root
 * tile shatters it automatically, so the arena skips this modal in that case.
 */
export function BossSealModal({ stage, onResolve, onClose }: { stage: StageConfig; onResolve: (broken: boolean) => void; onClose: () => void }) {
  const seal = stage.seal!;
  const word = WORDS[seal.wordId];
  const counter = ROOTS[seal.counterRootId];
  const [phase, setPhase] = useState<"intro" | "spot">("intro");

  return (
    <FullScreenOverlay label="Boss seal" onClose={onClose} header={<span className="text-sm font-semibold text-play">Boss · Stage {stage.id}</span>}>
      {phase === "intro" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col items-center gap-4 text-center" data-qa="seal-intro">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-divider bg-surface text-error">
            <CustomGlyph name="lock" size={26} />
          </span>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{stage.name} is sealed</h1>
          <ArabicText variant="calligraphy" className="text-[56px] text-error">
            {word.voweled}
          </ArabicText>
          <p className="max-w-prose text-[15px] text-ink-muted">
            While the seal holds, the boss takes {Math.round(seal.damageReduction * 100)}% less damage. Spot the seal word&apos;s 3 root letters to
            shatter it — no timer. (Next time, a{" "}
            <ArabicText variant="calligraphy" className="text-lg text-learn">
              {counter.letters.join("-")}
            </ArabicText>{" "}
            tile in your squad breaks it for you.)
          </p>
          <CeramicButton variant="play" size="lg" onClick={() => setPhase("spot")}>
            Crack the seal
          </CeramicButton>
          <CeramicButton variant="neutral" onClick={() => onResolve(false)}>
            Fight it sealed
          </CeramicButton>
        </SurfacePlate>
      ) : (
        <div data-step="root_spotter" data-qa="seal-spotter">
          <RootSpotter
            word={word.voweled}
            rootLetters={counter.letters}
            eyebrow="Boss Lock-Break"
            title="Tap the 3 root letters to shatter the seal"
            continueLabel="To battle"
            onComplete={(outcome) => onResolve(outcome.correct)}
          />
        </div>
      )}
    </FullScreenOverlay>
  );
}
