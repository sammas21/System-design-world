"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type { PublicQuestion } from "@/content";
import { api } from "@/client/api";
import { useUi } from "@/client/stores";
import { accuracy, type BattleState } from "@/engines/game/card-battle";
import { ButtonLink, Skeleton } from "@/components/ui/primitives";
import { CardBattle } from "./CardBattle";
import { Results, type ResultsData } from "./Results";

interface Daily { id: string; completed: boolean; correct: number | null; bonus: { xp: number; coins: number }; questions: PublicQuestion[] }

export function DailyRunner() {
  const { data, isLoading, error } = useQuery({ queryKey: ["daily"], queryFn: () => api<Daily>("/api/daily") });
  const [results, setResults] = useState<ResultsData | null>(null);
  const [started, setStarted] = useState(false);
  const qc = useQueryClient();
  const toast = useUi((s) => s.toast);

  const onFinished = useCallback(
    async (s: BattleState) => {
      const base: ResultsData = { correct: s.correctStack.length, wrong: s.wrongStack.length, pending: s.pendingStack.length, accuracy: accuracy(s), stars: 0, xpEarned: s.xp, bestStreak: s.bestStreakInRun };
      try {
        const r = await api<{ correct: number; total: number; bonus: { xp: number; coins: number }; achievements: { title: string; icon: string; rewardXp: number }[] }>("/api/daily/complete", { method: "POST" });
        r.achievements.forEach((a) => toast({ icon: a.icon, title: `Achievement: ${a.title}`, body: `+${a.rewardXp} XP` }));
        setResults({ ...base, stars: r.correct >= 5 ? 3 : r.correct >= 4 ? 2 : r.correct >= 3 ? 1 : 0, xpEarned: base.xpEarned + r.bonus.xp, bonusCoins: r.bonus.coins });
      } catch {
        setResults({ ...base, offline: base.pending > 0 });
      }
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["daily"] });
    },
    [qc, toast],
  );

  if (results) return <Results data={results} title="Daily Challenge" primaryHref="/" primaryLabel="Back home" />;
  if (isLoading) return <div className="pt-safe py-6"><Skeleton className="h-96" /></div>;
  if (error || !data)
    return (
      <div className="pt-safe flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-4xl">📡</p>
        <p className="text-sm text-muted">The daily challenge needs a connection to load.</p>
        <ButtonLink href="/" variant="secondary">Home</ButtonLink>
      </div>
    );

  if (!started)
    return (
      <div className="pt-safe flex min-h-[90dvh] flex-col justify-center text-center">
        <p className="text-6xl">📅</p>
        <h1 className="mt-4 text-3xl font-black">Daily Challenge</h1>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted">Five cards drawn from across the curriculum. Same deck for every player today.</p>
        {data.completed ? (
          <p className="mt-4 text-sm font-semibold text-success">Done for today: {data.correct}/5 correct. You can replay for practice (no bonus).</p>
        ) : (
          <p className="mt-4 text-sm font-semibold text-gold">Bonus: up to +{data.bonus.xp} XP and +{data.bonus.coins} coins</p>
        )}
        <button onClick={() => setStarted(true)} className="tap mx-auto mt-8 w-full max-w-xs rounded-2xl gradient-primary px-5 py-3.5 font-bold text-white">
          {data.completed ? "Practice again" : "Start"}
        </button>
        <ButtonLink href="/" variant="ghost" className="mx-auto mt-2">Not now</ButtonLink>
      </div>
    );

  return <CardBattle title="Daily Challenge" backHref="/" questions={data.questions} sessionId={null} mode="daily" onFinished={onFinished} />;
}
