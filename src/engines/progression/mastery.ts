// Progression Engine: mastery. A topic is never mastered from one lucky answer:
// the score blends accuracy weighted by evidence, delayed (spaced) recall and
// application exercises (architecture challenges, Phase 4).

export interface MasterySignals {
  correct: number;
  wrong: number;
  delayedCorrect: number; // correct answers given >= 1 day after the previous attempt
  applicationScore?: number; // 0..1 from mini-games / architecture challenges
}

export function masteryScore(s: MasterySignals): number {
  const attempts = s.correct + s.wrong;
  if (attempts === 0) return 0;
  const accuracy = s.correct / attempts;
  const evidence = Math.min(1, attempts / 6); // need ~6 attempts for full weight
  const recall = Math.min(1, s.delayedCorrect / 2); // two spaced recalls
  const application = Math.min(1, Math.max(0, s.applicationScore ?? 0));
  const score = 100 * (0.5 * accuracy * evidence + 0.3 * recall * accuracy + 0.2 * application);
  return Math.round(score * 10) / 10;
}

export function masteryLabel(score: number): "New" | "Learning" | "Practised" | "Strong" | "Mastered" {
  if (score >= 85) return "Mastered";
  if (score >= 65) return "Strong";
  if (score >= 40) return "Practised";
  if (score > 0) return "Learning";
  return "New";
}
