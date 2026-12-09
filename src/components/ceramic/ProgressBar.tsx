import { cn } from "@/lib/cn";

type ProgressBarProps = {
  value: number;
  max?: number;
  tone?: "learn" | "boost" | "play" | "gold" | "error";
  /** Accessible name, e.g. "Chapter 1 progress". */
  label: string;
  size?: "xs" | "sm" | "md";
  className?: string;
};

// `learn` is the neutral journey fill (ink); `boost` is the live 2× emerald.
const FILL = { learn: "bg-ink", boost: "bg-learn", play: "bg-play", gold: "bg-gold", error: "bg-error" } as const;
const HEIGHT = { xs: "h-1", sm: "h-1.5", md: "h-2.5" } as const;

/** Rounded progress track: a quiet groove and a semantic fill. Zero shadow. */
export function ProgressBar({ value, max = 100, tone = "learn", label, size = "md", className }: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      className={cn("w-full overflow-hidden rounded-full bg-surface-hover", HEIGHT[size], className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", FILL[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
