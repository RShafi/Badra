"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { useState } from "react";
import { ArabicRoles, ArabicText, CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { passageAudioKey, passageTokenAudioKey, sentenceAudioKey, wordAudioKey } from "@/data/audioManifest";
import { wordLetterRoles, wordTemplate } from "@/data/entities/patterns";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { ROOTS, WORD_IDS, WORDS } from "@/data/mvpLexicon";
import type { LessonId, RootId } from "@/data/types";
import { CopyScopeProvider, useCopyScope } from "@/components/ui/CopyScope";
import { splitArabicTokens, splitSentences } from "@/engine/arabicUtils";
import type { LessonStep, StepCopy } from "@/engine/lessonPlan";
import { LESSON_UI } from "@/data/promptTemplates";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { AcousticOrCousin } from "./exercises/AcousticOrCousin";
import { DotPlacer } from "./exercises/DotPlacer";
import { JoinOrBreak } from "./exercises/JoinOrBreak";
import { MorphCraft } from "./exercises/MorphCraft";
import { EchoCue, PhraseFill } from "./exercises/PhraseFill";
import { RootSpotter } from "./exercises/RootSpotter";
import { SoundDotMatch } from "./exercises/SoundDotMatch";
import type { ExerciseOutcome } from "./exercises/useChoiceExercise";
import { WordBuilder } from "./exercises/WordBuilder";
import { ReadMeaning } from "./exercises/ReadMeaning";
import { MeaningRecall } from "./exercises/MeaningRecall";
import { TeachBeat, TeachFrame } from "./TeachBeat";
import { CopyText, guidedFeedback, promptTitle } from "./CopyText";
import { PatternLegend, PatternWord } from "./PatternWord";
import { RoleKey } from "@/components/ui/RoleKey";
import { AnalogyMirror, Comprehension, Decode, EnglishToggle, LetterSpot, ListenContrast, MeaningPick, PayoffRun, StoryCard, ArticleContrast } from "./GuidedSteps";
import { ListenPick, ReadCheck, SightWordCard, StoryBeat } from "./ReadAlong";

type StepViewProps = {
  step: LessonStep;
  /** `null` for teaching steps and the ungraded guess / read check (nothing to grade). */
  onComplete: (outcome: ExerciseOutcome | null) => void;
  /** Re-queued attempt: show the root letters as extra support. */
  retry?: boolean;
};

/**
 * Renders one planned lesson / review step. Every Arabic string comes from the step or the data files.
 * Generic over step kinds only: nothing here knows which lesson it is in. A step whose copy has an
 * `intro` (a manifest `note` given with a `prompt`) shows it on a flat plate above the exercise; the
 * shape-shifter spotlight places its own intro next to the letter shapes. A listening pick that introduces
 * a sight word teaches it first (its intro and a tap-to-hear card, then Continue) and only then shows the
 * check, with the card gone, so the word's meaning never sits above its own answer tile.
 */
export function StepView(props: StepViewProps) {
  // A teach card carries its footnote on its text; every other step on its copy.
  const footnote =
    props.step.kind === "teach" ? props.step.text.footnote : "copy" in props.step && typeof props.step.copy === "object" ? props.step.copy?.footnote : undefined;
  if (!footnote) return <StepWithIntro {...props} />;
  return (
    <div className="flex flex-col gap-4">
      <StepWithIntro {...props} />
      <StepFootnote line={footnote} />
    </div>
  );
}

/** A step's footnote: a short secondary note on a flat plate under the exercise (copy through `GlossaryText`). */
function StepFootnote({ line }: { line: string }) {
  return (
    <SurfacePlate padding="sm" className="px-4 text-[14px] leading-relaxed text-ink-muted" data-qa="step-footnote">
      <CopyText line={line} />
    </SurfacePlate>
  );
}

function StepWithIntro(props: StepViewProps) {
  const { step } = props;
  const [sightTaught, setSightTaught] = useState(false);
  const copy = step.kind !== "letter_spot" && "copy" in step && typeof step.copy === "object" ? step.copy : undefined;
  const intro = copy?.intro;
  if (!intro) return <StepBody {...props} />;
  const patternWord = "teachesPattern" in step && step.teachesPattern && "wordId" in step ? step.wordId : null;
  // An analogy shows the word it starts from above the new one, so the added pattern letters stand out.
  const fromWord = patternWord && step.kind === "analogy" ? step.fromId : null;
  // Root letters show in gold too, except where spotting them is the exercise.
  const showRoot = step.kind !== "root_spotter";
  const sightWords = step.kind === "listen_pick" ? (step.introduces ?? []) : [];
  if (sightWords.length > 0) {
    if (sightTaught) return <StepBody {...props} />;
    return (
      <TeachFrame eyebrow={LESSON_UI.sightWord} title={<CopyText line={intro} className="block text-[17px] leading-relaxed font-bold text-ink lg:text-lg" />} onContinue={() => setSightTaught(true)}>
        <div className="flex flex-col items-center gap-3" data-qa="step-intro" data-phase="teach">
          {sightWords.map((g) => (
            <SightWordCard key={g} lexRef={{ glue: g }} />
          ))}
        </div>
      </TeachFrame>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div data-qa="step-intro">
        <SurfacePlate padding="md" className="flex flex-col gap-3 text-[15px] leading-relaxed text-ink">
          <CopyText line={intro} />
          {patternWord ? (
            <span className="flex flex-col items-center gap-1.5">
              {fromWord ? (
                <>
                  <PatternWord wordId={fromWord} size="text-[34px]" showRoot={showRoot} />
                  <CustomGlyph name="arrowRight" size={20} className="rotate-90 text-ink-muted" />
                </>
              ) : null}
              <PatternWord wordId={patternWord} size="text-[40px]" showRoot={showRoot} />
              <PatternLegend showRoot={showRoot} />
            </span>
          ) : null}
        </SurfacePlate>
      </div>
      <StepBody {...props} />
    </div>
  );
}

function StepBody({ step, onComplete, retry }: StepViewProps) {
  switch (step.kind) {
    case "teach":
      return <TeachBeat card={step.card} text={step.text} onContinue={() => onComplete(null)} />;
    case "root_reveal":
      return <RootReveal step={step} onContinue={() => onComplete(null)} />;
    case "story":
      return <StoryCard step={step} onContinue={() => onComplete(null)} />;
    case "passage":
      return <Passage lessonId={step.lessonId} text={step.text} copy={step.copy} onContinue={() => onComplete(null)} />;
    case "guess":
      return <Decode step={step} onComplete={() => onComplete(null)} />;
    case "read_check":
      return <ReadCheck step={step} onComplete={() => onComplete(null)} />;
    case "story_sentence":
      return <StoryBeat step={step} onComplete={() => onComplete(null)} />;
    case "listen_pick":
      return <ListenPick step={step} onComplete={onComplete} />;
    case "letter_spot":
      return <LetterSpot step={step} onComplete={onComplete} />;
    case "listen_contrast":
      return <ListenContrast step={step} onComplete={onComplete} />;
    case "article_contrast":
      return <ArticleContrast step={step} onComplete={onComplete} />;
    case "analogy":
      return <AnalogyMirror step={step} onComplete={onComplete} />;
    case "decode":
      return <Decode step={step} onComplete={onComplete} />;
    case "meaning_pick":
      return <MeaningPick step={step} onComplete={onComplete} />;
    case "payoff_run":
      return <PayoffRun step={step} onComplete={onComplete} />;
    case "comprehension":
      return <Comprehension step={step} onComplete={onComplete} />;
    case "dot_placer":
      return <DotPlacer step={step} onComplete={onComplete} />;
    case "word_build":
      return <WordBuilder step={step} onComplete={onComplete} />;
    case "blind_audio":
      return <SoundDotMatch step={step} onComplete={onComplete} />;
    case "join_or_break":
      return <JoinOrBreak step={step} onComplete={onComplete} />;
    case "morph_craft":
    case "deduce":
      return <MorphCraft step={step} onComplete={onComplete} />;
    case "root_spotter": {
      const word = WORDS[step.wordId];
      // A definite-form target (النَّاظِر) brings its own text and clip; its الـ stays plain ink.
      return (
        <RootSpotter
          word={step.text ?? word.voweled}
          rootLetters={ROOTS[word.rootId!].letters}
          rootId={word.rootId!}
          template={wordTemplate(step.wordId)}
          audioKey={step.audioKey ?? wordAudioKey(step.wordId)}
          onComplete={onComplete}
          title={<SameRootHidden rootId={word.rootId!}>{promptTitle(step.copy, retry ? UI_COPY.spot.tapRootAgain : UI_COPY.spot.tapRoot)}</SameRootHidden>}
          feedback={(correct) => guidedFeedback(step.copy, correct)}
        />
      );
    }
    case "phrase_fill":
      return <PhraseFill step={step} onComplete={onComplete} />;
    case "acoustic_duel":
    case "cousin":
      return <AcousticOrCousin step={step} onComplete={onComplete} />;
    case "read_meaning":
      return <ReadMeaning step={step} onComplete={onComplete} />;
    case "meaning_recall":
      return <MeaningRecall step={step} onComplete={onComplete} />;
  }
}

/* ---------- Teaching steps ---------- */

/**
 * The words of a root family side by side, the 3 root letters colored in each (color only, so the cursive
 * joins hold); tap a word to hear it. `tone: "gold"` colors the root letters gold (and, when the family has
 * patterned words, their pattern letters green with the “● Root ● Pattern” micro-key).
 */
function RootReveal({ step, onContinue }: { step: Extract<LessonStep, { kind: "root_reveal" }>; onContinue: () => void }) {
  const root = ROOTS[step.rootId];
  const gold = step.tone === "gold";
  // A gold family wrap-up with patterned words colors their pattern letters green too, with the micro-key.
  const withPattern = gold && step.wordIds.some((id) => WORDS[id].pattern);
  return (
    <TeachFrame
      eyebrow={step.text.eyebrow}
      title={
        <span className="flex flex-col items-center gap-1">
          <ArabicText className="text-[64px] text-gold-lip">{root.letters.join("-")}</ArabicText>
          <span className="text-base font-bold text-ink-muted">
            {ROOT_ENTITIES[step.rootId].latin} · “{root.core.toLowerCase()}”
          </span>
        </span>
      }
      body={step.text.body ? <CopyText line={step.text.body} className="block text-[15px] leading-relaxed text-ink" /> : undefined}
      onContinue={onContinue}
    >
      <div className="flex flex-wrap justify-center gap-3" data-qa="root-reveal-words" data-tone={step.tone ?? "learn"}>
        {step.wordIds.map((id) => {
          const w = WORDS[id];
          if (gold) {
            return (
              <CeramicButton
                key={id}
                variant="neutral"
                onClick={() => void playAudio(wordAudioKey(id))}
                aria-label={uiText(UI_COPY.common.hear, { what: w.english })}
                data-qa="root-word"
                className="h-auto min-w-36 flex-col gap-1 px-5 py-3"
              >
                <ArabicRoles className="text-[48px] text-ink" roles={wordLetterRoles(id)} show={withPattern ? ["root", "pattern"] : ["root"]} />
                <span className="text-sm font-semibold text-ink-muted">{w.english}</span>
              </CeramicButton>
            );
          }
          return (
            <WordTile
              key={id}
              stars={1}
              voweled={w.voweled}
              english={w.english}
              rootLetters={root.letters}
              showStars={false}
              size="lg"
              onClick={() => void playAudio(wordAudioKey(id))}
              aria-label={uiText(UI_COPY.common.hear, { what: w.english })}
            />
          );
        })}
      </div>
      {withPattern ? <RoleKey /> : null}
    </TeachFrame>
  );
}

/**
 * Mini-passage (L1-P, L2-P), one sentence at a time: tap any word to hear it, hear the whole sentence,
 * and toggle its plain-English meaning. The last sentence offers the full passage audio + echo cue.
 * Keys: `Space` hear the sentence, `Enter` next sentence / continue. Nothing plays until tapped.
 */
function Passage({ lessonId, text, copy, onContinue }: { lessonId: LessonId; text: string; copy?: StepCopy; onContinue: () => void }) {
  const sentences = splitSentences(text);
  const english = LESSONS_BY_ID[lessonId].passage?.sentenceEnglish ?? [];
  const [index, setIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const last = index === sentences.length - 1;
  const sentenceKey = sentenceAudioKey(lessonId, index);
  const next = () => {
    if (last) return onContinue();
    setIndex((i) => i + 1);
    setShowMeaning(false);
  };
  useLessonKeys({ onSpace: () => void playAudio(sentenceKey) });

  return (
    <TeachFrame
      eyebrow={uiText(UI_COPY.read.passageEyebrow, { n: index + 1, count: sentences.length })}
      title={promptTitle(copy, UI_COPY.read.passageTitle)}
      onContinue={next}
      continueLabel={last ? UI_COPY.common.continue : UI_COPY.read.nextSentence}
    >
      <SurfacePlate tone="elevated" padding="lg" className="flex flex-col items-center gap-3" data-qa="passage-sentence" data-sentence={index}>
        <div dir="rtl" className="flex flex-wrap justify-center gap-2" role="group" aria-label={UI_COPY.read.wordsInSentence}>
          {splitArabicTokens(sentences[index]).map((token, i) => {
            const key = passageTokenAudioKey(token);
            return (
              <CeramicButton
                key={`${index}-${i}`}
                variant="neutral"
                size="md"
                onClick={() => key && void playAudio(key)}
                disabled={!key}
                aria-label={uiText(UI_COPY.common.hearWordN, { n: i + 1 })}
                data-qa="passage-word"
                className="px-3"
              >
                <ArabicText variant="body" className="text-[26px] lg:text-[30px]">
                  {token}
                </ArabicText>
              </CeramicButton>
            );
          })}
        </div>
        <EnglishToggle shown={showMeaning} onToggle={() => setShowMeaning((v) => !v)} text={english[index] ?? ""} />
      </SurfacePlate>
      <CeramicButton variant="neutral" onClick={() => void playAudio(sentenceKey)} className="self-center" data-qa="sentence-play">
        <CustomGlyph name="speaker" size={20} />
        {UI_COPY.read.hearSentence}
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          {UI_COPY.keys.space}
        </span>
      </CeramicButton>
      {last ? <EchoCue audioKey={passageAudioKey(lessonId)} label={UI_COPY.read.sayPassage} /> : null}
    </TeachFrame>
  );
}

/**
 * A Root Spotter's prompt: no popover in it shows a word of the target's root (spoiler rule), since any such word
 * hands over the root letters, e.g. the {dal} card's example دَرْس while the learner looks for د-ر-س in الدَّارِس.
 */
function SameRootHidden({ rootId, children }: { rootId: RootId; children: React.ReactNode }) {
  const scope = useCopyScope();
  const hidden = new Set([...(scope.hidden ?? []), ...WORD_IDS.filter((id) => WORDS[id].rootId === rootId)]);
  return <CopyScopeProvider value={{ ...scope, hidden }}>{children}</CopyScopeProvider>;
}
