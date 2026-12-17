"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

/** Popover width cap and the gap kept to every viewport edge (px). */
const MAX_WIDTH = 288;
const EDGE = 8;
const GAP = 6;
/** A mouse leaving the trigger closes a hover-opened popover after this (time to move into it). */
const HOVER_CLOSE_MS = 140;

/** Only one inline popover (glossary term or word) is open at a time: opening one closes the last. */
let closeOpen: (() => void) | null = null;

type OpenedBy = "hover" | "focus" | "tap";

type InlinePopoverProps = {
  /** What sits in the running text (a term label, an Arabic word). */
  trigger: ReactNode;
  /** The card shown when open. */
  children: ReactNode;
  /** Accessible names. */
  triggerLabel: string;
  popoverLabel: string;
  /** QA hooks: `data-qa` of the trigger and the popover, plus any extra data attributes on both. */
  triggerQa: string;
  popoverQa: string;
  data?: Readonly<Record<`data-${string}`, string>>;
  triggerClassName?: string;
  /**
   * Tile mode (a phrase check's peek tile): the trigger is a whole tile, styled by `triggerClassName` alone (no
   * dotted underline on it), opened only by a tap / Enter / Space (never hover or focus), and each tap also runs
   * `onTap` (the tile plays its word). `triggerData`: extra data attributes on the trigger only.
   */
  tile?: { onTap: () => void; triggerData?: Readonly<Record<`data-${string}`, string | undefined>> };
};

/**
 * The shared inline-popover interaction (glossary terms and word popovers): a dotted-underline trigger
 * that opens a small flat card on hover or keyboard focus (desktop) and on tap (touch). It closes on
 * mouse leave / blur / `Escape`, on a tap outside, or when another popover opens. Opening never plays
 * audio. The card is portaled to `<body>` with fixed positioning, clamped inside the viewport (flipped
 * above the trigger when there's no room below it, or above a lesson dock's buttons), at `z-30`: above lesson cards and the lesson header
 * (`z-20`), below the exit dialog / drawers (`z-40`+). The trigger is a `span role="button"`, so it is
 * valid inside any text, even a button.
 */
export function InlinePopover({ trigger, children, triggerLabel, popoverLabel, triggerQa, popoverQa, data, triggerClassName, tile }: InlinePopoverProps) {
  const popoverId = useId();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [openedBy, setOpenedBy] = useState<OpenedBy | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; placed: boolean }>({ left: 0, top: 0, width: MAX_WIDTH, placed: false });
  const hoverTimer = useRef<number | null>(null);
  const open = openedBy !== null;

  const cancelHoverClose = () => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };
  const close = () => {
    cancelHoverClose();
    setOpenedBy(null);
  };
  const show = (by: OpenedBy) => {
    cancelHoverClose();
    setOpenedBy((current) => (current === "tap" ? "tap" : by));
  };

  // One at a time: register this card as the open one; a newly opened popover closes the previous.
  useEffect(() => {
    if (!open) return;
    const mine = () => setOpenedBy(null);
    if (closeOpen && closeOpen !== mine) closeOpen();
    closeOpen = mine;
    return () => {
      if (closeOpen === mine) closeOpen = null;
    };
  }, [open]);

  // Place the card under the trigger (or above it), clamped inside the viewport. Re-placed on scroll / resize.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = triggerRef.current;
      if (!anchor) return;
      const r = anchor.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const width = Math.min(MAX_WIDTH, vw - EDGE * 2);
      const left = Math.min(Math.max(r.left + r.width / 2 - width / 2, EDGE), vw - EDGE - width);
      const height = popoverRef.current?.offsetHeight ?? 0;
      // Inside a lesson the card never covers the dock's buttons (Continue): it flips above a trigger near them.
      const dock = document.querySelector("[data-qa=lesson-footer]");
      const floor = dock && !dock.contains(anchor) ? Math.min(vh, dock.getBoundingClientRect().top) - EDGE : vh - EDGE;
      const below = r.bottom + GAP;
      const top = below + height <= floor || r.top - GAP - height < EDGE ? below : r.top - GAP - height;
      setPos({ left, top, width, placed: height > 0 });
    };
    place();
    // A second pass once the card has its real height.
    const frame = window.requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Escape closes it (before the lesson's own Escape = exit), and a tap outside the trigger and card closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setOpenedBy(null);
    };
    const onPointerDown = (e: globalThis.PointerEvent) => {
      const target = e.target as Node | null;
      if (target && (triggerRef.current?.contains(target) || popoverRef.current?.contains(target))) return;
      setOpenedBy(null);
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [open]);

  useEffect(() => cancelHoverClose, []);

  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !tile) show("hover");
  };
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || openedBy !== "hover") return;
    cancelHoverClose();
    hoverTimer.current = window.setTimeout(close, HOVER_CLOSE_MS);
  };
  // A tap (or a click on a hover-opened card) pins it open; tapping a pinned card closes it.
  const onClick = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    tile?.onTap();
    setOpenedBy((current) => (current === "tap" ? null : "tap"));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== " " && !(tile && e.key === "Enter")) return;
    e.preventDefault();
    e.stopPropagation();
    tile?.onTap();
    setOpenedBy((current) => (current ? null : "tap"));
  };

  return (
    <>
      <span
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        aria-label={triggerLabel}
        data-qa={triggerQa}
        {...data}
        {...tile?.triggerData}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocus={() => !tile && show("focus")}
        onBlur={(e) => {
          if (openedBy === "focus" && !popoverRef.current?.contains(e.relatedTarget as Node | null)) close();
        }}
        onClick={onClick}
        onKeyDown={onKeyDown}
        className={cn(
          !tile && "rounded-sm underline decoration-ink-muted decoration-dotted decoration-[1.5px] underline-offset-4 hover:decoration-learn",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-learn",
          open && !tile && "decoration-learn",
          triggerClassName,
        )}
      >
        {trigger}
      </span>
      {open
        ? createPortal(
            <div
              ref={popoverRef}
              id={popoverId}
              role="dialog"
              aria-label={popoverLabel}
              data-qa={popoverQa}
              {...data}
              onPointerEnter={(e) => e.pointerType === "mouse" && cancelHoverClose()}
              onPointerLeave={onPointerLeave}
              className={cn("fixed z-30 text-left", !pos.placed && "invisible")}
              style={{ left: pos.left, top: pos.top, width: pos.width }}
            >
              {children}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
