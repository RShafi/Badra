"use client";

import { useEffect, useRef } from "react";

/**
 * PC keyboard flow (SPEC §3): `Space` = audio, `1`–`9` = pick option/tile, `Enter` = confirm/continue,
 * `Esc` = exit confirm. Handlers live on a stack: each key goes to the most recently mounted layer
 * that handles it (an exercise handles 1–9, its lesson still handles Esc). A `modal` layer (e.g. the
 * exit dialog) swallows every key, so nothing underneath fires.
 */
export interface LessonKeyHandlers {
  onSpace?: () => void;
  /** 1-based option number. */
  onNumber?: (n: number) => void;
  onEnter?: () => void;
  onEscape?: () => void;
}

type Layer = { handlers: { current: LessonKeyHandlers }; modal: boolean };
const stack: Layer[] = [];
let listening = false;

function isTypingTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

function handlerFor(h: LessonKeyHandlers, key: string): (() => void) | undefined {
  if (key === " ") return h.onSpace;
  if (key === "Enter") return h.onEnter;
  if (key === "Escape") return h.onEscape;
  if (/^[1-9]$/.test(key) && h.onNumber) {
    const onNumber = h.onNumber;
    return () => onNumber(Number(key));
  }
  return undefined;
}

function onKeyDown(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || isTypingTarget(event.target)) return;
  let handler: (() => void) | undefined;
  for (let i = stack.length - 1; i >= 0 && !handler; i -= 1) {
    handler = handlerFor(stack[i].handlers.current, event.key);
    if (stack[i].modal) break;
  }
  if (!handler) return;
  // Also stops a focused button from double-firing on Space / Enter.
  event.preventDefault();
  handler();
}

export function useLessonKeys(handlers: LessonKeyHandlers, { enabled = true, modal = false } = {}) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const layer: Layer = { handlers: ref, modal };
    stack.push(layer);
    if (!listening) {
      window.addEventListener("keydown", onKeyDown);
      listening = true;
    }
    return () => {
      const i = stack.lastIndexOf(layer);
      if (i >= 0) stack.splice(i, 1);
      if (stack.length === 0 && listening) {
        window.removeEventListener("keydown", onKeyDown);
        listening = false;
      }
    };
  }, [enabled, modal]);
}
