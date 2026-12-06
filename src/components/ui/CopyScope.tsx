"use client";

import { createContext, useContext } from "react";
import type { GlossaryId } from "@/data/entities/glossary";
import type { WordId } from "@/data/types";

/**
 * Where a copy line is shown, for popovers that list words: the words taught so far (`known`) and the
 * words the current drill asks for (`hidden`, never shown: spoiler rule). The lesson runner provides it
 * per step; outside a lesson there is no scope and a root popover lists all of its root's words.
 */
export interface CopyScopeValue {
  known?: ReadonlySet<WordId>;
  hidden?: ReadonlySet<WordId>;
  /**
   * Glossary terms shown as their plain label, with no card (spoiler rule): a letter-spot prompt names its
   * target letter, and before Check the card would show that letter's shape. Set only until Check.
   */
  plainTerms?: ReadonlySet<GlossaryId>;
}

const CopyScopeContext = createContext<CopyScopeValue>({});

export const CopyScopeProvider = CopyScopeContext.Provider;

export function useCopyScope(): CopyScopeValue {
  return useContext(CopyScopeContext);
}
