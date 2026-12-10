// Progression Engine: levels. Level L starts at 50·L·(L−1) total XP
// (L2 = 100, L3 = 300, L4 = 600, L5 = 1000 …), so each level needs 100 XP more than the last.

export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelFromXp(xp: number): number {
  // Solve 50·L·(L−1) <= xp for the largest integer L.
  const l = Math.floor((1 + Math.sqrt(1 + (4 * Math.max(0, xp)) / 50)) / 2);
  return Math.max(1, l);
}

export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: xp - start, needed: next - start, pct: Math.round(((xp - start) / (next - start)) * 100) };
}

export const LEAGUES = [
  { min: 0, name: "Bronze" },
  { min: 500, name: "Silver" },
  { min: 1500, name: "Gold" },
  { min: 4000, name: "Platinum" },
  { min: 9000, name: "Diamond" },
] as const;

export function leagueFor(xp: number): string {
  return [...LEAGUES].reverse().find((l) => xp >= l.min)!.name;
}
