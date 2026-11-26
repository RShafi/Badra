import { cn } from "@/lib/cn";

type ProgressBarProps = {
  value: number;
  max?: number;
  tone?: "learn" | "play" | "gold" | "error";
  /** Accessible name, e.g. "Chapter 1 progress". */
  label: string;
  size?: "sm" | "md";
  className?: string;
};

const FILL = { learn: "bg-learn", play: "bg-play", gold: "bg-gold", error: "bg-error" } as const;
const HEIGHT = { sm: "h-2", md: "h-3" } as const;

/** Flat ceramic progress track: sand groove, hairline border, semantic fill. Zero shadow. */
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
      className={cn("w-full overflow-hidden rounded-full border border-divider bg-surface", HEIGHT[size], className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-300 ease-out", FILL[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
