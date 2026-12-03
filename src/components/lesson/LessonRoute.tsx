"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SurfacePlate } from "@/components/ceramic";
import type { LessonId } from "@/data/types";
import { isLessonUnlocked } from "@/engine/gameState";
import { useBadraStore } from "@/store/useBadraStore";
import { LessonRunner } from "./LessonRunner";

/**
 * Client gate for `/learn/[lessonId]`: waits for persisted progress, then either runs the lesson or
 * redirects locked IDs to `/learn` (SPEC §3: locked nodes cannot be deep-linked). Once a lesson opens the
 * decision sticks, so completing it mid-run never triggers a redirect. A first-time learner opening `L1-1`
 * sees the intro (`/learn/intro`) first.
 *
 * Next keeps a visited route's state alive (Cache Components), so a "not yet" decision is re-made every
 * time the route is shown again: after the intro, or once the lesson has unlocked, it opens.
 */
export function LessonRoute({ lessonId }: { lessonId: LessonId }) {
  const router = useRouter();
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const seenIntro = useBadraStore((s) => s.hasSeenIntro);
  const [access, setAccess] = useState<"pending" | "open" | "locked">("pending");
  /** One redirect per showing of the route (reset whenever its effects re-run on being shown). */
  const redirected = useRef(false);

  useEffect(() => {
    redirected.current = false;
  }, []);

  useEffect(() => {
    if (!hydrated || access === "open") return;
    const state = useBadraStore.getState();
    const unlocked = isLessonUnlocked(state, lessonId);
    const intro = unlocked && lessonId === "L1-1" && !state.hasSeenIntro;
    if (unlocked && !intro) {
      queueMicrotask(() => setAccess("open"));
      return;
    }
    if (access === "pending") queueMicrotask(() => setAccess("locked"));
    if (redirected.current) return;
    redirected.current = true;
    router.replace(intro ? "/learn/intro" : "/learn");
  }, [hydrated, access, seenIntro, lessonId, router]);

  if (access === "open") return <LessonRunner lessonId={lessonId} />;
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl items-center px-4">
      <SurfacePlate tone="elevated" padding="lg" className="min-h-56 w-full" aria-busy="true">
        <span className="sr-only">{access === "locked" ? "This lesson is locked. Returning to Learn." : "Loading lesson"}</span>
      </SurfacePlate>
    </div>
  );
}
