"use client";

import { ArabicRoles, ArabicText, SurfacePlate } from "@/components/ceramic";
import { wordLetterRoles } from "@/data/entities/patterns";
import { rootRefInfo } from "@/data/entities/rootRef";
import { WORDS } from "@/data/mvpLexicon";
import type { RootId } from "@/data/types";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useCopyScope } from "./CopyScope";
import { InlinePopover } from "./InlinePopover";

/**
 * An inline root popover (`{root:id}` in a copy line): the vetted root letters with a dotted underline.
 * It opens (shared `InlinePopover` interaction: hover / focus on desktop, tap on touch, Escape or an
 * outside tap closes it, never auto-plays) a small flat card with the root letters in gold, its plain
 * core meaning and a compact row of its words taught so far (minus the current drill's own words).
 * `heading`: a root shown as a heading (a story preview's root card, a family's root plate) is marked by a dotted
 * line under the whole line box instead of a text underline, which would cut through the letters' descenders.
 * `trigger`: what to show instead of the plain letters (e.g. a family stack's spaced gold `RootLetterRow`).
 */
export function RootRef({ rootId, text, arClassName, heading = false, trigger }: { rootId: RootId; text?: string; arClassName?: string; heading?: boolean; trigger?: ReactNode }) {
  const scope = useCopyScope();
  const info = rootRefInfo(rootId, scope);
  return (
    <InlinePopover
      trigger={trigger ?? <ArabicText className={cn("mx-0.5 align-middle text-[1.35em] whitespace-nowrap text-ink", arClassName)}>{text ?? info.letters}</ArabicText>}
      triggerLabel={`Root ${info.latin}, “${info.coreMeaning}”: about this root`}
      popoverLabel={`Root ${info.latin}: ${info.coreMeaning}`}
      triggerQa="rootref"
      popoverQa="rootref-popover"
      data={{ "data-root": rootId }}
      triggerClassName={cn("cursor-pointer", heading && "inline-block border-b-[1.5px] border-dotted border-ink-muted pb-0.5 no-underline! hover:border-learn")}
    >
      <SurfacePlate tone="elevated" padding="sm" className="flex flex-col gap-2 text-sm leading-snug font-normal text-ink normal-case">
        <span className="flex items-center justify-between gap-3">
          <span className="flex flex-col">
            <span className="text-[15px] font-extrabold">Root {info.latin}</span>
            <span className="text-ink-muted" data-qa="rootref-meaning">
              Core meaning: “{info.coreMeaning}”
            </span>
          </span>
          <ArabicText className="text-[30px] text-gold-lip">{info.letters}</ArabicText>
        </span>
        {info.wordIds.length > 0 ? (
          <span dir="rtl" className="flex flex-wrap justify-center gap-x-3 gap-y-1 border-t border-divider pt-1.5" data-qa="rootref-words">
            {info.wordIds.map((id) => (
              <span key={id} className="flex flex-col items-center" data-word={id}>
                <ArabicRoles className="text-[24px] text-ink" roles={wordLetterRoles(id)} />
                <span dir="ltr" className="-mt-1 text-xs font-semibold text-ink-muted">
                  {WORDS[id].english.split(" / ")[0].toLowerCase()}
                </span>
              </span>
            ))}
          </span>
        ) : null}
      </SurfacePlate>
    </InlinePopover>
  );
}
