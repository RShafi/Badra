import type { Transition } from "framer-motion";

/** The one spring for layout pills, chapter expand / collapse and drawers. */
export const SPRING: Transition = { type: "spring", stiffness: 380, damping: 30 };

/** Gap between staggered ring and bar fills (seconds). */
export const STAGGER_S = 0.06;

/** Root lens color change: quick enough to feel direct, slow enough to read as a change. */
export const LENS_FADE_MS = 180;

/** The press feedback on word tiles, options and primary buttons. */
export const TAP_SCALE = 0.97;
