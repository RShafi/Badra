import type { Metadata } from "next";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Battle" };

const ROWS = [
  { label: "Front row", slots: [0, 1, 2] },
  { label: "Back row", slots: [3, 4, 5] },
] as const;

export default function BattlePage() {
  return (
    <>
      <PageHeader title="Battle">Words you learn become ceramic tiles that battle on their own.</PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:gap-6">
        <SurfacePlate as="section" padding="md" aria-label="Your squad">
          <h2 className="mb-3 text-sm font-bold text-ink">Your squad</h2>
          <div className="flex flex-col gap-3">
            {ROWS.map((row) => (
              <div key={row.label}>
                <p className="mb-1.5 text-xs font-semibold text-ink-muted">{row.label}</p>
                <div className="grid grid-cols-3 gap-2">
                  {row.slots.map((slot) => (
                    <div
                      key={slot}
                      aria-label={`Empty slot ${slot + 1}`}
                      className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-divider bg-canvas text-divider"
                    >
                      <CustomGlyph name="seed" size={20} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SurfacePlate>

        <SurfacePlate as="aside" tone="elevated" padding="md" className="flex flex-col gap-4 lg:w-72 lg:self-start">
          <div>
            <p className="text-sm font-semibold text-ink-muted">Stage 1-1</p>
            <h2 className="text-xl font-extrabold text-ink">First Step</h2>
            <p className="mt-1 text-[15px] text-ink-muted">Finish Lesson 1-1 to field your first two tiles.</p>
          </div>
          <CeramicButton variant="play" fullWidth disabled>
            <CustomGlyph name="battle" size={20} />
            Battle
          </CeramicButton>
        </SurfacePlate>
      </div>
    </>
  );
}
