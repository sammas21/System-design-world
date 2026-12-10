// Game Engine: Card Battle state machine. Pure reducer so it can be unit-tested
// and driven by a Zustand store on the client.
import type { PublicQuestion } from "@/content/types";

export type CardOutcome = "correct" | "wrong" | "pending";

export interface AnswerReveal {
  isCorrect: boolean;
  correct: string;
  selected: string;
  explanation: string;
  whySelected: string;
  xpAwarded: number;
}

export interface StackCard {
  question: PublicQuestion;
  outcome: CardOutcome;
  selected: string;
  reveal?: AnswerReveal;
}

export type Phase = "answering" | "submitting" | "revealed" | "finished";

export interface BattleState {
  queue: PublicQuestion[];
  index: number;
  phase: Phase;
  selected: string | null;
  reveal: AnswerReveal | null;
  correctStack: StackCard[];
  wrongStack: StackCard[];
  pendingStack: StackCard[];
  xp: number;
  streakInRun: number;
  bestStreakInRun: number;
}

export type BattleAction =
  | { type: "select"; optionId: string }
  | { type: "revealed"; reveal: AnswerReveal }
  | { type: "savedOffline" }
  | { type: "failed" }
  | { type: "next" };

export function initialBattle(queue: PublicQuestion[]): BattleState {
  return {
    queue,
    index: 0,
    phase: queue.length ? "answering" : "finished",
    selected: null,
    reveal: null,
    correctStack: [],
    wrongStack: [],
    pendingStack: [],
    xp: 0,
    streakInRun: 0,
    bestStreakInRun: 0,
  };
}

export function battleReducer(s: BattleState, a: BattleAction): BattleState {
  const q = s.queue[s.index];
  switch (a.type) {
    case "select":
      if (s.phase !== "answering" || !q) return s;
      return { ...s, phase: "submitting", selected: a.optionId };
    case "failed":
      return s.phase === "submitting" ? { ...s, phase: "answering", selected: null } : s;
    case "revealed": {
      if (s.phase !== "submitting" || !q) return s;
      const card: StackCard = { question: q, outcome: a.reveal.isCorrect ? "correct" : "wrong", selected: a.reveal.selected, reveal: a.reveal };
      const streak = a.reveal.isCorrect ? s.streakInRun + 1 : 0;
      return {
        ...s,
        phase: "revealed",
        reveal: a.reveal,
        xp: s.xp + a.reveal.xpAwarded,
        correctStack: a.reveal.isCorrect ? [...s.correctStack, card] : s.correctStack,
        wrongStack: a.reveal.isCorrect ? s.wrongStack : [...s.wrongStack, card],
        streakInRun: streak,
        bestStreakInRun: Math.max(s.bestStreakInRun, streak),
      };
    }
    case "savedOffline": {
      if (s.phase !== "submitting" || !q) return s;
      const card: StackCard = { question: q, outcome: "pending", selected: s.selected ?? "" };
      return { ...s, phase: "revealed", reveal: null, pendingStack: [...s.pendingStack, card] };
    }
    case "next": {
      if (s.phase !== "revealed") return s;
      const index = s.index + 1;
      return { ...s, index, phase: index >= s.queue.length ? "finished" : "answering", selected: null, reveal: null };
    }
  }
}

export function accuracy(s: BattleState): number {
  const graded = s.correctStack.length + s.wrongStack.length;
  return graded ? Math.round((s.correctStack.length / graded) * 100) : 0;
}
