import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SurfacePlate } from "@/components/ceramic";
import { LessonRoute } from "@/components/lesson/LessonRoute";
import { LESSON_IDS, LESSONS_BY_ID, isLessonId, lessonLabel } from "@/data/mvpCurriculum";

export function generateStaticParams() {
  return LESSON_IDS.map((lessonId) => ({ lessonId }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[lessonId]">): Promise<Metadata> {
  const { lessonId } = await params;
  return { title: isLessonId(lessonId) ? `Lesson ${lessonLabel(lessonId)} · ${LESSONS_BY_ID[lessonId].title}` : "Lesson" };
}

/** Reads the URL param inside Suspense so the full-screen shell stays instant (Cache Components). */
async function LessonStage({ params }: { params: PageProps<"/learn/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  if (!isLessonId(lessonId)) notFound();
  return <LessonRoute lessonId={lessonId} />;
}

function LessonStageFallback() {
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl items-center px-4">
      <SurfacePlate tone="elevated" padding="lg" className="min-h-56 w-full">
        <span className="sr-only">Loading lesson</span>
      </SurfacePlate>
    </div>
  );
}

/** Full-screen lesson route (NavShell hides on `/learn/*`). */
export default function LessonPage({ params }: PageProps<"/learn/[lessonId]">) {
  return (
    <Suspense fallback={<LessonStageFallback />}>
      <LessonStage params={params} />
    </Suspense>
  );
}
