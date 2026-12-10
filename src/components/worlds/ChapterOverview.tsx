"use client";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useState } from "react";
import { articlesOfChapter, getChapter, getWorld, ROUNDS } from "@/content";
import { downloadChapter } from "@/client/downloads";
import { idb } from "@/client/offline-db";
import { chapterProgressOf, stateOf } from "@/client/progress";
import { useMe, useRefreshMe } from "@/client/queries";
import { useUi } from "@/client/stores";
import { masteryLabel } from "@/engines/progression/mastery";
import { Icon } from "@/components/ui/Icon";
import { Button, ButtonLink, cx, PageHeader, Pill, ProgressBar, SectionTitle, Stars } from "@/components/ui/primitives";
import { ACCENTS } from "./accent";

export function ChapterOverview({ chapterId }: { chapterId: string }) {
  const chapter = getChapter(chapterId)!;
  const world = getWorld(chapter.worldId)!;
  const a = ACCENTS[world.accent];
  const { data: me } = useMe();
  const refresh = useRefreshMe();
  const toast = useUi((s) => s.toast);
  const state = stateOf(chapter, me);
  const prog = chapterProgressOf(me, chapterId);
  const articles = articlesOfChapter(chapterId);
  const cached = useLiveQuery(() => idb().chapters.get(chapterId), [chapterId]);
  const [downloading, setDownloading] = useState(false);
  const locked = state === "locked";

  return (
    <div className="pb-28">
      <PageHeader title={chapter.title} subtitle={`World ${world.sequence} · ${world.title}`} back="/worlds" />

      <section className="relative overflow-hidden rounded-3xl p-5 text-white" style={{ backgroundImage: `linear-gradient(135deg, ${a.from}, ${a.to})` }}>
        <div className="flex flex-wrap items-center gap-2">
          {chapter.book && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">📘 SDI Vol. {chapter.book.volume} · Ch. {chapter.book.chapter}</span>}
          {chapter.primerTopics?.length ? <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">🧭 Primer</span> : null}
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">{"◆".repeat(chapter.difficulty)}{"◇".repeat(5 - chapter.difficulty)}</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-white/90">{chapter.summary}</p>
        {prog && (
          <div className="mt-3 flex items-center gap-3">
            <Stars count={prog.stars} />
            <span className="text-xs font-semibold text-white/85">Best accuracy {prog.bestAccuracy}%</span>
          </div>
        )}
      </section>

      {state === "coming-soon" && (
        <div className="card mt-4 p-4 text-sm text-muted">
          <p className="font-bold text-ink">Content in production</p>
          <p className="mt-1">This chapter is mapped in the curriculum and arrives in an upcoming content drop. Topics: {chapter.primerTopics?.join(", ") || chapter.summary}</p>
        </div>
      )}
      {locked && (
        <div className="card mt-4 flex items-center gap-3 p-4 text-sm">
          <Icon name="lock" className="text-faint" />
          <p className="text-muted">
            Finish <Link className="font-bold text-primary" href={`/chapters/${chapter.prerequisites[0]}`}>{getChapter(chapter.prerequisites[0])?.title}</Link> with at least 1 star to unlock.
          </p>
        </div>
      )}

      {chapter.scenario && (
        <>
          <SectionTitle>The scenario</SectionTitle>
          <blockquote className="card border-l-4 p-4 text-sm leading-relaxed" style={{ borderLeftColor: a.from }}>{chapter.scenario}</blockquote>
        </>
      )}

      {chapter.playable && (
        <>
          <SectionTitle>Seven rounds</SectionTitle>
          <ol className="space-y-2">
            {ROUNDS.map((r, i) => {
              const done = prog?.completedRounds.includes(r.key);
              return (
                <li key={r.key}>
                  <Link href={locked ? "#" : `/play/battle/${chapterId}?round=${r.key}`} aria-disabled={locked} className={cx("card-2 flex items-center gap-3 p-3", locked && "pointer-events-none opacity-60")}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-lg">{r.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-faint">Round {i + 1}</span>
                      <span className="block text-sm font-bold">{r.title}</span>
                    </span>
                    {done ? <Pill tone="success"><Icon name="check" size={12} /> Played</Pill> : <Icon name="chevron" className="text-faint" />}
                  </Link>
                </li>
              );
            })}
          </ol>

          <SectionTitle>Topics & mastery</SectionTitle>
          <div className="space-y-2">
            {chapter.topics.map((t) => {
              const m = me?.mastery.find((x) => x.topicId === t.id);
              const score = m?.score ?? 0;
              return (
                <div key={t.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold">{t.title}</p>
                      <p className="mt-0.5 text-xs text-muted">{t.description}</p>
                    </div>
                    <Pill tone={score >= 85 ? "gold" : score >= 40 ? "primary" : "default"}>{masteryLabel(score)}</Pill>
                  </div>
                  <ProgressBar value={score} className="mt-3" tone={score >= 85 ? "gold" : "primary"} label={`${t.title} mastery`} />
                </div>
              );
            })}
          </div>

          {articles.length > 0 && (
            <>
              <SectionTitle>Study material</SectionTitle>
              {articles.map((art) => (
                <Link key={art.id} href={`/learn/${art.id}`} className="card mb-2 flex items-center gap-3 p-4">
                  <Icon name="book" className="text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{art.title}</span>
                    <span className="block text-xs text-muted">{art.readMinutes} min · 15 sections</span>
                  </span>
                  <Icon name="chevron" className="text-faint" />
                </Link>
              ))}
            </>
          )}

          <Button
            variant="secondary"
            full
            className="mt-4"
            icon={cached?.downloaded ? "check" : "download"}
            disabled={downloading || locked}
            onClick={async () => {
              setDownloading(true);
              try {
                await downloadChapter(chapterId);
                toast({ icon: "📦", title: "Available offline", body: "Articles and cards saved to this device." });
                refresh();
              } catch {
                toast({ icon: "⚠️", title: "Download failed", body: "Check your connection and try again." });
              } finally {
                setDownloading(false);
              }
            }}
          >
            {cached?.downloaded ? "Downloaded for offline" : downloading ? "Downloading…" : "Download for offline"}
          </Button>
        </>
      )}

      {chapter.playable && !locked && (
        <div className="pb-safe fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl px-4 pb-3">
          <ButtonLink href={`/play/battle/${chapterId}`} size="lg" full icon="bolt">
            {prog ? "Play Card Battle again" : "Start Card Battle"}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
