import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { ACHIEVEMENTS, newlyUnlocked, type AchievementMetrics } from "@/engines/progression/achievements";
import { levelFromXp } from "@/engines/progression/levels";

type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

export async function achievementMetrics(tx: Tx | PrismaClient, userId: string): Promise<AchievementMetrics> {
  const [correctAnswers, chaptersCompleted, threeStarChapters, user, revisionsCleared, dailyChallenges] = await Promise.all([
    tx.answerAttempt.count({ where: { userId, isCorrect: true } }),
    tx.chapterProgress.count({ where: { userId, status: "completed" } }),
    tx.chapterProgress.count({ where: { userId, stars: 3 } }),
    tx.user.findUniqueOrThrow({ where: { id: userId }, select: { streak: true } }),
    tx.revisionItem.count({ where: { userId, status: { in: ["learning", "mastered"] } } }),
    tx.userDailyChallenge.count({ where: { userId } }),
  ]);
  return { correctAnswers, chaptersCompleted, threeStarChapters, streak: user.streak, revisionsCleared, dailyChallenges };
}

/** Grants any achievements the user now qualifies for. Idempotent. */
export async function awardAchievements(tx: Tx, userId: string) {
  const owned = new Set((await tx.userAchievement.findMany({ where: { userId }, select: { achievementId: true } })).map((a) => a.achievementId));
  if (owned.size === ACHIEVEMENTS.length) return [];
  const fresh = newlyUnlocked(await achievementMetrics(tx, userId), owned);
  const granted = [];
  for (const a of fresh) {
    const res = await tx.userAchievement.createMany({ data: [{ userId, achievementId: a.id }], skipDuplicates: true });
    if (!res.count) continue;
    const led = await tx.rewardLedger.createMany({
      data: [{ userId, rewardKey: `achievement:${a.id}`, xp: a.rewardXp, coins: a.rewardCoins, reason: "achievement" }],
      skipDuplicates: true,
    });
    if (led.count) {
      const u = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      await tx.user.update({ where: { id: userId }, data: { xp: u.xp + a.rewardXp, level: levelFromXp(u.xp + a.rewardXp), coins: u.coins + a.rewardCoins } });
    }
    granted.push({ id: a.id, title: a.title, icon: a.icon, rewardXp: a.rewardXp, rewardCoins: a.rewardCoins });
  }
  return granted;
}
