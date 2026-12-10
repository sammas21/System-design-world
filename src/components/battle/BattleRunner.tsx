"use client";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getChapter, ROUNDS, type PublicQuestion, type RoundKey } from "@/content";
import { api, ApiError, isOfflineError } from "@/client/api";
import { idb } from "@/client/offline-db";
import type { PublicUser } from "@/client/queries";
import { useUi } from "@/client/stores";
import { accuracy, type BattleState } from "@/engines/game/card-battle";
import { ButtonLink, Skeleton } from "@/components/ui/primitives";
import { CardBattle } from "./CardBattle";
import { Results, type ResultsData } from "./Results";

type Load =
  | { kind: "loading" }
  | { kind: "error"; message: string; locked?: boolean }
  | { kind: "ready"; questions: PublicQuestion[]; sessionId: string | null; offline: boolean }
  | { kind: "results"; data: ResultsData };

interface CompleteResponse {
  correct: number;
  wrong: number;
  accuracy: number;
  stars: number;
  fullRun: boolean;
  xpEarned: number;
  bonusCoins: number;
  unlockedChapterIds: string[];
  achievements: { id: string; title: string; icon: string; rewardXp: number; rewardCoins: number }[];
  user: PublicUser;
}

export function BattleRunner({ chapterId }: { chapterId: string }) {
  const chapter = getChapter(chapterId)!;
  const params = useSearchParams();
  const round = params.get("round") as RoundKey | null;
  const roundTitle = round ? ROUNDS.find((r) => r.key === round)?.title : undefined;
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [runKey, setRunKey] = useState(0);
  const qc = useQueryClient();
  const toast = useUi((s) => s.toast);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoad({ kind: "loading" });
      try {
        const r = await api<{ sessionId: string; questions: PublicQuestion[] }>("/api/sessions", { method: "POST", json: { chapterId, round: round ?? undefined } });
        if (!round) {
          const prev = await idb().chapters.get(chapterId);
          await idb().chapters.put({ chapterId, questions: r.questions, version: prev?.version ?? null, downloaded: prev?.downloaded ?? false, savedAt: Date.now() });
        }
        if (!cancelled) setLoad({ kind: "ready", questions: r.questions, sessionId: r.sessionId, offline: false });
      } catch (e) {
        if (e instanceof ApiError && e.code === "chapter_locked") return !cancelled && setLoad({ kind: "error", message: "This chapter is still locked. Finish the previous one first.", locked: true });
        if (isOfflineError(e)) {
          const cached = await idb().chapters.get(chapterId);
          if (cached?.questions.length) {
            const qs = round ? cached.questions.filter((q) => q.round === round) : cached.questions;
            if (!cancelled) setLoad({ kind: "ready", questions: qs, sessionId: null, offline: true });
            return;
          }
          if (!cancelled) setLoad({ kind: "error", message: "You're offline and this chapter isn't downloaded yet. Download chapters from their overview page to play offline." });
          return;
        }
        if (!cancelled) setLoad({ kind: "error", message: (e as Error).message });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chapterId, round, runKey]);

  const onFinished = useCallback(
    async (s: BattleState) => {
      const local: ResultsData = {
        correct: s.correctStack.length,
        wrong: s.wrongStack.length,
        pending: s.pendingStack.length,
        accuracy: accuracy(s),
        stars: 0,
        xpEarned: s.xp,
        bestStreak: s.bestStreakInRun,
        offline: s.correctStack.length + s.wrongStack.length === 0,
      };
      const sessionId = load.kind === "ready" ? load.sessionId : null;
      if (sessionId && navigator.onLine) {
        try {
          const r = await api<CompleteResponse>(`/api/sessions/${sessionId}/complete`, { method: "POST" });
          r.achievements.forEach((a) => toast({ icon: a.icon, title: `Achievement: ${a.title}`, body: `+${a.rewardXp} XP · +${a.rewardCoins} coins` }));
          setLoad({ kind: "results", data: { ...local, stars: r.stars, accuracy: r.accuracy, xpEarned: r.xpEarned, bonusCoins: r.bonusCoins, fullRun: r.fullRun, unlockedChapterIds: r.unlockedChapterIds, offline: false } });
        } catch {
          setLoad({ kind: "results", data: local });
        }
      } else {
        setLoad({ kind: "results", data: local });
      }
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["revision"] });
    },
    [load, qc, toast],
  );

  const title = roundTitle ? `${chapter.title} · ${roundTitle}` : chapter.title;

  if (load.kind === "loading")
    return (
      <div className="pt-safe space-y-3 py-6">
        <Skeleton className="h-10" />
        <Skeleton className="h-96" />
        <Skeleton className="h-20" />
      </div>
    );
  if (load.kind === "error")
    return (
      <div className="pt-safe flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-4xl">{load.locked ? "🔒" : "📡"}</p>
        <p className="max-w-xs text-sm text-muted">{load.message}</p>
        <ButtonLink href={`/chapters/${chapterId}`} variant="secondary">Back to chapter</ButtonLink>
      </div>
    );
  if (load.kind === "results")
    return <Results data={load.data} title={title} onReplay={() => setRunKey((k) => k + 1)} primaryHref="/worlds" primaryLabel="Back to world map" />;

  return (
    <>
      {load.offline && <p className="pt-safe mt-2 rounded-xl bg-warning/10 px-3 py-2 text-center text-xs font-semibold text-warning">Offline run · answers sync when you reconnect · <Link href={`/chapters/${chapterId}`} className="underline">Exit</Link></p>}
      <CardBattle key={runKey} title={title} backHref={`/chapters/${chapterId}`} questions={load.questions} sessionId={load.sessionId} mode="battle" onFinished={onFinished} />
    </>
  );
}
