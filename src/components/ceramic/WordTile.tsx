import type { ComponentProps } from "react";
import { getRootLetterMask } from "@/engine/arabicUtils";
import { cn } from "@/lib/cn";
import { ArabicSegments, ArabicText } from "./ArabicText";
import { ceramicPressClasses } from "./CeramicButton";
import { CustomGlyph } from "./CustomGlyph";

type TileState = "idle" | "correct" | "wrong";

type BaseProps = Omit<ComponentProps<"button">, "children" | "type"> & {
  /** Plain-English role label from src/lib/uiLabels.ts (e.g. "Doer (Unit)"). Omit to hide the badge. */
  roleLabel?: string;
  /** Ceramic level 1–5. Omit to hide the badge. */
  level?: number;
  /** Show the 1★/2★/3★ badge. */
  showStars?: boolean;
  /** Pressed-in state for a chosen tile. */
  selected?: boolean;
  state?: TileState;
  size?: "md" | "lg";
};

/** 1★ Raw Clay: full harakat + color-coded root letters + English gloss. */
type OneStarProps = BaseProps & {
  stars: 1;
  voweled: string;
  rootLetters?: readonly string[];
  english: string;
  /** Hide the English gloss (audio-first checks, where English would give the answer away). */
  showGloss?: boolean;
};

/** 2★ Glazed: partial vowels, zero English. */
type TwoStarProps = BaseProps & {
  stars: 2;
  partial: string;
};

/** 3★ Master Ceramic: unvoweled — never in isolation, so a context phrase is required. */
type ThreeStarProps = BaseProps & {
  stars: 3;
  unvoweled: string;
  /** The vetted 2–4 word phrase, unvoweled via stripHarakat(phrase). */
  contextPhrase: string;
};

export type WordTileProps = OneStarProps | TwoStarProps | ThreeStarProps;

const STATE_BG: Record<TileState, string> = {
  idle: "bg-surface-elevated",
  correct: "bg-[color-mix(in_srgb,var(--learn)_14%,var(--surface-elevated))]",
  wrong: "bg-[color-mix(in_srgb,var(--error)_14%,var(--surface-elevated))]",
};

const WORD_SIZE = { md: "text-[30px]", lg: "text-[40px]" } as const;

function StarBadge({ stars }: { stars: 1 | 2 | 3 }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${stars} star${stars > 1 ? "s" : ""}`}>
      {[1, 2, 3].map((n) => (
        <CustomGlyph key={n} name="star" size={13} className={n <= stars ? "text-gold-lip" : "text-divider"} />
      ))}
    </span>
  );
}

function TileWord(props: WordTileProps) {
  const size = WORD_SIZE[props.size ?? "md"];
  if (props.stars === 1) {
    if (props.rootLetters) {
      // Root letters recolor only (ArabicSegments): no weight / padding / background change, so the
      // word stays one cursive run in WebKit.
      const segments = getRootLetterMask(props.voweled, props.rootLetters).map((l) => ({ text: l.text, marked: l.isRoot }));
      return <ArabicSegments segments={segments} className={cn(size, "text-ink")} />;
    }
    return (
      <ArabicText variant="calligraphy" className={cn(size, "text-ink")}>
        {props.voweled}
      </ArabicText>
    );
  }
  if (props.stars === 2) {
    return (
      <ArabicText variant="calligraphy" className={cn(size, "text-ink")}>
        {props.partial}
      </ArabicText>
    );
  }
  return (
    <ArabicText variant="calligraphy" className={cn(size, "text-ink")}>
      {props.unvoweled}
    </ArabicText>
  );
}

/**
 * Interactive ceramic Arabic word tile. One of only two components allowed the ink press-lip.
 * Root highlighting is color-only so cursive joining is never broken.
 */
export function WordTile(props: WordTileProps) {
  const {
    stars,
    roleLabel,
    level,
    showStars = true,
    selected = false,
    state = "idle",
    className,
    disabled,
    ...rest
  } = props;

  // Strip tile-specific props so they never reach the DOM.
  const domProps = { ...rest } as Record<string, unknown>;
  for (const key of ["voweled", "partial", "unvoweled", "english", "rootLetters", "contextPhrase", "size", "showGloss"]) {
    delete domProps[key];
  }

  const hasBadges = Boolean(roleLabel) || level !== undefined || showStars;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "relative flex min-h-24 min-w-28 flex-col items-center justify-center gap-0.5 rounded-2xl px-3 pt-2 pb-3 text-ink",
        ceramicPressClasses,
        STATE_BG[state],
        selected && "translate-y-[2px] bg-surface shadow-[0_1px_0_var(--ink)]",
        "disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0 disabled:active:shadow-[0_3px_0_var(--ink)]",
        className,
      )}
      {...(domProps as Omit<ComponentProps<"button">, "type">)}
    >
      {hasBadges ? (
        // In normal flow (not absolute) so a long role label can never overlap the word or its harakat.
        <span className="flex w-full items-center justify-between gap-3 text-[11px] font-semibold text-ink-muted">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            {roleLabel ? <span>{roleLabel}</span> : null}
            {level !== undefined ? <span className="text-ink">Lv {level}</span> : null}
          </span>
          {showStars ? <StarBadge stars={stars} /> : null}
        </span>
      ) : null}

      <TileWord {...props} />

      {props.stars === 1 && props.showGloss !== false ? (
        <span className="text-sm font-semibold text-ink-muted">{props.english}</span>
      ) : null}
      {props.stars === 3 ? (
        <ArabicText variant="body" className="text-[15px] text-ink-muted">
          {props.contextPhrase}
        </ArabicText>
      ) : null}
    </button>
  );
}
