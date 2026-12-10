import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CHAPTERS, getChapter } from "@/content";
import { ChapterOverview } from "@/components/worlds/ChapterOverview";

export const dynamicParams = false;
export function generateStaticParams() {
  return CHAPTERS.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = getChapter((await params).id);
  return { title: c?.title ?? "Chapter" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getChapter(id)) notFound();
  return <ChapterOverview chapterId={id} />;
}
