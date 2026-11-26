import type { Metadata } from "next";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <>
      <PageHeader title="Learn">Lessons unlock in order, and every one is free.</PageHeader>

      <div className="grid gap-4 lg:grid-cols-[60fr_40fr] lg:gap-6">
        <SurfacePlate as="section" padding="md" aria-label="Chapter 1 path">
          <h2 className="mb-3 text-sm font-bold text-ink">Chapter 1</h2>
          <ol className="flex flex-col gap-2">
            <li className="flex items-center gap-3 rounded-xl border border-divider bg-surface-elevated px-4 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-learn text-sm font-bold text-surface-elevated">
                1
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-bold text-ink">First Words & First Root</span>
                <span className="block text-sm text-ink-muted">Lesson 1-1 · Up next</span>
              </span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-divider px-4 py-3 text-ink-muted">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-divider">
                <CustomGlyph name="lock" size={18} />
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-bold">Wards & Everyday Glue</span>
                <span className="block text-sm">Lesson 1-2 · Unlocks after 1-1</span>
              </span>
            </li>
          </ol>
        </SurfacePlate>

        <SurfacePlate as="aside" tone="elevated" padding="md" className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
          <div>
            <p className="text-sm font-semibold text-ink-muted">Lesson 1-1</p>
            <h2 className="text-xl font-extrabold text-ink">First Words & First Root</h2>
            <p className="mt-1 text-[15px] text-ink-muted">
              Five friendly letters, five real words, and your first root reveal.
            </p>
          </div>
          <CeramicButton href="/learn/L1-1" variant="learn" fullWidth>
            Start Lesson
          </CeramicButton>
        </SurfacePlate>
      </div>
    </>
  );
}
