import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";

/** Home tile before Milestone 1: the word game is one tap away (Practice Vault, nothing saved). */
export function PracticeVaultCard() {
  return (
    <SurfacePlate as="section" padding="md" aria-label="Practice Vault" className="flex flex-col gap-3" data-qa="practice-card">
      <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <CustomGlyph name="vault" size={18} className="text-play" />
        Practice Vault
      </h2>
      <p className="text-sm text-ink-muted">Try the word game now with 5 starter words. Read the Arabic, match the Lock, chain tiles that share a root.</p>
      <CeramicButton href="/battle" variant="play" size="md" fullWidth data-qa="practice-open">
        Play a Practice Vault
      </CeramicButton>
    </SurfacePlate>
  );
}
