import type { Metadata } from "next";
import { WorldMap } from "@/components/worlds/WorldMap";

export const metadata: Metadata = { title: "Worlds" };

export default function Page() {
  return <WorldMap />;
}
