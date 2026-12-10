import type { Metadata } from "next";
import { Library } from "@/components/article/Library";

export const metadata: Metadata = { title: "Learn" };

export default function Page() {
  return <Library />;
}
