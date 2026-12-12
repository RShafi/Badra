import type { Metadata } from "next";
import { Atlas } from "@/components/atlas/Atlas";

export const metadata: Metadata = { title: "Atlas" };

export default function AtlasPage() {
  return <Atlas />;
}
