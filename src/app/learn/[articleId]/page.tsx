import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, ARTICLE_SECTION_TITLES, getArticle, getChapter } from "@/content";
import { Blocks } from "@/components/article/Blocks";
import { ArticleActions } from "@/components/article/ArticleActions";
import { PageHeader } from "@/components/ui/primitives";

export const dynamicParams = false;
export function generateStaticParams() {
  return ARTICLES.map((a) => ({ articleId: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ articleId: string }> }): Promise<Metadata> {
  const a = getArticle((await params).articleId);
  return { title: a?.title, description: a?.dek };
}

const KIND_LABEL = { book: "📘 Book", primer: "🧭 Primer", original: "✨ Original" } as const;

export default async function Page({ params }: { params: Promise<{ articleId: string }> }) {
  const a = getArticle((await params).articleId);
  if (!a) notFound();
  const chapter = getChapter(a.chapterId)!;
  return (
    <article className="pb-10">
      <PageHeader title={chapter.title} subtitle="Deep dive" back="/learn" right={<ArticleActions articleId={a.id} />} />
      <header className="mt-2">
        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
          {chapter.book && <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-primary">SDI Vol. {chapter.book.volume} · Ch. {chapter.book.chapter}</span>}
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-muted">{a.readMinutes} min read</span>
        </div>
        <h1 className="mt-3 text-[28px] font-black leading-tight tracking-tight">{a.title}</h1>
        <p className="mt-2 text-base text-muted">{a.dek}</p>
      </header>

      <nav className="no-scrollbar sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 mt-4 flex gap-2 overflow-x-auto bg-bg/85 px-4 py-2 backdrop-blur" aria-label="Contents">
        {a.sections.map((s, i) => (
          <a key={s.key} href={`#${s.key}`} className="tap flex shrink-0 items-center rounded-full border border-line bg-surface px-3 text-xs font-semibold text-muted hover:text-ink">
            {i + 1}. {ARTICLE_SECTION_TITLES[s.key]}
          </a>
        ))}
      </nav>

      <div className="prose-sq mt-2 text-[16px] text-ink/90">
        {a.sections.map((s, i) => (
          <details key={s.key} id={s.key} open className="group scroll-mt-32 border-b border-line py-3">
            <summary className="tap flex cursor-pointer list-none items-center gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/15 text-xs font-black text-primary">{i + 1}</span>
              <h2 className="flex-1 text-lg font-bold">{ARTICLE_SECTION_TITLES[s.key]}</h2>
              <span className="text-faint transition group-open:rotate-90">›</span>
            </summary>
            <div className="pl-1">
              <Blocks blocks={s.blocks} />
            </div>
          </details>
        ))}
      </div>

      <section className="card mt-6 p-4">
        <h2 className="text-sm font-black">References</h2>
        <ul className="mt-2 space-y-1.5 text-sm">
          {a.references.map((r) => (
            <li key={r.label} className="flex gap-2">
              <span className="shrink-0 text-xs font-bold text-faint">{KIND_LABEL[r.kind]}</span>
              {r.url ? <a className="text-primary underline-offset-2 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.label}</a> : <span>{r.label}</span>}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-faint">SYSTEM QUEST articles are original writing. Book references point to the relevant chapter for further study; no book text or figures are reproduced.</p>
      </section>

      <Link href={`/play/battle/${chapter.id}`} className="tap mt-4 flex items-center justify-center gap-2 rounded-2xl gradient-primary px-5 py-3.5 font-bold text-white">
        ⚔️ Test yourself: {chapter.title}
      </Link>
    </article>
  );
}
