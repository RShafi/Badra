"use client";

import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import { ArabicRoles, ArabicText, CustomGlyph } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { wordGloss } from "@/components/roots/codexData";
import { AudioWave } from "@/components/ui/AudioWave";
import { rootLetters } from "@/components/workspace/JourneyTimeline";
import { wordLetterRoles } from "@/data/entities/patterns";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { copyText, fillTemplate } from "@/data/copy";
import { UI_COPY, uiText } from "@/data/uiCopy";
import { LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { wordAudioKey } from "@/data/audioKeys";
import { WORDS } from "@/data/mvpLexicon";
import { RECAP_ROW_MAX, familySoFar, recapCols, recapRoots, recapRows } from "./recapLayout";
import { CODEX_UI, MASTERY_UI } from "@/data/promptTemplates";
import type { LessonId, RootId, WordEntity, WordId } from "@/data/types";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { TAP_SCALE } from "@/lib/motion";

/** Where a group's rows end (tile counts before each break), phone and desktop. */
function rowBreaks(n: number, max: number): Set<number> {
  const out = new Set<number>();
  let at = 0;
  for (const len of recapRows(n, max).slice(0, -1)) out.add((at += len));
  return out;
}

/**
 * Words learned: every word of each root this lesson practiced (its family learned so far) as a tap-to-hear
 * tile (root letters gold, pattern letters green), then the lesson's everyday words. A one-root lesson names
 * its root once, as a gold pill in the header; a lesson with several roots groups its tiles under each root's
 * pill. Tiles fill a full-width, balanced grid with one tile width per card. Words this lesson added carry a
 * quiet `New` tag. Nothing plays until a tile is tapped.
 */
export function FamilyRecap({ lessonId, newWords }: { lessonId: LessonId; newWords: readonly WordId[] }) {
  const { playing, play } = useTapAudio();
  const roots = recapRoots(lessonId);
  const families = roots.map((rootId) => ({ rootId, words: familySoFar(rootId, lessonId) })).filter((f) => f.words.length > 0);
  const lesson = LESSONS_BY_ID[lessonId];
  const everyday = lesson.kind === "passage" ? [] : lesson.wordIds.map((id) => WORDS[id]).filter((w) => !w.rootId);
  if (families.length === 0 && everyday.length === 0) return null;
  const fresh = new Set(newWords);
  const oneRoot = families.length === 1;
  const cols = recapCols([everyday.length, ...families.map((f) => f.words.length)]);
  const gridVars = { "--cols": cols.base, "--cols-sm": cols.sm } as CSSProperties;

  const tile = (w: WordEntity) => (
    <li key={w.id} className="flex basis-[calc((100%-(var(--cols)-1)*0.5rem)/var(--cols))] py-1 sm:basis-[calc((100%-(var(--cols-sm)-1)*0.75rem)/var(--cols-sm))] sm:py-1.5">
      <motion.button
        type="button"
        whileTap={{ scale: TAP_SCALE }}
        onClick={() => void play(w.id, [wordAudioKey(w.id)])}
        aria-label={uiText(UI_COPY.common.hearQuoted, { what: copyText(wordGloss(w)) })}
        data-playing={playing === w.id ? "1" : undefined}
        data-qa="recap-word"
        data-word={w.id}
        className={cn(
          "relative flex min-h-[88px] w-full flex-col items-center justify-center gap-0.5 rounded-xl border bg-sec px-2 pt-4 pb-2.5 shadow-[var(--sec-sh)] transition-colors",
          playing === w.id ? "border-ink" : "border-line2 hover:bg-surface-hover",
        )}
      >
        {fresh.has(w.id) ? (
          <span className="absolute top-1.5 left-1.5 rounded-full border border-line2 px-1.5 text-[10.5px] leading-4 font-bold text-mut">{MASTERY_UI.newTag}</span>
        ) : null}
        <ArabicRoles className="text-[24px] leading-[1.8] text-ink sm:text-[27px]" roles={wordLetterRoles(w.id)} show={["root", "pattern"]} />
        <span className="flex max-w-full items-center justify-center gap-1.5 text-center text-[12.5px] leading-snug text-mut">
          <CopyText line={wordGloss(w)} />
          <span className="shrink-0">{playing === w.id ? <AudioWave on /> : <CustomGlyph name="speaker" size={13} />}</span>
        </span>
      </motion.button>
    </li>
  );

  // Rows are explicit: a zero-height full-width item ends a row (phone breaks below `sm`, desktop breaks from it), so
  // each group splits as `recapRows` says and every row is centered. Row spacing is the tiles' own padding.
  const grid = (words: readonly WordEntity[]) => {
    const phone = rowBreaks(words.length, RECAP_ROW_MAX.base);
    const desktop = rowBreaks(words.length, RECAP_ROW_MAX.sm);
    return (
      <ul className="-my-1 flex flex-wrap justify-center gap-x-2 sm:-my-1.5 sm:gap-x-3" style={gridVars} data-qa="recap-grid">
        {words.flatMap((w, i) => {
          const items = [tile(w)];
          const end = i + 1;
          if (phone.has(end) || desktop.has(end)) {
            items.push(
              <li
                key={`break-${end}`}
                aria-hidden
                className={cn("h-0 basis-full", !desktop.has(end) && "sm:hidden", !phone.has(end) && "hidden sm:block")}
                data-qa="recap-row-break"
              />,
            );
          }
          return items;
        })}
      </ul>
    );
  };

  return (
    <section className="glass flex flex-col gap-4 rounded-2xl p-5 sm:p-6" aria-label={MASTERY_UI.familyRecap} data-qa="family-recap">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-[15px] font-bold text-ink">{MASTERY_UI.familyRecap}</h2>
          {newWords.length > 0 ? (
            <p className="text-[13.5px] text-mut" data-qa="new-words">
              {fillTemplate(MASTERY_UI.newWords, { count: String(newWords.length), words: newWords.length === 1 ? "word" : "words" })}
            </p>
          ) : null}
        </div>
        {oneRoot ? <RecapRootPill rootId={families[0].rootId} /> : null}
      </div>
      {families.map(({ rootId, words }) => (
        <div key={rootId} className={cn("flex flex-col gap-3", !oneRoot && "border-t border-line pt-4")} data-qa="recap-family" data-root={rootId}>
          {oneRoot ? null : <RecapRootPill rootId={rootId} />}
          {grid(words)}
        </div>
      ))}
      {everyday.length > 0 ? (
        <div className={cn("flex flex-col gap-3", families.length > 0 && "border-t border-line pt-4")} data-qa="recap-everyday">
          {families.length > 0 ? <span className="text-[13px] font-bold text-mut">{CODEX_UI.everyday}</span> : null}
          {grid(everyday)}
        </div>
      ) : null}
    </section>
  );
}

/** A root as a compact gold-tinted pill: the card header's badge, or a group's label in a multi-root recap. */
function RecapRootPill({ rootId }: { rootId: RootId }) {
  return (
    <span
      className="inline-flex shrink-0 items-center self-start rounded-full border border-line bg-gold-tint px-3 leading-[1.7]"
      aria-label={fillTemplate(MASTERY_UI.recapRoot, { root: ROOT_ENTITIES[rootId].latin })}
      data-qa="recap-root"
      data-root={rootId}
    >
      <ArabicText className="text-[18px] text-gold">{rootLetters(rootId)}</ArabicText>
    </span>
  );
}
