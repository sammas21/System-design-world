"use client";
import Link from "next/link";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, newId } from "@/client/api";
import { useRevisionDetail, type Reveal } from "@/client/queries";
import { useUi } from "@/client/stores";
import { Icon } from "@/components/ui/Icon";
import { Button, cx, Pill, Rich, Skeleton } from "@/components/ui/primitives";
import { OptionButton, type OptionState } from "@/components/battle/OptionButton";

const STATUS_LABEL: Record<string, string> = { wrong: "In Wrong Stack", learning: "Learning", mastered: "Mastered", correct: "Answered correctly" };

/** Full post-mortem for a card: your answer, the right answer, why each option is right or wrong, and a retry. */
export function RevisionDetailView({ questionId, compact }: { questionId: string; compact?: boolean }) {
  const { data: d, isLoading, error } = useRevisionDetail(questionId);
  const [retrying, setRetrying] = useState(false);
  if (isLoading) return <Skeleton className="h-64" />;
  if (error || !d) return <p className="text-sm text-muted">This explanation needs a connection the first time you open it.</p>;

  if (retrying) return <RetryCard questionId={questionId} onDone={() => setRetrying(false)} />;

  const letter = (id: string) => String.fromCharCode(65 + d.options.findIndex((o) => o.id === id));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={d.status === "mastered" ? "gold" : d.status === "learning" ? "primary" : "danger"}>{STATUS_LABEL[d.status] ?? d.status}</Pill>
        <span className="text-xs text-muted">{d.chapterTitle} · {d.topicTitle}</span>
      </div>
      {d.question.context && <p className="rounded-xl bg-surface-2 p-3 text-sm text-muted"><Rich text={d.question.context} /></p>}
      <h3 className="text-base font-bold leading-snug"><Rich text={d.question.prompt} /></h3>

      {d.wrongSelected && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl border border-danger/40 bg-danger-soft p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-danger">Your answer</p>
            <p className="mt-1 font-semibold">{letter(d.wrongSelected)}. {d.options.find((o) => o.id === d.wrongSelected)?.text}</p>
          </div>
          <div className="rounded-xl border border-success/40 bg-success-soft p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-success">Correct answer</p>
            <p className="mt-1 font-semibold">{letter(d.correct)}. {d.options.find((o) => o.id === d.correct)?.text}</p>
          </div>
        </div>
      )}

      <section>
        <h4 className="mb-1 text-sm font-black">Explanation</h4>
        <p className="text-sm leading-relaxed text-ink/90"><Rich text={d.explanation} /></p>
      </section>

      <section>
        <h4 className="mb-2 text-sm font-black">Every option, explained</h4>
        <ul className="space-y-2">
          {d.options.map((o) => (
            <li key={o.id} className={cx("rounded-xl border p-3 text-sm", o.id === d.correct ? "border-success/40 bg-success-soft" : o.id === d.wrongSelected ? "border-danger/40 bg-danger-soft" : "border-line bg-surface-2")}>
              <p className="font-bold">
                {letter(o.id)}. {o.text} {o.id === d.correct && <span className="text-success">✓</span>}
                {o.id === d.wrongSelected && <span className="text-danger"> (your pick)</span>}
              </p>
              <p className="mt-1 text-muted"><Rich text={o.why} /></p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-line bg-surface-2 p-3.5">
        <h4 className="flex items-center gap-2 text-sm font-black"><Icon name="sparkle" size={16} className="text-accent" /> In the real world</h4>
        <p className="mt-1 text-sm text-muted"><Rich text={d.realWorld} /></p>
      </section>

      {d.article && (
        <Link href={`/learn/${d.article.id}`} className="card flex items-center gap-3 p-3.5">
          <Icon name="book" className="text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wide text-faint">Related article</span>
            <span className="block text-sm font-bold">{d.article.title}</span>
          </span>
          <Icon name="chevron" className="text-faint" />
        </Link>
      )}

      <p className="text-[11px] text-faint">Sources: {d.sources.map((s) => s.label).join(" · ")}</p>

      {d.status !== "mastered" && (
        <Button full size="lg" icon="refresh" onClick={() => setRetrying(true)}>
          Retry this card
        </Button>
      )}
      {!compact && d.dueAt && d.status !== "mastered" && <p className="text-center text-xs text-muted">Next scheduled review: {new Date(d.dueAt).toLocaleString()}</p>}
    </div>
  );
}

function RetryCard({ questionId, onDone }: { questionId: string; onDone: () => void }) {
  const { data: d } = useRevisionDetail(questionId);
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<Reveal | null>(null);
  const qc = useQueryClient();
  const toast = useUi((s) => s.toast);
  if (!d) return null;

  const submit = async (id: string) => {
    if (selected) return;
    setSelected(id);
    try {
      const r = await api<Reveal>("/api/answers", { method: "POST", json: { clientAttemptId: newId(), questionId, selected: id, mode: "revision", answeredAt: new Date().toISOString() } });
      setResult(r);
      r.achievements.forEach((a) => toast({ icon: a.icon, title: `Achievement: ${a.title}`, body: `+${a.rewardXp} XP` }));
      qc.invalidateQueries({ queryKey: ["revision"] });
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      setSelected(null);
      toast({ icon: "⚠️", title: "Couldn't submit", body: (e as Error).message });
    }
  };

  const state = (id: string): OptionState => {
    if (!selected) return "idle";
    if (!result) return id === selected ? "submitting" : "dim";
    if (id === result.correct) return "correct";
    if (id === result.selected) return "wrong";
    return "dim";
  };

  return (
    <div className="space-y-3">
      {d.question.context && <p className="rounded-xl bg-surface-2 p-3 text-sm text-muted"><Rich text={d.question.context} /></p>}
      <h3 className="text-base font-bold"><Rich text={d.question.prompt} /></h3>
      {d.question.options.map((o, i) => (
        <OptionButton key={o.id} letter={String.fromCharCode(65 + i)} text={o.text} state={state(o.id)} disabled={!!selected} onClick={() => submit(o.id)} />
      ))}
      {result && (
        <div className={cx("rounded-2xl border p-3.5 text-sm", result.isCorrect ? "border-success/40 bg-success-soft" : "border-danger/40 bg-danger-soft")}>
          <p className={cx("font-black", result.isCorrect ? "text-success" : "text-danger")}>
            {result.isCorrect
              ? result.revisionStatus === "mastered"
                ? "Mastered! This card leaves your Wrong Stack."
                : "Correct! We'll check again later to make sure it sticks."
              : "Still wrong. The card stays in your Wrong Stack."}
          </p>
          {result.xpAwarded > 0 && <p className="mt-1 font-bold text-gold">+{result.xpAwarded} XP</p>}
          <Button className="mt-3" variant="secondary" full onClick={onDone}>
            Back to explanation
          </Button>
        </div>
      )}
    </div>
  );
}
