import type { Metadata } from "next";
import { LearnPath } from "@/components/learn/LearnPath";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <>
      <PageHeader title="Learn">Lessons unlock in order, and every one is free.</PageHeader>
      <LearnPath />
    </>
  );
}
