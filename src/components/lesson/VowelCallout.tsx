import { ArabicText, SurfacePlate } from "@/components/ceramic";
import type { VowelCallout } from "@/engine/lessonPlan";
import { CopyText } from "./CopyText";

/**
 * An inline vowel note under a step's prompt (listening or spelling step; flat plate): the letter as it appears in the word (a pure
 * letter split of vetted text) next to its vowel mark on its own, with a one-line explanation. Both stay neutral ink:
 * a standalone mark is neither a root nor a pattern letter.
 */
export function VowelCalloutPlate({ callout }: { callout: VowelCallout }) {
  return (
    <SurfacePlate padding="sm" className="flex items-center justify-center gap-4 px-4" data-qa="vowel-callout" data-vowel={callout.vowel}>
      <span className="flex shrink-0 items-center gap-2" aria-hidden>
        <ArabicText className="text-[44px] text-ink">{callout.cluster}</ArabicText>
        <ArabicText className="text-[44px] text-ink">{callout.mark}</ArabicText>
      </span>
      <CopyText line={callout.text} className="min-w-0 text-[15px] leading-snug font-semibold text-ink" />
    </SurfacePlate>
  );
}
