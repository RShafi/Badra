import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";

/** Placeholder until S1-02 moves the lesson list into src/data/mvpCurriculum.ts. */
const LESSON_IDS = ["L1-1", "L1-2", "L1-3", "L1-4", "L1-P", "L2-1", "L2-2", "L2-3", "L2-4", "L2-P"] as const;

export function generateStaticParams() {
  return LESSON_IDS.map((lessonId) => ({ lessonId }));
}

/** Reads the URL param inside Suspense so the full-screen shell stays instant (Cache Components). */
async function LessonStage({ params }: { params: PageProps<"/learn/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  if (!(LESSON_IDS as readonly string[]).includes(lessonId)) notFound();

  return (
    <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-ink-muted">Lesson {lessonId.slice(1)}</p>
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
