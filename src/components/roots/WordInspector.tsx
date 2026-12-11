"use client";

import { useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { phraseAudioKey, wordAudioKey } from "@/data/audioManifest";
import { lessonLabel } from "@/data/mvpCurriculum";
import { ROOTS, WORDS, isPatternRole } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { ASCENSION, type StarTier } from "@/engine/fsrsEngine";
import { isRootUnlocked, masteryTestTarget } from "@/engine/gameState";
import { isFeatureUnlocked } from "@/engine/milestones";
import { levelUpgradeCost, MAX_CERAMIC_LEVEL } from "@/engine/idleEconomy";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { charmLabel, tilePowerLine } from "@/lib/vaultInfo";
import { roleLabel } from "@/lib/uiLabels";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore, useUiTier } from "@/store/useBadraStore";
import { MasteryTestModal } from "./MasteryTestModal";

const STARS: StarTier[] = [1, 2, 3];

/**
 * Word Inspector (SPEC §3): 1★/2★/3★ preview toggle (voweled / partial / unvoweled-in-phrase), audio,
 * role + Vault Power (and charm effect), Level Upgrade for pattern words, and Early Craft for locked
 * off-path words.
 */
export function WordInspector({ wordId, onCraft }: { wordId: WordId; onCraft: (wordId: WordId) => void }) {
  const tier = useUiTier();
  const word = WORDS[wordId];
  const progress = useBadraStore((s) => s.unlockedWords[wordId]);
  const ink = useBadraStore((s) => s.ink);
  const upgradeLevel = useBadraStore((s) => s.upgradeLevel);
  const state = useBadraStore();
  const devMode = useDevModeOn();
  const [preview, setPreview] = useState<StarTier>(progress?.starTier ?? 1);
  const [testing, setTesting] = useState(false);
  const root = word.rootId ? ROOTS[word.rootId] : null;
  const role = isPatternRole(word.role) ? word.role : null;
  // Levels, Vault Power and charms belong to the Vault game, so they stay hidden while it is parked.
  const leveled = role !== null && !VAULTS_PARKED;

  if (!progress) return <LockedWord wordId={wordId} devMode={devMode} ink={ink} canCraft={!VAULTS_PARKED && Boolean(word.rootId && isRootUnlocked(state, word.rootId) && isFeatureUnlocked("idleInk", state.milestone))} onCraft={onCraft} />;

  const cost = leveled ? levelUpgradeCost(progress.level) : null;
  const testStar = masteryTestTarget(state, wordId);
  const phrase = preview === 1 ? word.phraseVoweled : preview === 2 ? word.phrasePartial : word.phraseUnvoweled;

  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col gap-4" aria-label={`${word.english} inspector`} data-qa="word-inspector">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-ink-muted">
            {role ? <UiLabelText label={roleLabel(role, tier)} /> : word.rootId ? "Root foundation" : "Everyday word"}
          </p>
          <h3 className="text-xl font-extrabold text-ink">{word.english}</h3>
        </div>
        <span className="text-right text-xs font-semibold text-ink-muted">
          Earned {progress.starTier}★
          {leveled ? <span className="block text-ink">Lv {progress.level}</span> : null}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Star preview">
        {STARS.map((s) => (
          <CeramicButton key={s} size="sm" variant={preview === s ? "learn" : "neutral"} aria-pressed={preview === s} onClick={() => setPreview(s)}>
            {s}★
          </CeramicButton>
        ))}
      </div>

      <div className="flex justify-center" data-qa={`preview-${preview}`}>
        {preview === 1 ? (
          <WordTile stars={1} voweled={word.voweled} english={word.english} rootLetters={root?.letters} size="lg" onClick={() => void playAudio(wordAudioKey(wordId))} aria-label={`Hear ${word.english}`} />
        ) : preview === 2 ? (
          <WordTile stars={2} partial={word.partial} size="lg" onClick={() => void playAudio(wordAudioKey(wordId))} aria-label={`Hear ${word.english}`} />
        ) : (
          <WordTile stars={3} unvoweled={word.unvoweled} contextPhrase={word.phraseUnvoweled} size="lg" onClick={() => void playAudio(phraseAudioKey(wordId))} aria-label={`Hear ${word.english} in a phrase`} />
        )}
      </div>

      <SurfacePlate padding="sm" className="flex items-center justify-between gap-3 px-4">
        <span className="min-w-0">
          <ArabicText variant="body" as="p" className="text-[22px] text-ink">
            {phrase}
          </ArabicText>
          {preview === 1 ? <span className="text-sm text-ink-muted">{word.phraseEnglish}</span> : null}
        </span>
        <CeramicButton size="sm" variant="neutral" onClick={() => void playAudio(phraseAudioKey(wordId))} aria-label="Hear the phrase">
          <CustomGlyph name="speaker" size={18} />
        </CeramicButton>
      </SurfacePlate>

      {!VAULTS_PARKED ? (
        <ul className="flex flex-col gap-0.5 text-sm text-ink" aria-label="Vault stats">
          <li>{tilePowerLine(wordId, progress.starTier, progress.level)}</li>
          {charmLabel(wordId) ? (
            <li>
              Charm: <UiLabelText label={charmLabel(wordId)!} />
            </li>
          ) : null}
        </ul>
      ) : null}

      {progress.starTier === 1 ? (
        <p className="text-xs text-ink-muted">
          Toward 2★: {Math.min(progress.cleanReviews, ASCENSION.twoStar.minCleanReviews)}/{ASCENSION.twoStar.minCleanReviews} clean reviews, and the word must settle for {ASCENSION.twoStar.minStabilityDays}+ days.
        </p>
      ) : progress.starTier === 2 ? (
        <p className="text-xs text-ink-muted">
          Toward 3★: {Math.min(progress.clean2StarPhraseFills, ASCENSION.threeStar.minClean2StarPhraseFills)}/{ASCENSION.threeStar.minClean2StarPhraseFills} clean 2★ phrase fills, {ASCENSION.threeStar.minStabilityDays}+ days settled.
        </p>
      ) : null}

      {testStar ? (
        <div className="flex flex-col gap-1">
          <CeramicButton variant="learn" fullWidth onClick={() => setTesting(true)} data-qa="mastery-test">
            <CustomGlyph name="star" size={18} />
            Test for {testStar}★
          </CeramicButton>
          <p className="text-center text-xs text-ink-muted">
            Optional: {testStar === 2 ? "read it with some vowels removed" : "read it with no vowels, in its phrase"}. Pass to earn {testStar}★ now instead of waiting.
          </p>
        </div>
      ) : progress.starTier === 1 ? (
        <p className="text-xs text-ink-muted">The optional Test for 2★ opens after 1 clean review (a Quick Review or a lesson check).</p>
      ) : null}
      {testing && testStar ? <MasteryTestModal wordId={wordId} star={testStar} onClose={() => setTesting(false)} /> : null}

      {leveled ? (
        cost === null ? (
          <p className="text-sm font-semibold text-gold-lip">Max level ({MAX_CERAMIC_LEVEL})</p>
        ) : (
          <div className="flex flex-col gap-1">
            <CeramicButton variant="gold" fullWidth disabled={ink < cost} onClick={() => upgradeLevel(wordId)} data-qa="upgrade-level">
              Upgrade to Lv {progress.level + 1} · {cost} Ink
            </CeramicButton>
            <p className="text-center text-xs text-ink-muted">Each level adds +10% base Forge Power in Vaults.</p>
          </div>
        )
      ) : null}
    </SurfacePlate>
  );
}

