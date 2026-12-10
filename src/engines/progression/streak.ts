// Progression Engine: daily streaks, computed on the player's local calendar day.

export function dayInZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Returns the streak after activity on `today`. */
export function nextStreak(lastActiveDay: string | null, today: string, current: number): number {
  if (!lastActiveDay) return 1;
  const gap = daysBetween(lastActiveDay, today);
  if (gap <= 0) return Math.max(1, current); // same day (or clock skew)
  if (gap === 1) return current + 1;
  return 1;
}
