"use client";
import Link from "next/link";
import { useState } from "react";
import { useMe, useRevisionList } from "@/client/queries";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink, cx, PageHeader, Pill, Rich, Skeleton } from "@/components/ui/primitives";

const TABS = [
  { key: "due", label: "Due now" },
  { key: "open", label: "All open" },
  { key: "mastered", label: "Mastered" },
] as const;

export function RevisionList() {
  const { data, isLoading, error } = useRevisionList();
  const { data: me } = useMe();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("due");
  const items = (data ?? []).filter((i) => (tab === "due" ? i.due : tab === "open" ? i.status !== "mastered" : i.status === "mastered"));

  return (
    <div>
      <PageHeader title="Wrong Stack" subtitle="Every mistake, explained and scheduled for review" back="/play" />
      <div className="grid grid-cols-3 gap-2">
        <Count label="Wrong" value={me?.revision.wrong ?? 0} tone="text-danger" />
        <Count label="Learning" value={me?.revision.learning ?? 0} tone="text-primary" />
        <Count label="Mastered" value={me?.revision.mastered ?? 0} tone="text-gold" />
      </div>
      <ButtonLink href="/play/revision" size="lg" full className="mt-4" icon="refresh">
        {me?.revision.due ? `Revise ${Math.min(10, me.revision.due)} due card${me.revision.due > 1 ? "s" : ""}` : "Start a revision run"}
      </ButtonLink>
      <p className="mt-2 text-center text-xs text-faint">Cards come back after 10 min, 1, 3, 7… days. Mastered = recalled correctly after a multi-day gap.</p>

      <div className="mt-5 flex gap-1 rounded-2xl bg-surface-2 p-1" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={cx("tap flex-1 rounded-xl text-sm font-bold", tab === t.key ? "bg-surface text-ink shadow" : "text-muted")}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2">
        {isLoading && <Skeleton className="h-24" />}
        {error && <p className="card p-4 text-sm text-muted">Connect to the internet to load your Wrong Stack.</p>}
        {!isLoading && !error && items.length === 0 && <p className="card p-4 text-sm text-muted">{tab === "due" ? "Nothing due right now. 🎉" : tab === "mastered" ? "No mastered cards yet." : "Your Wrong Stack is empty."}</p>}
        {items.map((i) => (
          <Link key={i.questionId} href={`/revision/${i.questionId}`} className="card flex items-start gap-3 p-4 active:scale-[0.99]">
            <span className={cx("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", i.status === "mastered" ? "bg-gold" : i.status === "learning" ? "bg-primary" : "bg-danger")} />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-sm font-semibold"><Rich text={i.prompt} /></span>
              <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                {i.chapterTitle}
                {i.due && <Pill tone="danger">Due</Pill>}
                {i.wrongCount > 1 && <Pill>Missed {i.wrongCount}×</Pill>}
              </span>
            </span>
            <Icon name="chevron" className="text-faint" />
          </Link>
        ))}
      </div>
    </div>
  );
}

function Count({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="card p-3 text-center">
      <p className={`text-2xl font-black ${tone}`}>{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
