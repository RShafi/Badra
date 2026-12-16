import type { ReactNode } from "react";
import type { LetterRole, RoleCluster } from "@/engine/arabicUtils";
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
  learn: "var(--pattern)",
  gold: "var(--gold-lip)",
  error: "var(--error)",
  /** Neutral tones (the الـ article and shape-only examples stay ink; `muted` quiets the rest of a word). */
  ink: "var(--ink)",
  muted: "var(--mut)",
} as const;

type MarkTone = keyof typeof MARK_COLOR;

/**
 * The one semantic color per letter role, used everywhere a word shows its parts: root letters are gold,
 * pattern letters are green. The الـ prefix and plain letters stay ink.
 */
export const ROLE_TONE: Readonly<Partial<Record<LetterRole, MarkTone>>> = { root: "gold", pattern: "learn" };

/** A cluster, whether it is marked, an optional tone of its own, and its role (for QA hooks). */
export type ArabicSegment = { text: string; marked?: boolean; tone?: MarkTone; role?: LetterRole };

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
  tone?: MarkTone;
  variant?: "calligraphy" | "body";
  className?: string;
}) {
  return (
    <ArabicText variant={variant} className={className}>
      {segments.map((seg, i) =>
        seg.marked ? (
          <span key={i} style={{ color: MARK_COLOR[seg.tone ?? tone] }} data-mark="1" data-role={seg.role}>
            {seg.text}
          </span>
        ) : (
          <span key={i} data-role={seg.role}>
            {seg.text}
          </span>
        ),
      )}
    </ArabicText>
  );
}

/**
 * A word colored by its semantic letter roles (from the shared `getWordClusterRoles` rule): root letters in
 * gold, pattern letters in green (`ROLE_TONE`). `show` picks which roles are colored, so a drill can
 * hide the answer (e.g. roots stay ink until a root spotter is checked). Color only, like ArabicSegments.
 */
export function ArabicRoles({
  roles,
  show = ["root"],
  variant = "calligraphy",
  className,
}: {
  roles: readonly RoleCluster[];
  show?: readonly LetterRole[];
  variant?: "calligraphy" | "body";
  className?: string;
}) {
  const segments = roles.map((c) => {
    const tone = show.includes(c.role) ? ROLE_TONE[c.role] : undefined;
    return { text: c.text, marked: Boolean(tone), tone, role: c.role };
  });
  return <ArabicSegments segments={segments} variant={variant} className={className} />;
}
