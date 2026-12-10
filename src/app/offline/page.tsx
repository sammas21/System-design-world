import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline" };

export default function Page() {
  return (
    <div className="pt-safe flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-5xl">📡</p>
      <h1 className="text-2xl font-black">You’re offline</h1>
      <p className="max-w-xs text-sm text-muted">This page hasn’t been saved on your device yet. Downloaded chapters, articles you’ve opened and your progress are still available.</p>
      <div className="flex gap-2">
        <Link href="/" className="tap rounded-2xl gradient-primary px-5 py-3 font-bold text-white">Home</Link>
        <Link href="/learn" className="tap rounded-2xl border border-line bg-surface px-5 py-3 font-bold">Library</Link>
      </div>
    </div>
  );
}
