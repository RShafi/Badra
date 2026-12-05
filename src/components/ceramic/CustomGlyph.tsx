import { cn } from "@/lib/cn";

export type GlyphName =
  | "home"
  | "learn"
  | "roots"
  | "vault"
  | "ink"
  | "seed"
  | "speaker"
  | "lock"
  | "star"
  | "check"
  | "bolt"
  | "arrowRight"
  | "close"
  | "settings";

/** Single-color 24×24 line glyphs. Every path is stroked with currentColor at 1.75px. */
const PATHS: Record<GlyphName, string[]> = {
  home: ["M3.5 10.75 12 4l8.5 6.75", "M5.75 9.25V19.5h12.5V9.25", "M10 19.5v-5h4v5"],
  learn: [
    "M12 6.75C10 5.25 7 4.75 3.75 5.25v12.5C7 17.25 10 17.75 12 19.25c2-1.5 5-2 8.25-1.5V5.25C17 4.75 14 5.25 12 6.75Z",
    "M12 6.75v12.5",
  ],
  roots: [
    "M12 3.5v8.5",
    "M12 8.25c-2.6 0-4.25-1.6-4.6-3.9 2.6 0 4.25 1.6 4.6 3.9Z",
    "M12 6.75c2.4 0 3.9-1.45 4.25-3.6-2.4 0-3.9 1.45-4.25 3.6Z",
    "M4.5 12h15",
    "M12 12v8.5",
    "M12 14.5l-3.25 3.75",
    "M12 14.5l3.25 3.75",
  ],
  vault: [
    "M6 20.5V10a6 6 0 0 1 12 0v10.5",
    "M3.75 20.5h16.5",
    "M12 12.25a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z",
    "M12 15.25v2.5",
  ],
  ink: ["M12 3.5c3.1 4.1 5.5 7.15 5.5 10.25a5.5 5.5 0 0 1-11 0C6.5 10.65 8.9 7.6 12 3.5Z", "M9.5 14.25a2.5 2.5 0 0 0 2.5 2.5"],
  seed: [
    "M12 20.5c-3.9 0-6.5-3.3-6.5-7.25S8.1 4.6 12 3.5c3.9 1.1 6.5 5.8 6.5 9.75S15.9 20.5 12 20.5Z",
    "M12 7.5v9.5",
  ],
  speaker: ["M4 9.5h3.25L12 5.75v12.5L7.25 14.5H4Z", "M15.5 9.25a3.75 3.75 0 0 1 0 5.5", "M18 6.75a7.25 7.25 0 0 1 0 10.5"],
  lock: [
    "M7 10.5h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z",
    "M8 10.5V8a4 4 0 0 1 8 0v2.5",
    "M12 14.5v2",
  ],
  star: ["M12 3.75l2.55 5.2 5.7.85-4.12 4.03.97 5.67L12 16.82l-5.1 2.68.97-5.67L3.75 9.8l5.7-.85Z"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  bolt: ["M13.25 3 5.5 13.5H12l-1.25 7.5 7.75-10.5H12Z"],
  arrowRight: ["M4.5 12h15", "M13.5 6l6 6-6 6"],
  close: ["M6.5 6.5l11 11", "M17.5 6.5l-11 11"],
  settings: [
    "M4 7h9",
    "M17 7h3",
    "M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
    "M4 17h3",
    "M11 17h9",
    "M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  ],
};

type CustomGlyphProps = {
  name: GlyphName;
  size?: number;
  className?: string;
  /** Provide only when the glyph carries meaning on its own; otherwise it is decorative. */
  title?: string;
};

export function CustomGlyph({ name, size = 24, className, title }: CustomGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
