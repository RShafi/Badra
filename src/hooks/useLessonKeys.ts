"use client";

import { useEffect, useRef, useState } from "react";
import { useStepPresent } from "@/components/lesson/StepPresence";

/**
 * PC keyboard flow (SPEC §3): `Space` = audio, `1`–`9` = pick option/tile, `Enter` = confirm/continue,
 * `Esc` = exit confirm. Handlers live on a stack ordered by render (a parent renders before its
 * children, so a modal's own exercises sit above it). Each key goes to the topmost layer that handles
 * it. A `modal` layer (Settings, the Dev QA drawer, Quick Review, the exit dialog) swallows every key
 * for the layers beneath it, so a lesson's shortcuts never fire while a drawer or modal is open.
 * `Space` is left to the browser whenever focus sits on a button, link or form field.
 */
export interface LessonKeyHandlers {
  onSpace?: () => void;
  /** 1-based option number. */
  onNumber?: (n: number) => void;
  onEnter?: () => void;
  onEscape?: () => void;
}

type Layer = { handlers: { current: LessonKeyHandlers }; modal: boolean; order: number };
const stack: Layer[] = [];
let listening = false;
/** Render-order counter: parents get lower numbers than the children they render. */
let renderOrder = 0;
/** Next render-order ticket. Only ever increases, so calling it twice (e.g. StrictMode) is harmless. */
function nextOrder(): number {
  renderOrder += 1;
  return renderOrder;
}

function isTypingTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

/** Focus is on something Space already activates (a button or link) — or inside a form field. */
function ownsSpace(target: EventTarget | null) {
  return target instanceof HTMLElement && (isTypingTarget(target) || target.closest("button, a[href], [role='button'], input, select, textarea") !== null);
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
  // Let a focused button / link take Space natively (no double fire, no stolen activation).
  if (event.key === " " && ownsSpace(event.target)) return;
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

export function useLessonKeys(handlers: LessonKeyHandlers, { enabled: wanted = true, modal = false } = {}) {
  // A lesson step gliding out stops hearing keys at once (its replacement already has them).
  const present = useStepPresent();
  const enabled = wanted && present;
  const ref = useRef(handlers);
  // A layer takes its place in render order when it turns on (mount, or `enabled` flipping true),
  // so an always-mounted drawer that opens later still sits above the lesson underneath it.
  const [slot, setSlot] = useState(() => ({ enabled, order: enabled ? nextOrder() : 0 }));
  if (slot.enabled !== enabled) setSlot({ enabled, order: enabled ? nextOrder() : 0 });
  const order = slot.order;
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const layer: Layer = { handlers: ref, modal, order };
    stack.push(layer);
    stack.sort((a, b) => a.order - b.order);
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
  }, [enabled, modal, order]);
}
