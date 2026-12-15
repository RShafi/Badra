import { ArabicText, SurfacePlate } from "@/components/ceramic";
import type { VowelCallout } from "@/engine/lessonPlan";
import { CopyText } from "./CopyText";

/**
 * An inline vowel note under a step's prompt (listening or spelling step; flat plate): the letter as it appears in the word (a pure
 * letter split of vetted text) next to its vowel mark on its own, with a one-line explanation. Both stay neutral ink:
 * a standalone mark is neither a root nor a pattern letter. A compact, secondary card: smaller muted text and tight
 * padding, so the step's action prompt above it stays the first thing the learner reads.
 */
export function VowelCalloutPlate({ callout }: { callout: VowelCallout }) {
  return (
    <SurfacePlate padding="sm" className="mx-auto flex w-full max-w-md items-center justify-center gap-3 px-3 py-1.5" data-qa="vowel-callout" data-vowel={callout.vowel}>
      <span className="flex shrink-0 items-center gap-1.5" aria-hidden>
        <ArabicText className="text-[30px] text-ink">{callout.cluster}</ArabicText>
        <ArabicText className="text-[30px] text-ink-muted">{callout.mark}</ArabicText>
      </span>
      <CopyText line={callout.text} className="min-w-0 text-[13px] leading-snug font-medium text-ink-muted lg:text-sm" />
    </SurfacePlate>
  );
}
