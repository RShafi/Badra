"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { ArabicText, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { resolveCopy } from "@/data/copy";
import { GLOSSARY, type GlossaryId } from "@/data/entities/glossary";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";

/** Popover width cap and the gap kept to every viewport edge (px). */
const MAX_WIDTH = 288;
const EDGE = 8;
const GAP = 6;
/** A mouse leaving the term closes a hover-opened popover after this (time to move into it). */
const HOVER_CLOSE_MS = 140;

/** Only one glossary popover is open at a time: opening one closes the last. */
let closeOpen: (() => void) | null = null;

type OpenedBy = "hover" | "focus" | "tap";

/**
 * An inline glossary term (`{fatha}` in a copy line): its label with a dotted underline. It opens a small
 * flat card — the Arabic symbol, a plain one-line definition and an example — on hover or keyboard focus
 * (desktop) and on tap (touch). It closes on mouse leave / blur / `Escape`, on a tap outside, or when
 * another term opens. Opening never plays audio; an entry with a clip shows a tap-to-play speaker.
 *
 * The card is portaled to `<body>` with fixed positioning, clamped inside the viewport (flipped above
 * the term when there's no room below), at `z-30`: above lesson cards and the lesson header (`z-20`),
 * below the exit dialog / drawers (`z-40`+). The term is a `span role="button"`, so it is valid inside
 * any text, even a button.
 */
export function GlossaryTerm({ termId, label }: { termId: GlossaryId; label: string }) {
  const entry = GLOSSARY[termId];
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

  // One at a time: register this card as the open one; a newly opened term closes the previous.
  useEffect(() => {
    if (!open) return;
    const mine = () => setOpenedBy(null);
    if (closeOpen && closeOpen !== mine) closeOpen();
    closeOpen = mine;
    return () => {
      if (closeOpen === mine) closeOpen = null;
    };
  }, [open]);

  // Place the card under the term (or above it), clamped inside the viewport. Re-placed on scroll / resize.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const r = trigger.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const width = Math.min(MAX_WIDTH, vw - EDGE * 2);
      const left = Math.min(Math.max(r.left + r.width / 2 - width / 2, EDGE), vw - EDGE - width);
      const height = popoverRef.current?.offsetHeight ?? 0;
      const below = r.bottom + GAP;
      const top = below + height <= vh - EDGE || r.top - GAP - height < EDGE ? below : r.top - GAP - height;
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

  // Escape closes it (before the lesson's own Escape = exit), and a tap outside the term and card closes it.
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
    if (e.pointerType === "mouse") show("hover");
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
    setOpenedBy((current) => (current === "tap" ? null : "tap"));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== " ") return;
    e.preventDefault();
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
        aria-label={`${label}: what it means`}
        data-qa="glossary-term"
        data-term={termId}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocus={() => show("focus")}
        onBlur={(e) => {
          if (openedBy === "focus" && !popoverRef.current?.contains(e.relatedTarget as Node | null)) close();
        }}
        onClick={onClick}
        onKeyDown={onKeyDown}
        className={cn(
          "cursor-help rounded-sm underline decoration-ink-muted decoration-dotted decoration-[1.5px] underline-offset-4",
          "hover:decoration-learn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-learn",
          open && "decoration-learn",
        )}
      >
        {label}
      </span>
      {open
        ? createPortal(
            <div
              ref={popoverRef}
              id={popoverId}
              role="dialog"
              aria-label={entry.displayName}
              data-qa="glossary-popover"
              data-term={termId}
              onPointerEnter={(e) => e.pointerType === "mouse" && cancelHoverClose()}
              onPointerLeave={onPointerLeave}
              className={cn("fixed z-30 text-left", !pos.placed && "invisible")}
              style={{ left: pos.left, top: pos.top, width: pos.width }}
            >
              <GlossaryCard termId={termId} />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/** The card: name + Arabic symbol, the plain definition, the example (and its tap-to-play speaker). */
function GlossaryCard({ termId }: { termId: GlossaryId }) {
  const entry = GLOSSARY[termId];
  const { example, audioKey } = entry;
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex flex-col gap-1.5 text-sm leading-snug font-normal text-ink normal-case">
      <span className="flex items-center justify-between gap-3">
        <span className="text-[15px] font-extrabold first-letter:uppercase">{entry.displayName}</span>
        {entry.arabicSymbol ? (
          <span data-qa="glossary-symbol">
            <ArabicText className="text-[30px] text-learn">{entry.arabicSymbol}</ArabicText>
          </span>
        ) : null}
      </span>
      <span data-qa="glossary-def">
        {resolveCopy(entry.shortDef).map((part, i) =>
          part.lang === "ar" ? (
            <ArabicText key={i} className="mx-0.5 align-middle text-[1.35em] text-ink">
              {part.text}
            </ArabicText>
          ) : (
            <span key={i}>{part.text}</span>
          ),
        )}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 border-t border-divider pt-1.5 text-ink-muted" data-qa="glossary-example">
        <span className="text-xs font-bold">Example</span>
        {example.arabic.map((text, i) => (
          <ArabicText key={i} className="text-[24px] text-ink">
            {text}
          </ArabicText>
        ))}
        {example.inWord ? (
          <span className="flex items-center gap-1">
            in
            <ArabicText className="text-[24px] text-ink">{example.inWord}</ArabicText>
          </span>
        ) : null}
        {example.caption ? <span className="italic">({example.caption})</span> : null}
        {audioKey ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void playAudio(audioKey);
            }}
            aria-label={entry.audioOf === "letter" ? `Hear ${entry.displayName}` : "Hear the example"}
            data-qa="glossary-play"
            className="ml-auto flex size-9 items-center justify-center rounded-full border border-divider text-ink hover:bg-surface"
          >
            <CustomGlyph name="speaker" size={18} />
          </button>
        ) : null}
      </span>
    </SurfacePlate>
  );
}
