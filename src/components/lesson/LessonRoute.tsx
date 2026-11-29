"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SurfacePlate } from "@/components/ceramic";
import type { LessonId } from "@/data/types";
import { isLessonUnlocked } from "@/engine/gameState";
import { useBadraStore } from "@/store/useBadraStore";
import { LessonRunner } from "./LessonRunner";

/**
 * Client gate for `/learn/[lessonId]`: waits for persisted progress, then either runs the lesson or
 * redirects locked IDs to `/learn` (SPEC §3: locked nodes cannot be deep-linked). The decision is made
 * once, so completing the lesson mid-run never triggers a redirect.
 */
export function LessonRoute({ lessonId }: { lessonId: LessonId }) {
  const router = useRouter();
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const [access, setAccess] = useState<"pending" | "open" | "locked">("pending");

  useEffect(() => {
    if (!hydrated || access !== "pending") return;
    const open = isLessonUnlocked(useBadraStore.getState(), lessonId);
    queueMicrotask(() => setAccess(open ? "open" : "locked"));
    if (!open) router.replace("/learn");
  }, [hydrated, access, lessonId, router]);

  if (access === "open") return <LessonRunner lessonId={lessonId} />;
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl items-center px-4">
      <SurfacePlate tone="elevated" padding="lg" className="min-h-56 w-full" aria-busy="true">
        <span className="sr-only">{access === "locked" ? "This lesson is locked. Returning to Learn." : "Loading lesson"}</span>
      </SurfacePlate>
    </div>
  );
}
