import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { ACHIEVEMENTS } from "@/engines/progression/achievements";
import { leagueFor, levelProgress } from "@/engines/progression/levels";
import { dayInZone } from "@/engines/progression/streak";
import type { SessionUser } from "../http";
import { achievementMetrics } from "./achievements";
import { publicUser } from "./game";

export async function getMe(prisma: PrismaClient, user: SessionUser) {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const [progress, earned, mastery, revisionGroups, due, bookmarks, totals, correct, sessions, daily, downloads, metrics] = await Promise.all([
    prisma.chapterProgress.findMany({ where: { userId: user.id } }),
    prisma.userAchievement.findMany({ where: { userId: user.id } }),
    prisma.mastery.findMany({ where: { userId: user.id } }),
    prisma.revisionItem.groupBy({ by: ["status"], where: { userId: user.id }, _count: { _all: true } }),
    prisma.revisionItem.count({ where: { userId: user.id, status: { not: "mastered" }, dueAt: { lte: now } } }),
    prisma.bookmark.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.answerAttempt.count({ where: { userId: user.id } }),
    prisma.answerAttempt.count({ where: { userId: user.id, isCorrect: true } }),
    prisma.gameSession.count({ where: { userId: user.id, completedAt: { not: null } } }),
    prisma.userDailyChallenge.findUnique({ where: { userId_challengeId: { userId: user.id, challengeId: day } } }),
    prisma.offlineDownload.findMany({ where: { userId: user.id } }),
    achievementMetrics(prisma, user.id),
  ]);

  // A streak is only "alive" if the last activity was today or yesterday.
  const today = dayInZone(now, user.timeZone);
  const yesterday = dayInZone(new Date(now.getTime() - 86_400_000), user.timeZone);
  const streakAlive = user.lastActiveDay === today || user.lastActiveDay === yesterday;
  const earnedMap = new Map(earned.map((e) => [e.achievementId, e.earnedAt]));
  const rev = Object.fromEntries(revisionGroups.map((g) => [g.status, g._count._all])) as Record<string, number>;

  return {
    user: { ...publicUser(user), streak: streakAlive ? user.streak : 0, activeToday: user.lastActiveDay === today },
    level: levelProgress(user.xp),
    league: leagueFor(user.xp),
    chapters: progress.map((p) => ({
      chapterId: p.chapterId,
      status: p.status,
      stars: p.stars,
      bestAccuracy: p.bestAccuracy,
      completedRounds: (p.completedRounds as string[]) ?? [],
      updatedAt: p.updatedAt,
    })),
    achievements: ACHIEVEMENTS.map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      icon: a.icon,
      rewardXp: a.rewardXp,
      rewardCoins: a.rewardCoins,
      target: a.target,
      progress: Math.min(a.target, metrics[a.metric]),
      earnedAt: earnedMap.get(a.id) ?? null,
    })),
    mastery: mastery.map((m) => ({ topicId: m.topicId, score: m.masteryScore, correct: m.correctCount, wrong: m.wrongCount, lastReviewedAt: m.lastReviewedAt })),
    revision: { wrong: rev.wrong ?? 0, learning: rev.learning ?? 0, mastered: rev.mastered ?? 0, due },
    bookmarks: bookmarks.map((b) => b.articleId),
    downloads: downloads.map((d) => ({ chapterId: d.chapterId, version: d.contentVersion, at: d.downloadedAt })),
    stats: { answers: totals, correct, accuracy: totals ? Math.round((correct / totals) * 100) : 0, sessions },
    daily: { id: day, completed: !!daily, correct: daily?.correct ?? null },
  };
}
