import type { Metadata } from "next";
import { Workspace } from "@/components/workspace/Workspace";

export const metadata: Metadata = { title: "Journey" };

/** `/learn` keeps working as a route and shows the same Journey workspace as Home. */
export default function LearnPage() {
  return <Workspace />;
}
