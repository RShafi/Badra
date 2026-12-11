import { cn } from "@/lib/cn";

/**
 * The 3-bar equalizer that marks a clip while it plays (decorative; color = currentColor). It animates while
 * `on` is true or while any ancestor carries `data-playing="1"` (styles in `globals.css`).
 */
export function AudioWave({ on, className }: { on?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn("audio-wave inline-flex h-3 items-end gap-[2px]", className)} data-on={on ? "1" : undefined}>
      <i />
      <i />
      <i />
    </span>
  );
}
