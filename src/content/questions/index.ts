// Question bank. Contains correct answers: import ONLY from server code
// (src/server/*) or tests. The client receives PublicQuestion objects.
import type { PublicQuestion, QuestionDef } from "../types";
import { ESTIMATION_QUESTIONS, FRAMEWORK_QUESTIONS, SCALE_QUESTIONS } from "./w1";
import { CONSISTENT_HASHING_QUESTIONS, RATE_LIMITER_QUESTIONS } from "./w2";

export const QUESTIONS: QuestionDef[] = [
  ...SCALE_QUESTIONS,
  ...ESTIMATION_QUESTIONS,
  ...FRAMEWORK_QUESTIONS,
  ...RATE_LIMITER_QUESTIONS,
  ...CONSISTENT_HASHING_QUESTIONS,
];

const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
export const getQuestion = (id: string) => byId.get(id);
export const questionsOfChapter = (chapterId: string) => QUESTIONS.filter((q) => q.chapterId === chapterId);

export function toPublic(q: QuestionDef): PublicQuestion {
  return {
    id: q.id,
    chapterId: q.chapterId,
    topicId: q.topicId,
    round: q.round,
    difficulty: q.difficulty,
    prompt: q.prompt,
    context: q.context,
    options: q.options.map((o) => ({ id: o.id, text: o.text })),
  };
}
