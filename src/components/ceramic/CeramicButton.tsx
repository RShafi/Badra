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
  learn: "bg-learn text-surface-elevated hover:bg-learn-lip",
  play: "bg-play text-surface-elevated hover:bg-play-lip",
  gold: "bg-gold text-ink hover:bg-gold-lip",
  neutral: "bg-surface-elevated text-ink hover:bg-surface",
};

const SIZE = {
  sm: "min-h-10 px-3 text-sm",
  md: "min-h-12 px-5 text-[15px]",
  lg: "min-h-14 px-6 text-base",
} as const;

/**
 * Ceramic press-lip (SPEC §2): 1.5px ink border + 3px solid ink lip at rest, compressing to
 * translate-y-[2px] + 1px lip on :active in 120ms ease-out. No spring, no glow.
 */
export const ceramicPressClasses =
  "border-[1.5px] border-ink shadow-[0_3px_0_var(--ink)] transition-[translate,box-shadow,background-color] duration-[120ms] ease-out active:translate-y-[2px] active:shadow-[0_1px_0_var(--ink)]";

const DISABLED =
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:active:translate-y-0 aria-disabled:active:shadow-[0_3px_0_var(--ink)] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0 disabled:active:shadow-[0_3px_0_var(--ink)]";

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
