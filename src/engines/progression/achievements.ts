// Progression Engine: achievement catalogue and the rules that unlock them.

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardXp: number;
  rewardCoins: number;
  /** Progress target used for the progress bar on the profile. */
  target: number;
  metric: keyof AchievementMetrics;
}

export interface AchievementMetrics {
  correctAnswers: number;
  chaptersCompleted: number;
  threeStarChapters: number;
  streak: number;
  revisionsCleared: number;
  dailyChallenges: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-blood", title: "First Request Served", description: "Answer your first question correctly", icon: "⚡", rewardXp: 10, rewardCoins: 5, target: 1, metric: "correctAnswers" },
  { id: "fifty-correct", title: "Throughput", description: "Answer 50 questions correctly", icon: "🚀", rewardXp: 50, rewardCoins: 25, target: 50, metric: "correctAnswers" },
  { id: "chapter-one", title: "Hello, Production", description: "Complete your first chapter", icon: "🏁", rewardXp: 25, rewardCoins: 10, target: 1, metric: "chaptersCompleted" },
  { id: "world-one", title: "Foundations Laid", description: "Complete 3 chapters", icon: "🧱", rewardXp: 75, rewardCoins: 40, target: 3, metric: "chaptersCompleted" },
  { id: "three-stars", title: "Five Nines", description: "Earn 3 stars on a chapter", icon: "⭐", rewardXp: 30, rewardCoins: 15, target: 1, metric: "threeStarChapters" },
  { id: "streak-3", title: "Warm Cache", description: "Keep a 3-day streak", icon: "🔥", rewardXp: 20, rewardCoins: 10, target: 3, metric: "streak" },
  { id: "streak-7", title: "Always On", description: "Keep a 7-day streak", icon: "🛰️", rewardXp: 60, rewardCoins: 30, target: 7, metric: "streak" },
  { id: "revision-5", title: "Post-Mortem Pro", description: "Fix 5 cards from your Wrong Stack", icon: "🩹", rewardXp: 40, rewardCoins: 20, target: 5, metric: "revisionsCleared" },
  { id: "daily-1", title: "Daily Standup", description: "Finish a Daily Challenge", icon: "📅", rewardXp: 15, rewardCoins: 10, target: 1, metric: "dailyChallenges" },
];

export function newlyUnlocked(metrics: AchievementMetrics, owned: Set<string>): AchievementDef[] {
  return ACHIEVEMENTS.filter((a) => !owned.has(a.id) && metrics[a.metric] >= a.target);
}
