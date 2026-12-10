import type { Metadata } from "next";
import { RevisionDetailPage } from "@/components/revision/RevisionDetailPage";

export const metadata: Metadata = { title: "Card review" };

export default async function Page({ params }: { params: Promise<{ questionId: string }> }) {
  const { questionId } = await params;
  return <RevisionDetailPage questionId={questionId} />;
}
