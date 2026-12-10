// Progression Engine: reward rules. Pure functions; the server applies them
// through the reward ledger so each reward key pays out at most once.

export type AnswerMode = "battle" | "revision" | "daily";

export interface AnswerRewardInput {
  isCorrect: boolean;
  difficulty: number; // 1..3
  mode: AnswerMode;
  /** True if this user has never answered this question correctly before. */
  firstCorrectEver: boolean;
  /** True if the user got it wrong before at least once (a revision success). */
  previouslyWrong: boolean;
}

/**
 * XP for one answer. Wrong answers earn nothing, and repeat-correct answers
 * earn a token amount, so guessing through the same deck is not profitable.
 */
export function answerXp(i: AnswerRewardInput): number {
  if (!i.isCorrect) return 0;
  const base = 10 + 5 * (Math.min(3, Math.max(1, i.difficulty)) - 1); // 10 / 15 / 20
  if (i.firstCorrectEver) return i.previouslyWrong ? Math.round(base * 0.8) : base;
  return i.mode === "revision" ? 4 : 2;
}

/**
 * The idempotency key for an answer reward. First-correct rewards are once per
 * question forever; practice rewards once per question per day.
 */
export function answerRewardKey(questionId: string, firstCorrectEver: boolean, day: string): string {
  return firstCorrectEver ? `q:${questionId}:first` : `q:${questionId}:practice:${day}`;
}

export function starsForAccuracy(accuracyPct: number): 0 | 1 | 2 | 3 {
  if (accuracyPct >= 90) return 3;
  if (accuracyPct >= 70) return 2;
  if (accuracyPct >= 50) return 1;
  return 0;
}

/** Bonus for finishing a chapter run, paid once per star tier reached. */
export function chapterStarReward(stars: number): { xp: number; coins: number } {
  return { xp: stars * 25, coins: stars * 10 };
}

export const DAILY_CHALLENGE_SIZE = 5;
export const DAILY_BONUS = { xp: 30, coins: 15 };
