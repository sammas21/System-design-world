"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useRevisionList } from "@/client/queries";
import { accuracy, type BattleState } from "@/engines/game/card-battle";
import { CardBattle } from "@/components/battle/CardBattle";
import { Results, type ResultsData } from "@/components/battle/Results";
import { ButtonLink, Skeleton } from "@/components/ui/primitives";

export function RevisionRunner() {
  const { data, isLoading } = useRevisionList();
  const [results, setResults] = useState<ResultsData | null>(null);
  const qc = useQueryClient();
  // Freeze the deck when the run starts so answering doesn't reshuffle it.
  const deck = useMemo(() => {
    const items = data ?? [];
    const due = items.filter((i) => i.due);
    const pool = due.length ? due : items.filter((i) => i.status !== "mastered");
    return pool.slice(0, 10).map((i) => i.question);
  }, [data]);

  const onFinished = useCallback(
    (s: BattleState) => {
      setResults({ correct: s.correctStack.length, wrong: s.wrongStack.length, pending: s.pendingStack.length, accuracy: accuracy(s), stars: 0, xpEarned: s.xp, bestStreak: s.bestStreakInRun, fullRun: true });
      qc.invalidateQueries({ queryKey: ["revision"] });
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    [qc],
  );

  if (results) return <Results data={results} title="Revision Run" primaryHref="/revision" primaryLabel="Back to Wrong Stack" />;
  if (isLoading) return <div className="pt-safe py-6"><Skeleton className="h-96" /></div>;
  if (!deck.length)
    return (
      <div className="pt-safe flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-5xl">🧹</p>
        <p className="font-bold">Nothing to revise</p>
        <p className="max-w-xs text-sm text-muted">Your Wrong Stack is empty. Play a chapter and come back for spaced reviews.</p>
        <ButtonLink href="/worlds">Go to worlds</ButtonLink>
      </div>
    );
  return <CardBattle title="Revision Run" backHref="/revision" questions={deck} sessionId={null} mode="revision" onFinished={onFinished} />;
}
