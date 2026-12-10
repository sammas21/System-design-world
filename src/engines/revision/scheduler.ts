// Revision Engine: a Leitner-box spaced-repetition schedule for wrong cards.
// Wrong answer → box 0, due again in 10 minutes. Each correct revision moves the
// card up a box and pushes the next review further out. A card counts as
// mastered only after reaching box 3 (i.e. it was recalled correctly after at
// least a multi-day gap), never after a single correct retry.

export const BOX_INTERVALS_MS = [
  10 * 60_000, // box 0: 10 minutes
  1 * 86_400_000, // box 1: 1 day
  3 * 86_400_000, // box 2: 3 days
  7 * 86_400_000, // box 3: 7 days
  14 * 86_400_000, // box 4: 14 days
  30 * 86_400_000, // box 5: 30 days
];

export const MASTERED_BOX = 3;

export type RevisionStatus = "wrong" | "learning" | "mastered";

export interface RevisionState {
  box: number;
  status: RevisionStatus;
  correctStreak: number;
  wrongCount: number;
  dueAt: Date;
}

export function onWrong(prev: RevisionState | null, now: Date): RevisionState {
  return {
    box: 0,
    status: "wrong",
    correctStreak: 0,
    wrongCount: (prev?.wrongCount ?? 0) + 1,
    dueAt: new Date(now.getTime() + BOX_INTERVALS_MS[0]),
  };
}

export function onCorrect(prev: RevisionState, now: Date): RevisionState {
  // Answering before the card is due still counts, but only advances one box
  // if it is actually due; early cramming does not skip the spacing.
  const due = now.getTime() >= prev.dueAt.getTime();
  const box = due ? Math.min(prev.box + 1, BOX_INTERVALS_MS.length - 1) : prev.box;
  const status: RevisionStatus = box >= MASTERED_BOX ? "mastered" : "learning";
  return {
    box,
    status,
    correctStreak: prev.correctStreak + 1,
    wrongCount: prev.wrongCount,
    dueAt: new Date(now.getTime() + BOX_INTERVALS_MS[box]),
  };
}

export function isDue(state: Pick<RevisionState, "dueAt" | "status">, now: Date): boolean {
  return state.status !== "mastered" && state.dueAt.getTime() <= now.getTime();
}
