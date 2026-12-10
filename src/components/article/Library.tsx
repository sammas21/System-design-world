"use client";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ALL_TOPICS, ARTICLES, CHAPTERS, getArticle, getChapter, WORLDS, chaptersOfWorld, type Article } from "@/content";
import { idb } from "@/client/offline-db";
import { useMe } from "@/client/queries";
import { masteryLabel } from "@/engines/progression/mastery";
import { Icon } from "@/components/ui/Icon";
import { PageHeader, Pill, SectionTitle } from "@/components/ui/primitives";

export function Library() {
  const [q, setQ] = useState("");
  const { data: me } = useMe();
  const recent = useLiveQuery(() => idb().recent.orderBy("viewedAt").reverse().limit(5).toArray(), []);
  const downloaded = useLiveQuery(() => idb().chapters.filter((c) => c.downloaded).toArray(), []);

  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!query) return null;
    const arts = ARTICLES.filter((a) => [a.title, a.dek, ...a.tags].join(" ").toLowerCase().includes(query));
    const topics = ALL_TOPICS.filter((t) => `${t.title} ${t.description}`.toLowerCase().includes(query));
    const chapters = CHAPTERS.filter((c) => `${c.title} ${c.summary} ${(c.primerTopics ?? []).join(" ")}`.toLowerCase().includes(query));
    return { arts, topics, chapters };
  }, [query]);

  const weak = (me?.mastery ?? [])
    .filter((m) => m.wrong > 0 && m.score < 40)
    .sort((a, b) => a.score - b.score)
    .slice(0, 5)
    .map((m) => ({ ...m, topic: ALL_TOPICS.find((t) => t.id === m.topicId) }))
    .filter((m) => m.topic);

  return (
    <div>
      <PageHeader title="Learn" subtitle="The knowledge library" />
      <label className="card flex items-center gap-2 px-4">
        <Icon name="search" className="text-faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search caching, QPS, sharding…" className="h-12 w-full bg-transparent text-[16px] outline-none placeholder:text-faint" aria-label="Search the library" type="search" enterKeyHint="search" />
      </label>

      {results ? (
        <>
          <SectionTitle>Articles ({results.arts.length})</SectionTitle>
          {results.arts.length ? results.arts.map((a) => <ArticleRow key={a.id} a={a} />) : <p className="text-sm text-muted">No articles match.</p>}
          <SectionTitle>Topics ({results.topics.length})</SectionTitle>
          {results.topics.map((t) => (
            <Link key={t.id} href={t.articleId ? `/learn/${t.articleId}` : `/chapters/${t.chapterId}`} className="card-2 mb-2 block p-3">
              <p className="text-sm font-bold">{t.title}</p>
              <p className="text-xs text-muted">{t.description}</p>
            </Link>
          ))}
          <SectionTitle>Chapters ({results.chapters.length})</SectionTitle>
          {results.chapters.map((c) => (
            <Link key={c.id} href={`/chapters/${c.id}`} className="card-2 mb-2 flex items-center justify-between p-3">
              <span className="text-sm font-bold">{c.title}</span>
              {!c.playable && <Pill>Soon</Pill>}
            </Link>
          ))}
        </>
      ) : (
        <>
          {!!recent?.length && (
            <>
              <SectionTitle>Recently viewed</SectionTitle>
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
                {recent.map((r) => {
                  const a = getArticle(r.articleId);
                  return a ? (
                    <Link key={r.articleId} href={`/learn/${a.id}`} className="card w-56 shrink-0 p-4">
                      <p className="line-clamp-2 text-sm font-bold">{a.title}</p>
                      <p className="mt-1 text-xs text-muted">{a.readMinutes} min</p>
                    </Link>
                  ) : null;
                })}
              </div>
            </>
          )}

          {weak.length > 0 && (
            <>
              <SectionTitle>Weak concepts</SectionTitle>
              {weak.map((w) => (
                <Link key={w.topicId} href={w.topic!.articleId ? `/learn/${w.topic!.articleId}` : `/chapters/${w.topic!.chapterId}`} className="card mb-2 flex items-center gap-3 p-3">
                  <span className="text-xl">🎯</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{w.topic!.title}</span>
                    <span className="block text-xs text-muted">{w.wrong} miss{w.wrong > 1 ? "es" : ""} · {masteryLabel(w.score)}</span>
                  </span>
                  <Icon name="chevron" className="text-faint" />
                </Link>
              ))}
            </>
          )}

          {!!me?.bookmarks.length && (
            <>
              <SectionTitle>Bookmarks</SectionTitle>
              {me.bookmarks.map((id) => {
                const a = getArticle(id);
                return a ? <ArticleRow key={id} a={a} /> : null;
              })}
            </>
          )}

          {!!downloaded?.length && (
            <>
              <SectionTitle>Downloaded for offline</SectionTitle>
              {downloaded.map((d) => (
                <Link key={d.chapterId} href={`/chapters/${d.chapterId}`} className="card-2 mb-2 flex items-center gap-3 p-3">
                  <Icon name="download" className="text-success" />
                  <span className="flex-1 text-sm font-bold">{getChapter(d.chapterId)?.title}</span>
                  <span className="text-xs text-muted">{d.questions.length} cards</span>
                </Link>
              ))}
            </>
          )}

          {WORLDS.map((w) => {
            const chapters = chaptersOfWorld(w.id);
            return (
              <section key={w.id}>
                <SectionTitle>World {w.sequence} · {w.title}</SectionTitle>
                <div className="card divide-y divide-[var(--border)]">
                  {chapters.map((c) => {
                    const arts = ARTICLES.filter((a) => a.chapterId === c.id);
                    return (
                      <div key={c.id} className="p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/chapters/${c.id}`} className="text-sm font-bold">{c.title}</Link>
                          <span className="shrink-0 text-[10px] font-bold text-faint">
                            {c.book ? `📘 V${c.book.volume}·C${c.book.chapter}` : c.primerTopics?.length ? "🧭 Primer" : "✨ Original"}
                          </span>
                        </div>
                        {arts.map((a) => (
                          <Link key={a.id} href={`/learn/${a.id}`} className="mt-2 flex items-center gap-2 text-sm text-primary">
                            <Icon name="book" size={16} /> <span className="line-clamp-1">{a.title}</span>
                          </Link>
                        ))}
                        {!arts.length && <p className="mt-1 text-xs text-faint">Article coming with this chapter’s content drop</p>}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <p className="mt-6 text-xs text-faint">📘 = mapped to a chapter of System Design Interview Vol. 1/2 (Alex Xu). 🧭 = System Design Primer topic. ✨ = original SYSTEM QUEST material. All explanations are original.</p>
        </>
      )}
    </div>
  );
}

function ArticleRow({ a }: { a: Article }) {
  return (
    <Link href={`/learn/${a.id}`} className="card mb-2 flex items-center gap-3 p-4">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary"><Icon name="book" /></div>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{a.title}</span>
        <span className="block text-xs text-muted">{a.readMinutes} min · {a.tags.slice(0, 3).join(", ")}</span>
      </span>
    </Link>
  );
}
