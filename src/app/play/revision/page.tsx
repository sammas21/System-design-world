import type { Metadata } from "next";
import { RevisionRunner } from "@/components/revision/RevisionRunner";

export const metadata: Metadata = { title: "Revision Run" };

export default function Page() {
  return <RevisionRunner />;
}
