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
 * decision sticks, so completing it mid-run never triggers a redirect. Since v0.1.8 there is no separate
 * intro: a fresh player goes straight into the first lesson.
 *
 * Next keeps a visited route's state alive (Cache Components), so a "not yet" decision is re-made every
 * time the route is shown again: once the lesson has unlocked, it opens.
 */
export function LessonRoute({ lessonId }: { lessonId: LessonId }) {
  const router = useRouter();
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const completed = useBadraStore((s) => s.completedLessonIds);
  const [access, setAccess] = useState<"pending" | "open" | "locked">("pending");
  /** One redirect per showing of the route (reset whenever its effects re-run on being shown). */
  const redirected = useRef(false);

  useEffect(() => {
    redirected.current = false;
  }, []);

  useEffect(() => {
    if (!hydrated || access === "open") return;
    if (isLessonUnlocked(useBadraStore.getState(), lessonId)) {
      queueMicrotask(() => setAccess("open"));
      return;
    }
    if (access === "pending") queueMicrotask(() => setAccess("locked"));
    if (redirected.current) return;
    redirected.current = true;
    router.replace("/learn");
  }, [hydrated, access, completed, lessonId, router]);

  if (access === "open") return <LessonRunner lessonId={lessonId} />;
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl items-center px-4">
      <SurfacePlate tone="elevated" padding="lg" className="min-h-56 w-full" aria-busy="true">
        <span className="sr-only">{access === "locked" ? "This lesson is locked. Returning to Learn." : "Loading lesson"}</span>
      </SurfacePlate>
    </div>
  );
}
