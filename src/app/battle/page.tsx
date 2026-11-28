import type { Metadata } from "next";
import { BattleArena } from "@/components/battle/BattleArena";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Battle" };

export default function BattlePage() {
  return (
    <>
      <PageHeader title="Battle">Words you learn become ceramic tiles that battle on their own.</PageHeader>
      <BattleArena />
    </>
  );
}
