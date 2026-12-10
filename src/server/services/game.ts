import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { getChapter, ROUNDS, CHAPTERS, type RoundKey } from "@/content";
import { getQuestion, questionsOfChapter, toPublic, QUESTIONS } from "@/content/questions";
import { chapterState } from "@/engines/learning/unlocks";
import { levelFromXp } from "@/engines/progression/levels";
import { masteryScore } from "@/engines/progression/mastery";
import {
  answerRewardKey,
  answerXp,
  chapterStarReward,
  DAILY_BONUS,
  DAILY_CHALLENGE_SIZE,
  starsForAccuracy,
  type AnswerMode,
} from "@/engines/progression/rewards";
import { dayInZone, nextStreak } from "@/engines/progression/streak";
import { onCorrect, onWrong, type RevisionStatus } from "@/engines/revision/scheduler";
import { HttpError, type SessionUser } from "../http";
import { awardAchievements } from "./achievements";

type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

const roundIndex = (r: RoundKey) => ROUNDS.findIndex((x) => x.key === r);

export async function completedChapterIds(prisma: PrismaClient | Tx, userId: string): Promise<Set<string>> {
  const rows = await prisma.chapterProgress.findMany({ where: { userId, status: "completed" }, select: { chapterId: true } });
  return new Set(rows.map((r) => r.chapterId));
}

export async function startSession(prisma: PrismaClient, user: SessionUser, chapterId: string, round?: RoundKey) {
  const chapter = getChapter(chapterId);
  if (!chapter) throw new HttpError(404, "chapter_not_found");
  const state = chapterState(chapter, await completedChapterIds(prisma, user.id));
  if (state === "locked") throw new HttpError(403, "chapter_locked", "Complete the previous chapter first.");
  if (state === "coming-soon") throw new HttpError(409, "chapter_not_playable");

  let questions = questionsOfChapter(chapterId).sort((a, b) => roundIndex(a.round) - roundIndex(b.round));
  if (round) questions = questions.filter((q) => q.round === round);
  if (!questions.length) throw new HttpError(404, "no_questions");

  const session = await prisma.gameSession.create({ data: { userId: user.id, chapterId, gameType: "card-battle" } });
  return { sessionId: session.id, chapterId, questions: questions.map(toPublic) };
}

export interface AnswerInput {
  clientAttemptId: string;
  questionId: string;
  selected: string;
  mode: AnswerMode;
  sessionId?: string | null;
  answeredAt?: string | null;
  offline?: boolean;
}

function reveal(questionId: string, selected: string) {
  const q = getQuestion(questionId)!;
  const whySelected = q.options.find((o) => o.id === selected)?.why ?? "";
  return {
    questionId,
    selected,
    correct: q.correct,
    isCorrect: selected === q.correct,
    explanation: q.explanation,
    whySelected,
    options: q.options.map((o) => ({ id: o.id, text: o.text, why: o.why })),
    realWorld: q.realWorld,
    articleId: q.articleId ?? null,
  };
}

