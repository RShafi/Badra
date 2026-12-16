"use client";

import { UI_COPY } from "@/data/uiCopy";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SurfacePlate } from "@/components/ceramic";
import type { LessonId } from "@/data/types";
import { canOpenLesson } from "@/engine/devAccess";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";
import { LessonRunner } from "./LessonRunner";

/**
 * Client gate for `/learn/[lessonId]`: waits for persisted progress, then either runs the lesson or
 * redirects locked IDs to `/learn` (SPEC §3: locked nodes cannot be deep-linked). Once a lesson opens the
 * decision sticks, so completing it mid-run never triggers a redirect. Since v0.1.8 there is no separate
 * intro: a fresh player goes straight into the first lesson.
 *
 * Next keeps a visited route's state alive (Cache Components), so a "not yet" decision is re-made every
 * time the route is shown again: once the lesson has unlocked, it opens. For the same reason the runner is
 * re-keyed every time the route is shown, so a lesson never reopens on a stale step or its old wrap-up
 * screen: a completed lesson always starts again on its first step, in Replay Mode.
 *
 * Dev Mode opens every lesson (as an ungraded preview). Turning it off re-checks the real locks at once: a
 * lesson the learner hasn't unlocked returns to `/learn`, and an unlocked one restarts as a normal run.
 */
export function LessonRoute({ lessonId }: { lessonId: LessonId }) {
  const router = useRouter();
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const completed = useBadraStore((s) => s.completedLessonIds);
  const devMode = useDevModeOn();
  const [access, setAccess] = useState<"pending" | "open" | "locked">("pending");
  /** One redirect per showing of the route (reset whenever its effects re-run on being shown). */
  const redirected = useRef(false);
  /** Bumped before paint each time the route is shown: a fresh lesson session per visit. */
  const [visit, setVisit] = useState(0);

  useLayoutEffect(() => {
    // Runs once per showing of the route (Next re-runs effects when a kept-alive route is revealed). It has
    // to land before paint, or the previous visit's step / wrap-up would flash; a microtask is too late.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisit((v) => v + 1);
  }, []);

  useEffect(() => {
    redirected.current = false;
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const allowed = canOpenLesson(useBadraStore.getState(), lessonId, devMode);
    // Once open, a lesson stays open (finishing it never redirects) unless Dev Mode was what opened it.
    if (access === "open" && allowed) return;
    if (allowed) {
      redirected.current = false;
      queueMicrotask(() => setAccess("open"));
      return;
    }
    if (access !== "locked") queueMicrotask(() => setAccess("locked"));
    if (redirected.current) return;
    redirected.current = true;
    router.replace("/learn");
  }, [hydrated, access, completed, devMode, lessonId, router]);

  // Keyed on Dev Mode too: switching it either way starts a fresh session (preview ↔ normal run).
  if (access === "open") return <LessonRunner key={`${visit}:${devMode ? "dev" : "learner"}`} lessonId={lessonId} devPreview={devMode} />;
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl items-center px-4">
      <SurfacePlate tone="elevated" padding="lg" className="min-h-56 w-full" aria-busy="true">
        <span className="sr-only">{access === "locked" ? UI_COPY.runner.locked : UI_COPY.runner.loading}</span>
      </SurfacePlate>
    </div>
  );
}
