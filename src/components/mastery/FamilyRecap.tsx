"use client";

import { motion } from "framer-motion";
import { ArabicRoles, CustomGlyph } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { wordGloss, wordSlotLabel } from "@/components/roots/codexData";
import { AudioWave } from "@/components/ui/AudioWave";
import { RoleKey } from "@/components/ui/RoleKey";
import { RootChip } from "@/components/workspace/JourneyTimeline";
import { wordLetterRoles } from "@/data/entities/patterns";
import { fillTemplate } from "@/data/copy";
import { LESSONS, LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { wordAudioKey } from "@/data/audioKeys";
import { WORDS, wordsOfRoot } from "@/data/mvpLexicon";
import { CODEX_UI, MASTERY_UI } from "@/data/promptTemplates";
import type { LessonId, RootId, WordEntity, WordId } from "@/data/types";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { TAP_SCALE } from "@/lib/motion";

/**
 * The roots a wrap-up recaps: a lesson's own roots, or for a chapter's story every root its chapter grew.
 * Read from the curriculum only, so a replay or a Dev Mode preview shows the same recap.
 */
export function recapRoots(lessonId: LessonId): RootId[] {
  const lesson = LESSONS_BY_ID[lessonId];
  const words = lesson.kind === "passage" ? LESSONS.filter((l) => l.chapter === lesson.chapter).flatMap((l) => l.wordIds) : lesson.wordIds;
  return [...new Set(words.map((id) => WORDS[id].rootId).filter((r): r is RootId => Boolean(r)))];
}

/** A root's words taught up to and including this lesson, in teaching order. */
function familySoFar(rootId: RootId, lessonId: LessonId): WordEntity[] {
  const order = LESSONS_BY_ID[lessonId].order;
  return wordsOfRoot(rootId).filter((w) => w.lessonId && LESSONS_BY_ID[w.lessonId].order <= order);
}

/**
 * Root to family: each root this lesson practiced, with every word of its family learned so far as a
 * tap-to-hear chip (root letters gold, pattern letters green), then the lesson's everyday words. Words this
 * lesson added carry a quiet `New` tag. The `● Root ● Pattern` key shows only when a pattern letter is on
 * screen. Nothing plays until a chip is tapped.
 */
export function FamilyRecap({ lessonId, newWords }: { lessonId: LessonId; newWords: readonly WordId[] }) {
  const { playing, play } = useTapAudio();
  const roots = recapRoots(lessonId);
  const families = roots.map((rootId) => ({ rootId, words: familySoFar(rootId, lessonId) })).filter((f) => f.words.length > 0);
  const lesson = LESSONS_BY_ID[lessonId];
  const everyday = lesson.kind === "passage" ? [] : lesson.wordIds.map((id) => WORDS[id]).filter((w) => !w.rootId);
  const shown = [...families.flatMap((f) => f.words), ...everyday];
  if (shown.length === 0) return null;
  const showsBoth = shown.some((w) => wordLetterRoles(w.id).some((c) => c.role === "pattern"));
  const fresh = new Set(newWords);

  const chip = (w: WordEntity) => (
    <li key={w.id}>
      <motion.button
        type="button"
        whileTap={{ scale: TAP_SCALE }}
        onClick={() => void play(w.id, [wordAudioKey(w.id)])}
        aria-label={fillTemplate(CODEX_UI.stationHear, { slot: wordSlotLabel(w), meaning: w.english })}
        data-playing={playing === w.id ? "1" : undefined}
        data-qa="recap-word"
        data-word={w.id}
        className={cn(
          "relative flex min-h-[64px] min-w-[112px] flex-col items-center justify-center gap-0.5 rounded-xl border bg-sec px-3 py-1.5 shadow-[var(--sec-sh)] transition-colors",
          playing === w.id ? "border-ink" : "border-line2 hover:bg-surface-hover",
        )}
      >
        {fresh.has(w.id) ? (
          <span className="absolute top-1.5 left-2 rounded-full border border-line2 px-1.5 text-[10.5px] leading-4 font-bold text-mut">{MASTERY_UI.newTag}</span>
        ) : null}
        <ArabicRoles className="text-[26px] leading-[1.8] text-ink" roles={wordLetterRoles(w.id)} show={["root", "pattern"]} />
        <span className="flex items-center gap-1.5 text-[12.5px] text-mut">
          <CopyText line={wordGloss(w)} />
          {playing === w.id ? <AudioWave on /> : <CustomGlyph name="speaker" size={13} />}
        </span>
      </motion.button>
    </li>
  );

  return (
    <section className="glass flex flex-col gap-4 rounded-2xl p-5 sm:p-6" aria-label={MASTERY_UI.familyRecap} data-qa="family-recap">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col">
          <h2 className="text-[15px] font-bold text-ink">{MASTERY_UI.familyRecap}</h2>
          {newWords.length > 0 ? (
            <p className="text-[13.5px] text-mut" data-qa="new-words">
              {fillTemplate(MASTERY_UI.newWords, { count: String(newWords.length), words: newWords.length === 1 ? "word" : "words" })}
            </p>
          ) : null}
        </div>
        {showsBoth ? <RoleKey /> : null}
      </div>
      {families.map(({ rootId, words }) => (
        <div key={rootId} className="flex flex-col gap-2.5 border-t border-line pt-4 sm:flex-row sm:items-start sm:gap-4" data-qa="recap-family" data-root={rootId}>
          <RootChip rootId={rootId} className="self-start" />
          <ul className="flex flex-wrap gap-2">{words.map(chip)}</ul>
        </div>
      ))}
      {everyday.length > 0 ? (
        <div className="flex flex-col gap-2.5 border-t border-line pt-4 sm:flex-row sm:items-start sm:gap-4" data-qa="recap-everyday">
          <span className="self-start rounded-xl border border-line px-2.5 py-2 text-[13px] font-bold text-mut">{CODEX_UI.everyday}</span>
          <ul className="flex flex-wrap gap-2">{everyday.map(chip)}</ul>
        </div>
      ) : null}
    </section>
  );
}
