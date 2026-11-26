import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type SurfacePlateProps = {
  children: ReactNode;
  /** `surface` = sand container, `elevated` = alabaster card. */
  tone?: "surface" | "elevated";
  /** Hairline `1px solid var(--divider)` (default) or borderless sand. */
  bordered?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  as?: "div" | "span" | "section" | "article" | "aside" | "header" | "li";
  className?: string;
  "aria-label"?: string;
};

const TONE = { surface: "bg-surface", elevated: "bg-surface-elevated" } as const;
const PADDING = { none: "", sm: "p-3", md: "p-4 lg:p-5", lg: "p-5 lg:p-7" } as const;

/** Flat, passive container. Zero shadow, by rule (SPEC §2 "One Tactile Rule"). */
export function SurfacePlate({
  children,
  tone = "surface",
  bordered = true,
  padding = "md",
  as: Tag = "div",
  className,
  ...rest
}: SurfacePlateProps) {
  return (
    <Tag
      className={cn(
        "rounded-2xl",
        TONE[tone],
        bordered && "border border-divider",
        PADDING[padding],
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
