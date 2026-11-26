import type { Metadata } from "next";
import { CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Roots" };

export default function RootsPage() {
  return (
    <>
      <PageHeader title="Roots">Each root grows a family of related words.</PageHeader>

      <SurfacePlate padding="lg" className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-divider bg-surface-elevated text-learn">
          <CustomGlyph name="roots" size={26} />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-ink">Your Root Garden is empty</h2>
          <p className="text-[15px] text-ink-muted">Finish your first lesson to plant your first root.</p>
        </div>
      </SurfacePlate>
    </>
  );
}
