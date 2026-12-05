import { cn } from "@/lib/cn";

/**
 * The contextual micro-key “● Root ● Pattern” (gold, green). Show it only where a word is drawn with BOTH
 * colors — Analogy Mirror after Check, Root Spotter after Check, word-family wrap-ups, a patterned word's
 * popover — never on early letter or vowel slides.
 */
export function RoleKey({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center justify-center gap-3 text-xs font-semibold text-ink-muted", className)} data-qa="role-key">
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-full bg-gold-lip" />
        Root
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-full bg-learn" />
        Pattern
      </span>
    </span>
  );
}
