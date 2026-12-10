// Learning Engine: chapter unlock rules (pure; shared by client and server).
import type { Chapter } from "@/content/types";

export type ChapterState = "locked" | "unlocked" | "completed" | "coming-soon";

export function chapterState(c: Chapter, completed: Set<string>): ChapterState {
  if (completed.has(c.id)) return "completed";
  if (!c.playable) return "coming-soon";
  return c.prerequisites.every((p) => completed.has(p)) ? "unlocked" : "locked";
}
