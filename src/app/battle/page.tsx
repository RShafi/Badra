import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { VaultArena } from "@/components/vault/VaultArena";

export const metadata: Metadata = { title: "Vaults" };

/** `/battle` — Word-Forge Vaults (SPEC §3, §10C). Unlocks at Milestone 1; `/vaults` redirects here. */
export default function BattlePage() {
  return (
    <>
      <PageHeader title="Vaults">Crack sealed Vaults by reading real Arabic words from your hand.</PageHeader>
      <VaultArena />
    </>
  );
}
