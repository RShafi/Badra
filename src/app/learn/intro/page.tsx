import type { Metadata } from "next";
import { IntroFlow } from "@/components/lesson/IntroFlow";

export const metadata: Metadata = { title: "Before Lesson 1" };

/** First-time intro (v0.1.7): the root idea in three short steps, then Lesson 1-1. Full screen (NavShell hides on `/learn/*`). */
export default function IntroPage() {
  return <IntroFlow />;
}
