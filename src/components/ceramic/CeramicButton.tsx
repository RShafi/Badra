import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type CeramicVariant = "learn" | "play" | "gold" | "neutral";

type CommonProps = {
  children: ReactNode;
  variant?: CeramicVariant;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  className?: string;
};

type ButtonProps = CommonProps & Omit<ComponentProps<"button">, keyof CommonProps> & { href?: undefined };
type LinkProps = CommonProps & Omit<ComponentProps<typeof Link>, keyof CommonProps> & { href: string };

const VARIANT: Record<CeramicVariant, string> = {
  // The primary call to action: alabaster satin on Eclipse Observatory, ink satin on Daylight Astrolabe.
  learn: "border-transparent bg-cta text-cta-ink shadow-[var(--cta-sh)] hover:bg-cta-hover",
  play: "border-transparent bg-play text-cta-ink shadow-[var(--sec-sh)] hover:bg-play-lip",
  gold: "border-transparent bg-gold text-bg shadow-[var(--sec-sh)] hover:opacity-90",
  // Secondary: a quiet satin well with a hairline edge.
  neutral: "border-line2 bg-sec text-ink shadow-[var(--sec-sh)] hover:bg-surface-hover",
};

const SIZE = {
  sm: "min-h-10 px-3 text-sm",
  md: "min-h-12 px-5 text-[15px]",
  lg: "min-h-14 px-6 text-base",
} as const;

/**
 * Flat satin press: a 1px hairline edge, no bottom lip, and a springy scale(0.98) on :active
 * (`.satin-press` in `globals.css`: 260ms overshoot spring back, 70ms down). No glow.
 */
export const ceramicPressClasses = "border satin-press";

const DISABLED =
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-45 aria-disabled:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100";

function classesFor({ variant = "neutral", size = "md", fullWidth, className }: CommonProps) {
  return cn(
    "inline-flex select-none items-center justify-center gap-2 rounded-xl font-bold tracking-[-0.005em]",
    ceramicPressClasses,
    VARIANT[variant],
    SIZE[size],
    fullWidth && "w-full",
    DISABLED,
    className,
  );
}

/** The same classes for an element that can't be a `<button>` (a popover trigger shaped like a tile). */
export function ceramicButtonClass(opts: Omit<CommonProps, "children">): string {
  return classesFor({ ...opts, children: null });
}

export function CeramicButton(props: ButtonProps | LinkProps) {
  if (props.href !== undefined) {
    const { children, variant, size, fullWidth, className, ...linkProps } = props;
    return (
      <Link className={classesFor({ children, variant, size, fullWidth, className })} {...linkProps}>
        {children}
      </Link>
    );
  }
  const { children, variant, size, fullWidth, className, type = "button", ...buttonProps } = props;
  return (
    <button type={type} className={classesFor({ children, variant, size, fullWidth, className })} {...buttonProps}>
      {children}
    </button>
  );
}
