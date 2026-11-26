import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ArabicTextProps = {
  /** Arabic content. Must come from src/data/mvpLexicon.ts or mvpCurriculum.ts — never hand-typed. */
  children: ReactNode;
  /** `calligraphy` → Amiri (hero text, word tiles). `body` → Noto Naskh Arabic (phrases, options). */
  variant?: "calligraphy" | "body";
  as?: "span" | "p" | "div";
  /** Size and color only. Direction, isolation, line-height and font family are locked. */
  className?: string;
};

const VARIANT_FONT = {
  calligraphy: "font-amiri",
  body: "font-naskh",
} as const;

/**
 * The only sanctioned way to render Arabic. Enforces dir="rtl", unicode-bidi: isolate,
 * leading-[1.9] (harakat headroom) and the correct Arabic face. Locked classes are applied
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
