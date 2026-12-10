// Content Engine: public, answer-free content. Safe to import from client code.
import { CHAPTERS, WORLDS } from "./curriculum";
import { consistentHashing } from "./articles/consistent-hashing";
import { interviewFramework } from "./articles/interview-framework";
import { napkinMath } from "./articles/napkin-math";
import { rateLimiting } from "./articles/rate-limiting";
import { scalingJourney } from "./articles/scaling-journey";
import type { Article, Chapter, World } from "./types";

export * from "./types";
export { WORLDS, CHAPTERS };

export const ARTICLES: Article[] = [scalingJourney, napkinMath, interviewFramework, rateLimiting, consistentHashing];

const chapterById = new Map(CHAPTERS.map((c) => [c.id, c]));
const worldById = new Map(WORLDS.map((w) => [w.id, w]));
const articleById = new Map(ARTICLES.map((a) => [a.id, a]));

export const getChapter = (id: string): Chapter | undefined => chapterById.get(id);
export const getWorld = (id: string): World | undefined => worldById.get(id);
export const getArticle = (id: string): Article | undefined => articleById.get(id);
export const chaptersOfWorld = (worldId: string): Chapter[] =>
  CHAPTERS.filter((c) => c.worldId === worldId).sort((a, b) => a.sequence - b.sequence);

/** Linear order of chapters through the whole curriculum. */
export const CHAPTER_ORDER: Chapter[] = [...WORLDS]
  .sort((a, b) => a.sequence - b.sequence)
  .flatMap((w) => chaptersOfWorld(w.id));

export const ALL_TOPICS = CHAPTERS.flatMap((c) => c.topics.map((t) => ({ ...t, chapterId: c.id })));
export const getTopic = (id: string) => ALL_TOPICS.find((t) => t.id === id);

export function articlesOfChapter(chapterId: string): Article[] {
  return ARTICLES.filter((a) => a.chapterId === chapterId);
}

export function bookRefLabel(c: Chapter): string | undefined {
  return c.book ? `SDI Vol. ${c.book.volume}, Ch. ${c.book.chapter}` : undefined;
}
