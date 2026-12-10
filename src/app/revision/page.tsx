import type { Metadata } from "next";
import { RevisionList } from "@/components/revision/RevisionList";

export const metadata: Metadata = { title: "Wrong Stack" };

export default function Page() {
  return <RevisionList />;
}
