"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { getChapter } from "@/content";
import { Icon } from "@/components/ui/Icon";
import { Button, ButtonLink, Pill } from "@/components/ui/primitives";

export interface ResultsData {
  correct: number;
  wrong: number;
  pending: number;
  accuracy: number;
  stars: number;
  xpEarned: number;
  bonusCoins?: number;
  fullRun?: boolean;
  unlockedChapterIds?: string[];
  bestStreak: number;
  offline?: boolean;
}

export function Results({ data, title, onReplay, primaryHref, primaryLabel }: { data: ResultsData; title: string; onReplay?: () => void; primaryHref: string; primaryLabel: string }) {
  const headline = data.offline ? "Saved offline" : data.stars === 3 ? "Flawless architecture!" : data.stars === 2 ? "Solid design!" : data.stars === 1 ? "Chapter cleared" : data.fullRun === false ? "Round complete" : "Keep iterating";
  return (
    <div className="pt-safe pb-safe flex min-h-[100dvh] flex-col items-center justify-center py-8 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-faint">{title}</p>
      <h1 className="mt-2 text-3xl font-black">{headline}</h1>
      <div className="mt-6 flex gap-3" aria-label={`${data.stars} of 3 stars`}>
        {[1, 2, 3].map((i) => (
          <motion.div key={i} initial={{ scale: 0, rotate: -40 }} animate={{ scale: i <= data.stars ? 1.15 : 0.9, rotate: 0 }} transition={{ delay: 0.25 * i, type: "spring", stiffness: 260, damping: 12 }}>
            <Icon name="star" size={i === 2 ? 72 : 56} className={i <= data.stars ? "text-gold drop-shadow-[0_0_18px_rgba(251,191,36,0.6)]" : "text-surface-3"} fill="currentColor" />
          </motion.div>
        ))}
      </div>
      <div className="mt-8 grid w-full grid-cols-3 gap-3">
        <Stat label="Accuracy" value={`${data.accuracy}%`} />
        <Stat label="XP earned" value={`+${data.xpEarned}`} tone="text-gold" />
        <Stat label="Best streak" value={`${data.bestStreak}`} />
      </div>
      <div className="mt-3 grid w-full grid-cols-2 gap-3">
        <div className="card-2 p-3"><p className="text-2xl font-black text-success">{data.correct}</p><p className="text-xs text-muted">Correct Stack</p></div>
        <Link href="/revision" className="card-2 p-3"><p className="text-2xl font-black text-danger">{data.wrong}</p><p className="text-xs text-muted">Wrong Stack →</p></Link>
      </div>
      {data.pending > 0 && <p className="mt-3 text-sm text-warning">{data.pending} answer(s) will be graded when you’re back online.</p>}
      {data.fullRun === false && !data.offline && <p className="mt-3 text-xs text-muted">Play the full chapter deck to earn stars and unlock the next chapter.</p>}
      {!!data.bonusCoins && <Pill tone="gold" className="mt-3">+{data.bonusCoins} coins chapter reward</Pill>}
      {data.unlockedChapterIds?.map((id) => (
        <motion.div key={id} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1 }} className="card mt-4 w-full p-4 text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">🔓 New chapter unlocked</p>
          <p className="font-bold">{getChapter(id)?.title}</p>
        </motion.div>
      ))}
      <div className="mt-8 w-full space-y-2">
        <ButtonLink href={primaryHref} size="lg" full icon="chevron">{primaryLabel}</ButtonLink>
        {data.wrong > 0 && <ButtonLink href="/revision" variant="secondary" full icon="refresh">Review wrong cards</ButtonLink>}
        {onReplay && <Button variant="ghost" full onClick={onReplay}>Play again</Button>}
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="card p-3">
      <p className={`text-xl font-black ${tone ?? ""}`}>{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  );
}
