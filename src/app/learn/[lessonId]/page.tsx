import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { LESSON_IDS, LESSONS_BY_ID, isLessonId, lessonLabel } from "@/data/mvpCurriculum";

export function generateStaticParams() {
  return LESSON_IDS.map((lessonId) => ({ lessonId }));
}

/** Reads the URL param inside Suspense so the full-screen shell stays instant (Cache Components). */
async function LessonStage({ params }: { params: PageProps<"/learn/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  if (!isLessonId(lessonId)) notFound();
  const lesson = LESSONS_BY_ID[lessonId];

  return (
    <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-ink-muted">Lesson {lessonLabel(lesson.id)} · {lesson.title}</p>
      <h1 className="text-2xl font-extrabold text-ink">The lesson stage is coming soon</h1>
      <p className="text-[15px] text-ink-muted">This full-screen stage will host the five-beat lesson loop.</p>
      <CeramicButton href="/learn" variant="neutral">
        Back to Learn
      </CeramicButton>
    </SurfacePlate>
  );
}

function LessonStageFallback() {
  return (
    <SurfacePlate tone="elevated" padding="lg" className="min-h-56">
      <span className="sr-only">Loading lesson</span>
    </SurfacePlate>
  );
}

export default function LessonPage({ params }: PageProps<"/learn/[lessonId]">) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-14 items-center border-b border-divider px-4 lg:px-8">
        <Link
          href="/learn"
          className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-ink-muted hover:text-ink"
        >
          <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
          Exit lesson
        </Link>
      </header>
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-8">
        <Suspense fallback={<LessonStageFallback />}>
          <LessonStage params={params} />
        </Suspense>
      </div>
    </div>
  );
}
