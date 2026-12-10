"use client";
import { CHAPTER_ORDER, type Chapter } from "@/content";
import { chapterState, type ChapterState } from "@/engines/learning/unlocks";
import type { Me } from "./queries";

export function completedSet(me?: Me): Set<string> {
  return new Set((me?.chapters ?? []).filter((c) => c.status === "completed").map((c) => c.chapterId));
}

export function stateOf(c: Chapter, me?: Me): ChapterState {
  return chapterState(c, completedSet(me));
}

/** The next chapter to play: first unlocked-but-incomplete in curriculum order. */
export function nextChapter(me?: Me): Chapter {
  const done = completedSet(me);
  return CHAPTER_ORDER.find((c) => chapterState(c, done) === "unlocked") ?? CHAPTER_ORDER.filter((c) => c.playable).at(-1)!;
}

export function chapterProgressOf(me: Me | undefined, chapterId: string) {
  return me?.chapters.find((c) => c.chapterId === chapterId);
}

export const PLAYABLE = CHAPTER_ORDER.filter((c) => c.playable);