export async function submitAnswer(prisma: PrismaClient, user: SessionUser, input: AnswerInput) {
  const q = getQuestion(input.questionId);
  if (!q) throw new HttpError(404, "question_not_found");
  if (!q.options.some((o) => o.id === input.selected)) throw new HttpError(400, "invalid_option");

  const existing = await prisma.answerAttempt.findUnique({
    where: { userId_clientAttemptId: { userId: user.id, clientAttemptId: input.clientAttemptId } },
  });
  if (existing) {
    const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    return { ...reveal(q.id, existing.selectedAnswer), xpAwarded: existing.xpAwarded, duplicate: true, achievements: [], user: publicUser(fresh) };
  }

  const now = new Date();
  let attemptedAt = now;
  if (input.answeredAt) {
    const t = Date.parse(input.answeredAt);
    if (!Number.isNaN(t) && t <= now.getTime() && now.getTime() - t < 14 * 86_400_000) attemptedAt = new Date(t);
  }
  const isCorrect = input.selected === q.correct;

  try {
    return await prisma.$transaction(async (tx) => {
      const prior = await tx.answerAttempt.findMany({
        where: { userId: user.id, questionId: q.id },
        select: { isCorrect: true },
      });
      const firstCorrectEver = isCorrect && !prior.some((p) => p.isCorrect);
      const previouslyWrong = prior.some((p) => !p.isCorrect);
      const today = dayInZone(now, user.timeZone);

      // Reward through the ledger: a key can only ever pay once.
      let xp = answerXp({ isCorrect, difficulty: q.difficulty, mode: input.mode, firstCorrectEver, previouslyWrong });
      if (xp > 0) {
        const res = await tx.rewardLedger.createMany({
          data: [{ userId: user.id, rewardKey: answerRewardKey(q.id, firstCorrectEver, today), xp, reason: `answer:${input.mode}` }],
          skipDuplicates: true,
        });
        if (res.count === 0) xp = 0;
      }

      let sessionId: string | null = null;
      if (input.sessionId) {
        const s = await tx.gameSession.findFirst({ where: { id: input.sessionId, userId: user.id } });
        if (s) {
          sessionId = s.id;
          if (!s.completedAt) {
            await tx.gameSession.update({
              where: { id: s.id },
              data: {
                correctCount: { increment: isCorrect ? 1 : 0 },
                wrongCount: { increment: isCorrect ? 0 : 1 },
                xpEarned: { increment: xp },
                score: { increment: isCorrect ? 100 * q.difficulty : 0 },
              },
            });
          }
        }
      }

      await tx.answerAttempt.create({
        data: {
          userId: user.id,
          questionId: q.id,
          gameSessionId: sessionId,
          clientAttemptId: input.clientAttemptId,
          selectedAnswer: input.selected,
          isCorrect,
          mode: input.mode,
          xpAwarded: xp,
          attemptedAt,
          answeredOffline: !!input.offline,
        },
      });

      // Mastery: multiple signals, including delayed recall.
      const m = await tx.mastery.findUnique({ where: { userId_topicId: { userId: user.id, topicId: q.topicId } } });
      const delayed = isCorrect && !!m?.lastReviewedAt && now.getTime() - m.lastReviewedAt.getTime() >= 86_400_000;
      const signals = {
        correct: (m?.correctCount ?? 0) + (isCorrect ? 1 : 0),
        wrong: (m?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
        delayedCorrect: (m?.delayedCorrect ?? 0) + (delayed ? 1 : 0),
      };
      await tx.mastery.upsert({
        where: { userId_topicId: { userId: user.id, topicId: q.topicId } },
        create: { userId: user.id, topicId: q.topicId, correctCount: signals.correct, wrongCount: signals.wrong, delayedCorrect: signals.delayedCorrect, masteryScore: masteryScore(signals), lastReviewedAt: now },
        update: { correctCount: signals.correct, wrongCount: signals.wrong, delayedCorrect: signals.delayedCorrect, masteryScore: masteryScore(signals), lastReviewedAt: now },
      });

      // Revision engine: wrong answers enter the Wrong Stack; correct answers advance it.
      const item = await tx.revisionItem.findUnique({ where: { userId_questionId: { userId: user.id, questionId: q.id } } });
      let revisionStatus: RevisionStatus | null = item ? (item.status as RevisionStatus) : null;
      if (!isCorrect) {
        const next = onWrong(item ? { box: item.box, status: item.status as RevisionStatus, correctStreak: item.correctStreak, wrongCount: item.wrongCount, dueAt: item.dueAt } : null, now);
        await tx.revisionItem.upsert({
          where: { userId_questionId: { userId: user.id, questionId: q.id } },
          create: { userId: user.id, questionId: q.id, ...next, lastSelected: input.selected },
          update: { ...next, lastSelected: input.selected },
        });
        revisionStatus = next.status;
      } else if (item && item.status !== "mastered") {
        const next = onCorrect({ box: item.box, status: item.status as RevisionStatus, correctStreak: item.correctStreak, wrongCount: item.wrongCount, dueAt: item.dueAt }, now);
        await tx.revisionItem.update({ where: { userId_questionId: { userId: user.id, questionId: q.id } }, data: { ...next, lastSelected: input.selected } });
        revisionStatus = next.status;
      }

      // XP, level, streak.
      const fresh = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      const streak = nextStreak(fresh.lastActiveDay, today, fresh.streak);
      const totalXp = fresh.xp + xp;
      await tx.user.update({
        where: { id: user.id },
        data: { xp: totalXp, level: levelFromXp(totalXp), streak, longestStreak: Math.max(fresh.longestStreak, streak), lastActiveDay: today },
      });

      const achievements = await awardAchievements(tx, user.id);
      const after = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      return { ...reveal(q.id, input.selected), xpAwarded: xp, duplicate: false, revisionStatus, achievements, user: publicUser(after) };
    });
  } catch (err) {
    // Concurrent duplicate submission: return the stored result.
    if ((err as { code?: string }).code === "P2002") {
      const again = await prisma.answerAttempt.findUnique({ where: { userId_clientAttemptId: { userId: user.id, clientAttemptId: input.clientAttemptId } } });
      if (again) {
        const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        return { ...reveal(q.id, again.selectedAnswer), xpAwarded: again.xpAwarded, duplicate: true, achievements: [], user: publicUser(fresh) };
      }
    }
    throw err;
  }
}

export async function completeSession(prisma: PrismaClient, user: SessionUser, sessionId: string) {
  const session = await prisma.gameSession.findFirst({ where: { id: sessionId, userId: user.id }, include: { attempts: true } });
  if (!session) throw new HttpError(404, "session_not_found");

  const graded = session.attempts.length;
  const correct = session.attempts.filter((a) => a.isCorrect).length;
  const accuracy = graded ? Math.round((correct / graded) * 100) : 0;
  const totalInChapter = questionsOfChapter(session.chapterId).length;
  // Stars require answering the full deck; partial runs can't earn completion.
  const fullRun = new Set(session.attempts.map((a) => a.questionId)).size >= totalInChapter;
  const stars = fullRun ? starsForAccuracy(accuracy) : 0;

  return prisma.$transaction(async (tx) => {
    if (!session.completedAt) {
      await tx.gameSession.update({ where: { id: session.id }, data: { completedAt: new Date() } });
    }
    const rounds = [...new Set(session.attempts.map((a) => getQuestion(a.questionId)?.round).filter(Boolean))];
    const prev = await tx.chapterProgress.findUnique({ where: { userId_chapterId: { userId: user.id, chapterId: session.chapterId } } });
    const prevRounds = (prev?.completedRounds as string[] | null) ?? [];
    const bestStars = Math.max(prev?.stars ?? 0, stars);
    const completed = bestStars >= 1;
    await tx.chapterProgress.upsert({
      where: { userId_chapterId: { userId: user.id, chapterId: session.chapterId } },
      create: { userId: user.id, chapterId: session.chapterId, stars: bestStars, bestScore: session.score, bestAccuracy: accuracy, completedRounds: rounds as string[], status: completed ? "completed" : "in_progress", completedAt: completed ? new Date() : null },
      update: {
        stars: bestStars,
        bestScore: Math.max(prev?.bestScore ?? 0, session.score),
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
        completedRounds: [...new Set([...prevRounds, ...(rounds as string[])])],
        status: completed || prev?.status === "completed" ? "completed" : "in_progress",
        completedAt: prev?.completedAt ?? (completed ? new Date() : null),
      },
    });

    // Star rewards: each tier pays once per chapter, ever.
    let bonusXp = 0;
    let bonusCoins = 0;
    for (let s = 1; s <= stars; s++) {
      const r = chapterStarReward(1);
      const res = await tx.rewardLedger.createMany({
        data: [{ userId: user.id, rewardKey: `chapter:${session.chapterId}:star:${s}`, xp: r.xp, coins: r.coins, reason: "chapter_star" }],
        skipDuplicates: true,
      });
      if (res.count) {
        bonusXp += r.xp;
        bonusCoins += r.coins;
      }
    }
    if (bonusXp || bonusCoins) {
      const u = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      await tx.user.update({ where: { id: user.id }, data: { xp: u.xp + bonusXp, level: levelFromXp(u.xp + bonusXp), coins: u.coins + bonusCoins } });
    }
    const achievements = await awardAchievements(tx, user.id);
    const after = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
    const unlocked = CHAPTERS.filter((c) => c.prerequisites.includes(session.chapterId) && c.playable).map((c) => c.id);
    return {
      sessionId: session.id,
      chapterId: session.chapterId,
      correct,
      wrong: graded - correct,
      accuracy,
      stars,
      fullRun,
      xpEarned: session.xpEarned + bonusXp,
      bonusXp,
      bonusCoins,
      unlockedChapterIds: completed ? unlocked : [],
      achievements,
      user: publicUser(after),
    };
  });
}

// ───── Daily challenge ─────

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function dailyQuestionIds(day: string): string[] {
  const pool = [...QUESTIONS].sort((a, b) => hashString(`${day}:${a.id}`) - hashString(`${day}:${b.id}`));
  return pool.slice(0, DAILY_CHALLENGE_SIZE).map((q) => q.id);
}

export async function getDaily(prisma: PrismaClient, user: SessionUser) {
  const day = new Date().toISOString().slice(0, 10);
  const ids = dailyQuestionIds(day);
  await prisma.dailyChallenge.upsert({ where: { id: day }, create: { id: day, questionIds: ids, bonusXp: DAILY_BONUS.xp }, update: {} });
  const done = await prisma.userDailyChallenge.findUnique({ where: { userId_challengeId: { userId: user.id, challengeId: day } } });
  return { id: day, completed: !!done, correct: done?.correct ?? null, bonus: DAILY_BONUS, questions: ids.map((id) => toPublic(getQuestion(id)!)) };
}

export async function completeDaily(prisma: PrismaClient, user: SessionUser) {
  const day = new Date().toISOString().slice(0, 10);
  const ids = dailyQuestionIds(day);
  const since = new Date(`${day}T00:00:00Z`);
  const attempts = await prisma.answerAttempt.findMany({
    where: { userId: user.id, mode: "daily", questionId: { in: ids }, attemptedAt: { gte: since } },
    orderBy: { attemptedAt: "asc" },
  });
  const firstPerQ = new Map<string, boolean>();
  for (const a of attempts) if (!firstPerQ.has(a.questionId)) firstPerQ.set(a.questionId, a.isCorrect);
  if (firstPerQ.size < ids.length) throw new HttpError(409, "daily_incomplete", "Answer all daily questions first.");
  const correct = [...firstPerQ.values()].filter(Boolean).length;

  return prisma.$transaction(async (tx) => {
    const created = await tx.userDailyChallenge.createMany({ data: [{ userId: user.id, challengeId: day, correct }], skipDuplicates: true });
    let bonus = { xp: 0, coins: 0 };
    if (created.count) {
      const xp = Math.round((DAILY_BONUS.xp * correct) / ids.length);
      const res = await tx.rewardLedger.createMany({ data: [{ userId: user.id, rewardKey: `daily:${day}`, xp, coins: DAILY_BONUS.coins, reason: "daily" }], skipDuplicates: true });
      if (res.count) {
        const u = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
        await tx.user.update({ where: { id: user.id }, data: { xp: u.xp + xp, level: levelFromXp(u.xp + xp), coins: u.coins + DAILY_BONUS.coins } });
        bonus = { xp, coins: DAILY_BONUS.coins };
      }
    }
    const achievements = await awardAchievements(tx, user.id);
    const after = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
    return { day, correct, total: ids.length, bonus, achievements, user: publicUser(after) };
  });
}

export function publicUser(u: { id: string; username: string; displayName: string; isGuest: boolean; xp: number; level: number; coins: number; streak: number; longestStreak: number; lastActiveDay: string | null }) {
  return {
    id: u.id,
    username: u.isGuest ? null : u.username,
    displayName: u.displayName,
    isGuest: u.isGuest,
    xp: u.xp,
    level: u.level,
    coins: u.coins,
    streak: u.streak,
    longestStreak: u.longestStreak,
    lastActiveDay: u.lastActiveDay,
  };
}
