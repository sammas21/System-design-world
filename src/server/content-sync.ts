import "server-only";
import { createHash } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { ARTICLES, CHAPTERS, WORLDS, bookRefLabel } from "@/content";
import { QUESTIONS } from "@/content/questions";
import { ACHIEVEMENTS } from "@/engines/progression/achievements";
import { log } from "./log";

export const CONTENT_VERSION = createHash("sha256")
  .update(JSON.stringify({ WORLDS, CHAPTERS, ARTICLES, QUESTIONS, ACHIEVEMENTS }))
  .digest("hex")
  .slice(0, 16);

// Mirrors the typed content modules into relational tables so attempts,
// mastery and progress have real foreign keys. Runs only when content changes.
export async function syncContent(prisma: PrismaClient): Promise<void> {
  const meta = await prisma.appMeta.findUnique({ where: { key: "content_version" } });
  if (meta?.value === CONTENT_VERSION) return;

  for (const w of WORLDS) {
    const data = { title: w.title, description: w.description, sequence: w.sequence };
    await prisma.world.upsert({ where: { id: w.id }, create: { id: w.id, ...data }, update: data });
  }
  for (const c of CHAPTERS) {
    const data = {
      worldId: c.worldId,
      title: c.title,
      sequence: c.sequence,
      difficulty: c.difficulty,
      isPlayable: c.playable,
      bookReference: bookRefLabel(c) ?? null,
    };
    await prisma.chapter.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
  }
  await prisma.chapterPrerequisite.deleteMany({});
  await prisma.chapterPrerequisite.createMany({
    data: CHAPTERS.flatMap((c) => c.prerequisites.map((p) => ({ chapterId: c.id, prerequisiteId: p }))),
    skipDuplicates: true,
  });
  for (const c of CHAPTERS) {
    for (const t of c.topics) {
      const data = { chapterId: c.id, title: t.title, description: t.description };
      await prisma.topic.upsert({ where: { id: t.id }, create: { id: t.id, ...data }, update: data });
    }
  }
  for (const a of ARTICLES) {
    const data = {
      topicId: a.topicId,
      title: a.title,
      content: a.sections as object,
      estimatedReadTime: a.readMinutes,
      references: a.references as object,
    };
    await prisma.article.upsert({ where: { id: a.id }, create: { id: a.id, ...data }, update: data });
  }
  for (const q of QUESTIONS) {
    const data = {
      topicId: q.topicId,
      round: q.round,
      question: q.prompt,
      options: q.options as object,
      correctAnswer: q.correct,
      explanation: q.explanation,
      difficulty: q.difficulty,
      sourceReferences: q.sources as object,
    };
    await prisma.question.upsert({ where: { id: q.id }, create: { id: q.id, ...data }, update: data });
  }
  for (const a of ACHIEVEMENTS) {
    const data = { title: a.title, description: a.description, icon: a.icon, rewardXp: a.rewardXp, rewardCoins: a.rewardCoins };
    await prisma.achievement.upsert({ where: { id: a.id }, create: { id: a.id, ...data }, update: data });
  }
  await prisma.appMeta.upsert({
    where: { key: "content_version" },
    create: { key: "content_version", value: CONTENT_VERSION },
    update: { value: CONTENT_VERSION },
  });
  log.info("content.synced", { version: CONTENT_VERSION, questions: QUESTIONS.length });
}
