import type { ComponentProps, ReactNode } from "react";
import { wordClusterRoles } from "@/data/entities/patterns";
import { cn } from "@/lib/cn";
import { ArabicRoles, ArabicText } from "./ArabicText";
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
  /** The gloss line: usually the word's English, or a small badge in its place (a preview's hidden word). */
  english: ReactNode;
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
  idle: "border-line2 bg-sec shadow-[var(--sec-sh)] hover:bg-surface-hover",
  correct: "border-ink bg-surface-hover",
  wrong: "border-error bg-[color-mix(in_srgb,var(--error)_12%,transparent)]",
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
      // Root letters in gold via the shared role rule; color only, so the word stays one cursive run in WebKit.
      return <ArabicRoles roles={wordClusterRoles(props.voweled, props.rootLetters)} className={cn(size, "text-ink")} />;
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
 * Interactive Arabic word tile on the flat satin press (no bottom lip, a scale(0.98) spring).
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
        selected && "border-ink bg-surface-hover",
        "disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100",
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
