import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ArabicTextProps = {
  /** Arabic content. Must come from src/data/mvpLexicon.ts or mvpCurriculum.ts — never hand-typed. */
  children: ReactNode;
  /**
   * Kept for call sites; since v0.1.7 both use Scheherazade New (`--font-arabic`): `calligraphy` for
   * hero text and word tiles, `body` for phrases and options.
   */
  variant?: "calligraphy" | "body";
  as?: "span" | "p" | "div";
  /** Size and color only. Direction, isolation, line-height and font family are locked. */
  className?: string;
};

const VARIANT_FONT = {
  calligraphy: "font-scheherazade",
  body: "font-scheherazade",
} as const;

/**
 * The only sanctioned way to render Arabic. Enforces dir="rtl", unicode-bidi: isolate,
 * leading-[1.9] (harakat headroom) and the Arabic face (Scheherazade New). Locked classes are applied
 * after `className` so callers cannot override them.
 */
export function ArabicText({ children, variant = "calligraphy", as: Tag = "span", className }: ArabicTextProps) {
  return (
    <Tag
      dir="rtl"
      lang="ar"
      className={cn(className, VARIANT_FONT[variant], "[unicode-bidi:isolate] leading-[1.9]")}
    >
      {children}
    </Tag>
  );
}

/** Highlight colors for marked letters. Color is the ONLY property a highlight may change. */
const MARK_COLOR = {
  learn: "var(--learn)",
  gold: "var(--gold-lip)",
  error: "var(--error)",
} as const;

export type ArabicSegment = { text: string; marked?: boolean };

/**
 * One Arabic word (or phrase) rendered as letter clusters inside a single ArabicText node, with marked
 * clusters (root letters, a highlighted letter) recolored. iOS Safari-safe: a highlight span sets
 * `color` only — never font-weight, padding, background, opacity or display — so WebKit keeps
 * shaping the word as one cursive run and no ligature or join breaks.
 */
export function ArabicSegments({
  segments,
  tone = "learn",
  variant = "calligraphy",
  className,
}: {
  segments: readonly ArabicSegment[];
  tone?: keyof typeof MARK_COLOR;
  variant?: "calligraphy" | "body";
  className?: string;
}) {
  return (
    <ArabicText variant={variant} className={className}>
      {segments.map((seg, i) =>
        seg.marked ? (
          <span key={i} style={{ color: MARK_COLOR[tone] }} data-mark="1">
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </ArabicText>
  );
}
