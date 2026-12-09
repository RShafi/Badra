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
  // The primary call to action: alabaster on Warm Obsidian, ink on Warm Ceramic.
  learn: "bg-cta text-cta-ink hover:bg-cta-hover [--press-edge:var(--cta)] [--press-lip:var(--cta-lip)]",
  play: "bg-play text-surface-elevated hover:bg-play-lip [--press-edge:var(--play-lip)] [--press-lip:var(--play-lip)]",
  gold: "bg-gold text-[#171614] hover:bg-gold-lip [--press-edge:var(--gold-lip)] [--press-lip:var(--gold-lip)]",
  neutral: "bg-surface-elevated text-ink hover:bg-surface [--press-edge:var(--btn-edge)] [--press-lip:var(--btn-lip)]",
};

const SIZE = {
  sm: "min-h-10 px-3 text-sm",
  md: "min-h-12 px-5 text-[15px]",
  lg: "min-h-14 px-6 text-base",
} as const;

/**
 * Tactile press-lip: a 1.5px edge + 3px solid lip at rest (theme tokens `--press-edge` / `--press-lip`, set
 * per variant), compressing to translate-y-[2px] + scale(0.97) + 1px lip on :active in 120ms ease-out. No glow.
 */
export const ceramicPressClasses =
  "border-[1.5px] border-[color:var(--press-edge)] shadow-[0_3px_0_var(--press-lip)] transition-[translate,scale,box-shadow,background-color,color] duration-[120ms] ease-out active:translate-y-[2px] active:scale-[0.97] active:shadow-[0_1px_0_var(--press-lip)]";

const DISABLED =
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:active:translate-y-0 aria-disabled:active:scale-100 aria-disabled:active:shadow-[0_3px_0_var(--press-lip)] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0 disabled:active:scale-100 disabled:active:shadow-[0_3px_0_var(--press-lip)]";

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
