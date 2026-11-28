import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { VaultArena } from "@/components/vault/VaultArena";

export const metadata: Metadata = { title: "Vaults" };

export default function VaultsPage() {
  return (
    <>
      <PageHeader title="Vaults">Crack sealed Vaults by reading real Arabic words from your hand.</PageHeader>
      <VaultArena />
    </>
  );
}
