import { CeramicButton, CustomGlyph, ProgressBar, SurfacePlate } from "@/components/ceramic";

export default function HomePage() {
  return (
    <div className="grid gap-4 lg:grid-cols-[65fr_35fr] lg:gap-6">
      <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-divider bg-surface text-learn">
          <CustomGlyph name="seed" size={26} />
        </span>
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-ink lg:text-[36px]">Start your first word</h1>
          <p className="mt-2 max-w-prose text-[15px] text-ink-muted lg:text-base">
            Read five real Arabic words and meet your first root in about ten minutes. No timers, no pressure.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <CeramicButton href="/learn" variant="learn" size="lg">
            Start Your First Word
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
        </div>
      </SurfacePlate>

      <SurfacePlate as="aside" padding="md" className="flex flex-col gap-3" aria-label="Chapter 1 progress">
        <h2 className="text-sm font-bold text-ink">Chapter 1</h2>
        <ProgressBar value={0} max={5} label="Chapter 1 lessons completed" />
        <p className="text-sm text-ink-muted">0 of 5 lessons complete. Every lesson on the Learn path is free.</p>
      </SurfacePlate>
    </div>
  );
}
