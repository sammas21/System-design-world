// Game catalogue for the Play tab. Each mode reuses the same concept bank.
export interface GameMode {
  id: string;
  title: string;
  icon: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard" | "Expert";
  phase: number; // roadmap phase that ships it
  href?: string;
}

export const GAME_MODES: GameMode[] = [
  { id: "card-battle", title: "Card Battle", icon: "🃏", description: "Answer four-option cards across all seven rounds of a chapter. Right answers fly to your Correct Stack, misses go to the Wrong Stack.", difficulty: "Easy", phase: 2 },
  { id: "revision", title: "Revision Run", icon: "🩹", description: "Spaced-repetition run over the cards you got wrong, scheduled 10 min → 1 → 3 → 7 days.", difficulty: "Medium", phase: 2, href: "/play/revision" },
  { id: "requirement-detective", title: "Requirement Detective", icon: "🕵️", description: "Sort scenario statements into functional, non-functional, constraints and out-of-scope before the clock runs out.", difficulty: "Easy", phase: 4 },
  { id: "estimation", title: "Estimation Challenge", icon: "🧮", description: "Napkin-math puzzles: derive QPS, storage and bandwidth step by step, scored on order of magnitude.", difficulty: "Medium", phase: 4 },
  { id: "architecture-builder", title: "Architecture Builder", icon: "🏗️", description: "Drag components onto a canvas and wire them up; the simulator stress-tests your design.", difficulty: "Hard", phase: 4 },
  { id: "database-detective", title: "Database Detective", icon: "🗄️", description: "Pick the right store, schema and index for each access pattern.", difficulty: "Medium", phase: 4 },
  { id: "cache-master", title: "Cache Master", icon: "⚡", description: "Choose cache placement, eviction and invalidation while traffic patterns shift.", difficulty: "Medium", phase: 4 },
  { id: "bottleneck-hunt", title: "Bottleneck Hunt", icon: "🐞", description: "Find the hotspot, single point of failure or scaling limit in a live diagram.", difficulty: "Hard", phase: 4 },
  { id: "distributed-arena", title: "Distributed Systems Arena", icon: "🌐", description: "Partitions, leader election and consistency trade-offs under simulated failures.", difficulty: "Expert", phase: 4 },
  { id: "interview-survival", title: "Interview Survival", icon: "🎤", description: "A timed, end-to-end mock interview with scoring on requirements, estimates, design and trade-offs.", difficulty: "Expert", phase: 6 },
];