/** A word the learner hasn't grown. In Dev Mode it is a labeled preview with tap-to-play (nothing unlocks). */
function LockedWord({ wordId, devMode, ink, canCraft, onCraft }: { wordId: WordId; devMode: boolean; ink: number; canCraft: boolean; onCraft: (id: WordId) => void }) {
  const word = WORDS[wordId];
  const cost = word.craftInkCost;
  return (
    <SurfacePlate padding="md" className="flex flex-col gap-3" aria-label={`${word.english} (locked)`} data-qa="word-inspector">
      <div className="flex items-center gap-2 text-ink-muted">
        <CustomGlyph name="lock" size={18} />
        <span className="text-sm font-semibold">Not grown yet</span>
        {devMode ? (
          <span className="ml-auto text-xs font-semibold text-gold-lip" data-qa="dev-preview-word">
            Dev preview
          </span>
        ) : null}
      </div>
      <ArabicText variant="calligraphy" className="text-[40px] text-ink-muted">
        {word.voweled}
      </ArabicText>
      <p className="text-[15px] text-ink">{word.english}</p>
      {devMode ? (
        <CeramicButton variant="neutral" size="sm" onClick={() => void playAudio(wordAudioKey(wordId))} className="self-start" data-qa="dev-preview-play">
          <CustomGlyph name="speaker" size={18} />
          Hear it
        </CeramicButton>
      ) : null}
      {cost !== null && canCraft ? (
        <div className="flex flex-col gap-1.5">
          <CeramicButton variant="gold" fullWidth disabled={ink < cost} onClick={() => onCraft(wordId)} data-qa="craft">
            <CustomGlyph name="ink" size={18} />
            Craft ({cost} Ink)
          </CeramicButton>
          <p className={cn("text-center text-xs", ink < cost ? "text-error-lip" : "text-ink-muted")}>
            {ink < cost ? `Need ${cost - ink} more Ink · ` : ""}or unlock free in Lesson {lessonLabel(word.lessonId)}
          </p>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">Unlocks free in Lesson {lessonLabel(word.lessonId)}.</p>
      )}
    </SurfacePlate>
  );
}
