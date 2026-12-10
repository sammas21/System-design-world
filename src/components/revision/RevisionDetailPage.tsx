"use client";
import { PageHeader } from "@/components/ui/primitives";
import { RevisionDetailView } from "./RevisionDetailView";

export function RevisionDetailPage({ questionId }: { questionId: string }) {
  return (
    <div className="pb-6">
      <PageHeader title="Card review" back="/revision" />
      <RevisionDetailView questionId={questionId} />
    </div>
  );
}
