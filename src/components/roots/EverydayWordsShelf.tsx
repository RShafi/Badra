"use client";

import { ArabicText, CeramicButton, SurfacePlate, WordTile } from "@/components/ceramic";
import { glueAudioKey } from "@/data/audioManifest";
import { GLUE_IDS, GLUE_WORDS, WORD_IDS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { playAudio } from "@/lib/audio";
import { useBadraStore } from "@/store/useBadraStore";

/** Non-root words (rootId null) — currently just `bab`. */
const EVERYDAY_IDS: readonly WordId[] = WORD_IDS.filter((id) => WORDS[id].rootId === null);

/**
 * Everyday Words shelf (SPEC §3): a quiet flat shelf under the Root grid. Unlocked non-root words open
 * the full inspector; unlocked Glue Words are read-only chips with tap-to-hear audio. No Upgrade,
 * Craft, or Battle actions live here.
 */
export function EverydayWordsShelf({ selected, onSelect }: { selected: WordId | null; onSelect: (id: WordId) => void }) {
  const unlocked = useBadraStore((s) => s.unlockedWords);
  const completed = useBadraStore((s) => s.completedLessonIds);
  const words = EVERYDAY_IDS.filter((id) => unlocked[id]);
  const glues = GLUE_IDS.filter((id) => completed.includes(GLUE_WORDS[id].lessonId));

  return (
    <SurfacePlate as="section" padding="md" className="flex flex-col gap-3" aria-label="Everyday Words" data-qa="everyday-shelf">
      <div>
        <h2 className="text-sm font-bold text-ink">Everyday Words</h2>
        <p className="text-xs text-ink-muted">Common words with no root family. Tap to hear.</p>
      </div>
      {words.length === 0 && glues.length === 0 ? <p className="text-sm text-ink-muted">Words you meet in lessons will rest here.</p> : null}
      {words.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {words.map((id) => {
            const w = WORDS[id];
            const p = unlocked[id]!;
            return (
              <WordTile
                key={id}
                stars={1}
                voweled={w.voweled}
                english={w.english}
                showStars
                selected={selected === id}
                onClick={() => onSelect(id)}
                aria-label={`${w.english}, ${p.starTier} star`}
                data-word={id}
              />
            );
          })}
        </div>
      ) : null}
      {glues.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Glue words">
          {glues.map((id) => (
            <li key={id}>
              <CeramicButton size="sm" variant="neutral" onClick={() => void playAudio(glueAudioKey(id))} aria-label={`Hear ${GLUE_WORDS[id].english}`} data-glue={id}>
                <ArabicText variant="body" className="text-lg">
                  {GLUE_WORDS[id].text}
                </ArabicText>
                <span className="text-xs font-semibold text-ink-muted">{GLUE_WORDS[id].english}</span>
              </CeramicButton>
            </li>
          ))}
        </ul>
      ) : null}
    </SurfacePlate>
  );
}
