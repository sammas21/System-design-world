"use client";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ROUNDS, type PublicQuestion } from "@/content/types";
import { api, isOfflineError, newId } from "@/client/api";
import type { Reveal } from "@/client/queries";
import { useUi } from "@/client/stores";
import { queueAttempt, pendingCount } from "@/client/sync";
import { battleReducer, initialBattle, type BattleState, type StackCard } from "@/engines/game/card-battle";
import { Icon } from "@/components/ui/Icon";
import { Button, cx, Rich, Sheet } from "@/components/ui/primitives";
import { RevisionDetailView } from "@/components/revision/RevisionDetailView";
import { OptionButton, type OptionState } from "./OptionButton";

export interface CardBattleProps {
  title: string;
  backHref: string;
  questions: PublicQuestion[];
  sessionId: string | null;
  mode: "battle" | "revision" | "daily";
  onFinished: (state: BattleState) => void;
}

const exitVariants = {
  enter: { x: 0, y: 40, opacity: 0, rotate: 0, scale: 0.96 },
  center: { x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 },
  exit: (dir: "left" | "right" | "down") => ({
    x: dir === "left" ? "-120%" : dir === "right" ? "120%" : 0,
    y: dir === "down" ? 200 : 60,
    rotate: dir === "left" ? -14 : dir === "right" ? 14 : 0,
    opacity: 0,
    transition: { duration: 0.42, ease: [0.4, 0, 0.2, 1] as const },
  }),
};

