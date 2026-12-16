import type { Metadata } from "next";
import { Suspense } from "react";
import { RootCodex } from "@/components/roots/RootCodex";

export const metadata: Metadata = { title: "Root Codex" };

export default function RootsPage() {
  return (
    // `?root=` is read on the client, so the Codex streams in under this boundary.
    <Suspense fallback={<div className="min-h-96 rounded-2xl border border-divider bg-surface-elevated edge-light" aria-busy="true" />}>
      <RootCodex />
    </Suspense>
  );
}
