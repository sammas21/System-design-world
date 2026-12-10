import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CHAPTERS, getChapter } from "@/content";
import { BattleRunner } from "@/components/battle/BattleRunner";

export const metadata: Metadata = { title: "Card Battle" };
export const dynamicParams = false;
export function generateStaticParams() {
  return CHAPTERS.filter((c) => c.playable).map((c) => ({ chapterId: c.id }));
}

export default async function Page({ params }: { params: Promise<{ chapterId: string }> }) {
  const { chapterId } = await params;
  if (!getChapter(chapterId)?.playable) notFound();
  return (
    <Suspense>
      <BattleRunner chapterId={chapterId} />
    </Suspense>
  );
}
