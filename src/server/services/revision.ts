import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { getArticle, getChapter, getTopic } from "@/content";
import { getQuestion, toPublic } from "@/content/questions";
import { HttpError, type SessionUser } from "../http";

export async function listRevision(prisma: PrismaClient, user: SessionUser) {
  const items = await prisma.revisionItem.findMany({ where: { userId: user.id }, orderBy: [{ dueAt: "asc" }] });
  const now = Date.now();
  return items
    .map((i) => {
      const q = getQuestion(i.questionId);
      if (!q) return null;
      return {
        questionId: i.questionId,
        status: i.status,
        box: i.box,
        dueAt: i.dueAt,
        due: i.status !== "mastered" && i.dueAt.getTime() <= now,
        wrongCount: i.wrongCount,
        lastSelected: i.lastSelected,
        prompt: q.prompt,
        question: toPublic(q),
        chapterId: q.chapterId,
        chapterTitle: getChapter(q.chapterId)?.title ?? "",
        topicTitle: getTopic(q.topicId)?.title ?? "",
      };
    })
    .filter(Boolean);
}

/**
 * Full explanation for a card. Only available once the player has attempted
 * the question, so the endpoint can't be used to fetch answers in advance.
 */
export async function revisionDetail(prisma: PrismaClient, user: SessionUser, questionId: string) {
  const q = getQuestion(questionId);
  if (!q) throw new HttpError(404, "question_not_found");
  const attempts = await prisma.answerAttempt.findMany({ where: { userId: user.id, questionId }, orderBy: { attemptedAt: "desc" }, take: 20 });
  if (!attempts.length) throw new HttpError(403, "not_attempted");
  const item = await prisma.revisionItem.findUnique({ where: { userId_questionId: { userId: user.id, questionId } } });
  const lastWrong = attempts.find((a) => !a.isCorrect);
  const selected = item?.lastSelected ?? lastWrong?.selectedAnswer ?? attempts[0].selectedAnswer;
  const article = q.articleId ? getArticle(q.articleId) : undefined;
  return {
    question: toPublic(q),
    selected,
    wrongSelected: lastWrong?.selectedAnswer ?? null,
    correct: q.correct,
    explanation: q.explanation,
    options: q.options.map((o) => ({ id: o.id, text: o.text, why: o.why })),
    realWorld: q.realWorld,
    sources: q.sources,
    article: article ? { id: article.id, title: article.title, readMinutes: article.readMinutes } : null,
    chapterTitle: getChapter(q.chapterId)?.title ?? "",
    topicTitle: getTopic(q.topicId)?.title ?? "",
    status: item?.status ?? (attempts[0].isCorrect ? "correct" : "wrong"),
    box: item?.box ?? 0,
    dueAt: item?.dueAt ?? null,
    history: attempts.map((a) => ({ selected: a.selectedAnswer, isCorrect: a.isCorrect, at: a.attemptedAt, mode: a.mode })),
  };
}
