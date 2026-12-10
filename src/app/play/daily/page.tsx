import type { Metadata } from "next";
import { DailyRunner } from "@/components/battle/DailyRunner";

export const metadata: Metadata = { title: "Daily Challenge" };

export default function Page() {
  return <DailyRunner />;
}