export function CardBattle({ title, backHref, questions, sessionId, mode, onFinished }: CardBattleProps) {
  const [s, dispatch] = useReducer(battleReducer, questions, initialBattle);
  const [exitDir, setExitDir] = useState<"left" | "right" | "down">("left");
  const [floatXp, setFloatXp] = useState<number | null>(null);
  const [wrongOpen, setWrongOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const toast = useUi((x) => x.toast);
  const setPending = useUi((x) => x.setPending);
  const finishedRef = useRef(false);
  const q = s.queue[s.index];
  const round = q ? ROUNDS.find((r) => r.key === q.round) : undefined;

  useEffect(() => {
    if (s.phase === "finished" && !finishedRef.current) {
      finishedRef.current = true;
      onFinished(s);
    }
  }, [s, onFinished]);

  const answer = useCallback(
    async (optionId: string) => {
      if (s.phase !== "answering" || !q) return;
      dispatch({ type: "select", optionId });
      const attempt = { clientAttemptId: newId(), questionId: q.id, selected: optionId, mode, sessionId, answeredAt: new Date().toISOString() };
      if (!navigator.onLine) {
        await queueAttempt(attempt);
        setPending(await pendingCount());
        dispatch({ type: "savedOffline" });
        return;
      }
      try {
        const r = await api<Reveal>("/api/answers", { method: "POST", json: attempt });
        dispatch({ type: "revealed", reveal: { isCorrect: r.isCorrect, correct: r.correct, selected: r.selected, explanation: r.explanation, whySelected: r.whySelected, xpAwarded: r.xpAwarded } });
        if (r.xpAwarded) {
          setFloatXp(r.xpAwarded);
          setTimeout(() => setFloatXp(null), 1200);
        }
        if (navigator.vibrate) navigator.vibrate(r.isCorrect ? 20 : [30, 40, 30]);
        r.achievements.forEach((a) => toast({ icon: a.icon, title: `Achievement: ${a.title}`, body: `+${a.rewardXp} XP · +${a.rewardCoins} coins` }));
      } catch (e) {
        if (isOfflineError(e)) {
          await queueAttempt(attempt);
          setPending(await pendingCount());
          dispatch({ type: "savedOffline" });
        } else {
          dispatch({ type: "failed" });
          toast({ icon: "⚠️", title: "Couldn't submit", body: (e as Error).message });
        }
      }
    },
    [s.phase, q, mode, sessionId, toast, setPending],
  );

  const next = useCallback(() => {
    if (s.phase !== "revealed") return;
    const last = [...s.correctStack, ...s.wrongStack, ...s.pendingStack].find((c) => c.question.id === q?.id);
    setExitDir(last?.outcome === "correct" ? "left" : last?.outcome === "wrong" ? "right" : "down");
    // Let the exit direction state flush before the card unmounts.
    requestAnimationFrame(() => dispatch({ type: "next" }));
  }, [s, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (wrongOpen || detailId) return;
      const map: Record<string, string> = { "1": "a", "2": "b", "3": "c", "4": "d", a: "a", b: "b", c: "c", d: "d" };
      if (s.phase === "answering" && map[e.key.toLowerCase()]) answer(map[e.key.toLowerCase()]);
      else if (s.phase === "revealed" && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.phase, answer, next, wrongOpen, detailId]);

  const optionState = (id: string): OptionState => {
    if (s.phase === "submitting") return s.selected === id ? "submitting" : "dim";
    if (s.phase === "revealed") {
      if (!s.reveal) return s.selected === id ? "pending" : "dim";
      if (id === s.reveal.correct) return "correct";
      if (id === s.reveal.selected) return "wrong";
      return "dim";
    }
    return "idle";
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (s.phase === "revealed" && Math.abs(info.offset.x) > 90) next();
  };

  const progress = ((s.index + (s.phase === "revealed" ? 1 : 0)) / Math.max(1, s.queue.length)) * 100;

  return (
    <div className="pt-safe pb-safe flex min-h-[100dvh] flex-col">
      {/* Top bar */}
      <header className="flex items-center gap-2 py-2">
        <Link href={backHref} className="tap -ml-2 grid place-items-center rounded-full" aria-label="Quit battle">
          <Icon name="close" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{title}</p>
          <p className="text-xs text-muted">
            Card {Math.min(s.index + 1, s.queue.length)} of {s.queue.length}
            {round ? ` · ${round.icon} ${round.short}` : ""}
          </p>
        </div>
        <div className="relative flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-black">
          <Icon name="bolt" size={16} className="text-gold" /> {s.xp} XP
          <AnimatePresence>
            {floatXp && (
              <motion.span key="xp" className="absolute -top-5 right-2 text-sm font-black text-gold" initial={{ y: 6, opacity: 0 }} animate={{ y: -8, opacity: 1 }} exit={{ opacity: 0 }}>
                +{floatXp}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </header>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Battle progress">
        <motion.div className="h-full gradient-primary" animate={{ width: `${progress}%` }} />
      </div>

      {/* Card */}
      <div className="relative flex-1 py-4">
        <AnimatePresence mode="wait" custom={exitDir}>
          {q && (
            <motion.article
              key={q.id}
              custom={exitDir}
              variants={exitVariants}
              initial="enter"
              animate="center"
              exit="exit"
              drag={s.phase === "revealed" ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.7}
              onDragEnd={onDragEnd}
              className="card relative overflow-hidden p-4"
              aria-live="polite"
            >
              <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-primary/15 blur-2xl" />
              <div className="relative flex items-center gap-2">
                <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">{round?.title}</span>
                <span className="text-[11px] font-bold text-faint">{"●".repeat(q.difficulty)}{"○".repeat(3 - q.difficulty)}</span>
              </div>
              {q.context && <p className="relative mt-3 rounded-xl bg-surface-2 p-3 text-sm leading-relaxed text-muted"><Rich text={q.context} /></p>}
              <h2 className="relative mt-3 text-lg font-bold leading-snug"><Rich text={q.prompt} /></h2>
              <div className="relative mt-4 space-y-2.5">
                {q.options.map((o, i) => (
                  <OptionButton key={o.id} letter={String.fromCharCode(65 + i)} text={o.text} state={optionState(o.id)} disabled={s.phase !== "answering"} onClick={() => answer(o.id)} />
                ))}
              </div>

              <AnimatePresence>
                {s.phase === "revealed" && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="relative overflow-hidden">
                    {s.reveal ? (
                      <div className={cx("mt-4 rounded-2xl border p-3.5 text-sm leading-relaxed", s.reveal.isCorrect ? "border-success/40 bg-success-soft" : "border-danger/40 bg-danger-soft")}>
                        <p className={cx("font-black", s.reveal.isCorrect ? "text-success" : "text-danger")}>{s.reveal.isCorrect ? "Correct! Card goes to your Correct Stack" : "Not quite. Card goes to your Wrong Stack"}</p>
                        {!s.reveal.isCorrect && <p className="mt-1.5 text-ink/90"><Rich text={s.reveal.whySelected} /></p>}
                        <p className="mt-1.5 text-ink/90"><Rich text={s.reveal.explanation} /></p>
                      </div>
                    ) : (
                      <div className="mt-4 rounded-2xl border border-warning/40 bg-warning/10 p-3.5 text-sm">
                        <p className="font-black text-warning">Saved offline</p>
                        <p className="mt-1 text-ink/90">Your answer is stored on this device and will be graded when you reconnect. No progress is lost.</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      {/* Continue */}
      <div className="min-h-[56px]">
        {s.phase === "revealed" && (
          <Button size="lg" full onClick={next} icon={s.index + 1 >= s.queue.length ? "trophy" : "chevron"} autoFocus>
            {s.index + 1 >= s.queue.length ? "See results" : "Next card"}
          </Button>
        )}
        {s.phase === "revealed" && <p className="mt-1 text-center text-[11px] text-faint">or swipe the card</p>}
      </div>

      {/* Stacks */}
      <footer className="mt-3 grid grid-cols-[1fr_auto_1fr] items-end gap-3 pb-3">
        <Stack label="Correct" tone="success" cards={s.correctStack} />
        <div className="pb-2 text-center text-xs font-semibold text-faint">
          {s.pendingStack.length > 0 ? <span className="text-warning">{s.pendingStack.length} offline</span> : s.streakInRun > 1 ? <span className="text-gold">🔥 {s.streakInRun} in a row</span> : null}
        </div>
        <Stack label="Wrong" tone="danger" cards={s.wrongStack} onOpen={() => setWrongOpen(true)} />
      </footer>

      <Sheet open={wrongOpen} onClose={() => setWrongOpen(false)} title={`Wrong Stack (${s.wrongStack.length})`}>
        {s.wrongStack.length === 0 ? (
          <p className="text-sm text-muted">No wrong cards yet. Keep it up!</p>
        ) : (
          <ul className="space-y-2">
            {s.wrongStack.map((c) => (
              <li key={c.question.id}>
                <button
                  className="card-2 w-full p-3 text-left"
                  onClick={() => {
                    setWrongOpen(false);
                    setDetailId(c.question.id);
                  }}
                >
                  <p className="text-sm font-semibold"><Rich text={c.question.prompt} /></p>
                  <p className="mt-1 text-xs text-muted">Tap for the full explanation</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
      <Sheet open={!!detailId} onClose={() => setDetailId(null)} title="Why it was wrong">
        {detailId && <RevisionDetailView questionId={detailId} compact />}
      </Sheet>
    </div>
  );
}

function Stack({ label, tone, cards, onOpen }: { label: string; tone: "success" | "danger"; cards: StackCard[]; onOpen?: () => void }) {
  const shown = cards.slice(-3);
  const Comp = onOpen ? "button" : "div";
  return (
    <Comp onClick={onOpen} className={cx("tap relative flex flex-col items-center", onOpen && "active:scale-95")} aria-label={`${label} stack: ${cards.length} cards${onOpen ? ". Open" : ""}`}>
      <div className="relative h-16 w-24">
        {shown.length === 0 && <div className="absolute inset-0 rounded-xl border-2 border-dashed border-line" />}
        {shown.map((c, i) => (
          <motion.div
            key={c.question.id}
            initial={{ x: tone === "success" ? -60 : 60, y: -80, rotate: tone === "success" ? -20 : 20, opacity: 0 }}
            animate={{ x: 0, y: -i * 4, rotate: (i - 1) * 4, opacity: 1 }}
            className={cx("absolute inset-0 rounded-xl border-2", tone === "success" ? "border-success/60 bg-success-soft" : "border-danger/60 bg-danger-soft")}
            style={{ zIndex: i }}
          />
        ))}
        <div className={cx("absolute inset-0 z-10 grid place-items-center text-2xl font-black", tone === "success" ? "text-success" : "text-danger")}>{cards.length}</div>
      </div>
      <span className={cx("mt-1 text-xs font-bold", tone === "success" ? "text-success" : "text-danger")}>
        {tone === "success" ? "← " : ""}
        {label}
        {tone === "danger" ? " →" : ""}
      </span>
    </Comp>
  );
}
