import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { RootGarden } from "@/components/roots/RootGarden";

export const metadata: Metadata = { title: "Roots" };

export default function RootsPage() {
  return (
    <>
      <PageHeader title="Roots">Each root grows a family of related words.</PageHeader>
      <RootGarden />
    </>
  );
}
