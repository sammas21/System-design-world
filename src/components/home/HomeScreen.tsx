"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { getWorld, articlesOfChapter, ROUNDS } from "@/content";
import { chapterProgressOf, nextChapter, PLAYABLE } from "@/client/progress";
import { useMe } from "@/client/queries";
import { Icon } from "@/components/ui/Icon";
import { Pill, ProgressBar, Ring, SectionTitle, Skeleton } from "@/components/ui/primitives";
import { InstallCard } from "./InstallCard";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function HomeScreen() {
  const { data: me, isLoading } = useMe();
  if (isLoading && !me) return <HomeSkeleton />;

  const next = nextChapter(me);
  const world = getWorld(next.worldId)!;
  const prog = chapterProgressOf(me, next.id);
  const roundsDone = prog?.completedRounds.length ?? 0;
  const completed = me?.chapters.filter((c) => c.status === "completed").length ?? 0;
  const overall = Math.round((completed / PLAYABLE.length) * 100);
  const article = articlesOfChapter(next.id)[0];
  const recent = (me?.achievements ?? []).filter((a) => a.earnedAt).sort((a, b) => (b.earnedAt! > a.earnedAt! ? 1 : -1)).slice(0, 4);

  return (
    <div className="pt-safe">
      <header className="flex items-center gap-3 py-4">
        <Avatar name={me?.user.displayName ?? "?"} />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">{greeting()}</p>
          <p className="truncate font-bold">{me?.user.displayName ?? "Architect"}</p>
        </div>
        <Link href="/profile" className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-bold" aria-label={`${me?.user.coins ?? 0} coins`}>
          <Icon name="coin" size={18} className="text-gold" /> {me?.user.coins ?? 0}
        </Link>
      </header>

      {/* Level + XP */}
      <section className="card flex items-center gap-4 p-4">
        <div className="grid h-14 w-14 place-items-center rounded-2xl gradient-primary text-xl font-black text-white glow">{me?.level.level ?? 1}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between">
            <p className="font-bold">Level {me?.level.level ?? 1}</p>
            <p className="text-xs text-muted">
              <span className="font-bold text-ink">{me?.user.xp ?? 0}</span> XP total
            </p>
          </div>
          <ProgressBar value={me?.level.pct ?? 0} className="mt-2" label="Level progress" />
          <p className="mt-1 text-xs text-faint">
            {me ? me.level.needed - me.level.current : 100} XP to level {(me?.level.level ?? 1) + 1} · {me?.league ?? "Bronze"} league
          </p>
        </div>
      </section>

      {/* Streak + overall */}
      <section className="mt-3 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-muted">
            <Icon name="flame" size={18} className="text-warning" /> Streak
          </div>
          <p className="mt-1 text-3xl font-black">
            {me?.user.streak ?? 0}
            <span className="ml-1 text-sm font-semibold text-muted">day{me?.user.streak === 1 ? "" : "s"}</span>
          </p>
          <WeekDots streak={me?.user.streak ?? 0} activeToday={!!me?.user.activeToday} />
        </div>
        <div className="card flex items-center gap-3 p-4">
          <Ring value={overall} size={60}>
            {overall}%
          </Ring>
          <div>
            <p className="text-sm font-semibold text-muted">Journey</p>
            <p className="text-lg font-black">
              {completed}/{PLAYABLE.length}
            </p>
            <p className="text-xs text-faint">chapters</p>
          </div>
        </div>
      </section>

      {/* Continue learning */}
      <SectionTitle>Continue learning</SectionTitle>
      <motion.section initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="relative overflow-hidden rounded-3xl gradient-primary p-5 text-white shadow-xl shadow-primary/30">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
          World {world.sequence} · {world.title}
        </p>
        <h3 className="mt-1 text-2xl font-black leading-tight">{next.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-white/85">{next.summary}</p>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white" style={{ width: `${(roundsDone / ROUNDS.length) * 100}%` }} />
          </div>
          <span className="text-xs font-semibold">
            {roundsDone}/{ROUNDS.length} rounds
          </span>
        </div>
        <div className="mt-4 flex gap-2">
          <Link href={`/play/battle/${next.id}`} className="tap flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 font-bold text-[#2b2f7a] active:scale-[0.98]">
            <Icon name="bolt" size={18} /> {prog ? "Continue" : "Start"} battle
          </Link>
          <Link href={`/chapters/${next.id}`} className="tap grid place-items-center rounded-2xl bg-white/15 px-4" aria-label="Chapter overview">
            <Icon name="chevron" />
          </Link>
        </div>
      </motion.section>

      {/* Daily + revision */}
      <section className="mt-3 grid grid-cols-2 gap-3">
        <Link href="/play/daily" className="card block p-4 active:scale-[0.99]">
          <div className="flex items-center justify-between">
            <span className="text-2xl">📅</span>
            {me?.daily.completed ? <Pill tone="success">Done</Pill> : <Pill tone="gold">+30 XP</Pill>}
          </div>
          <p className="mt-2 font-bold">Daily Challenge</p>
          <p className="text-xs text-muted">{me?.daily.completed ? `${me.daily.correct}/5 correct today` : "5 mixed cards, 2 minutes"}</p>
        </Link>
        <Link href="/revision" className="card block p-4 active:scale-[0.99]">
          <div className="flex items-center justify-between">
            <span className="text-2xl">🩹</span>
            {(me?.revision.due ?? 0) > 0 ? <Pill tone="danger">{me!.revision.due} due</Pill> : <Pill>Clear</Pill>}
          </div>
          <p className="mt-2 font-bold">Wrong Stack</p>
          <p className="text-xs text-muted">{(me?.revision.wrong ?? 0) + (me?.revision.learning ?? 0)} cards to master</p>
        </Link>
      </section>

      {/* Recommended */}
      {article && (
        <>
          <SectionTitle action={<Link href="/learn" className="text-sm font-semibold text-primary">Library</Link>}>Recommended read</SectionTitle>
          <Link href={`/learn/${article.id}`} className="card flex items-center gap-4 p-4 active:scale-[0.99]">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
              <Icon name="book" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-bold">{article.title}</p>
              <p className="mt-0.5 text-xs text-muted">{article.readMinutes} min read · prepares you for {next.title}</p>
            </div>
            <Icon name="chevron" className="text-faint" />
          </Link>
        </>
      )}

      {/* Achievements */}
      <SectionTitle action={<Link href="/profile" className="text-sm font-semibold text-primary">See all</Link>}>Recent achievements</SectionTitle>
      {recent.length ? (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
          {recent.map((a) => (
            <div key={a.id} className="card w-36 shrink-0 p-3 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-gold/40 to-primary-2/40 text-2xl">{a.icon}</div>
              <p className="mt-2 text-xs font-bold">{a.title}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="card p-4 text-sm text-muted">Answer your first card correctly to earn “First Request Served”.</p>
      )}

      <InstallCard />
      <p className="mt-8 text-center text-xs font-semibold tracking-[0.3em] text-faint">THINK · DESIGN · SCALE · CONQUER</p>
    </div>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <div className="grid shrink-0 place-items-center rounded-full gradient-primary font-black text-white" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </div>
  );
}

function WeekDots({ streak, activeToday }: { streak: number; activeToday: boolean }) {
  // Last 7 days ending today; fill the days covered by the current streak.
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  const endOffset = activeToday ? 0 : 1;
  return (
    <div className="mt-2 flex justify-between">
      {days.map((d, i) => {
        const back = 6 - i;
        const filled = streak > 0 && back >= endOffset && back < endOffset + streak;
        return (
          <div key={i} className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-faint">{"SMTWTFS"[d.getDay()]}</span>
            <span className={`grid h-4 w-4 place-items-center rounded-full ${filled ? "gradient-primary" : "bg-surface-3"}`}>{filled && <Icon name="check" size={10} className="text-white" />}</span>
          </div>
        );
      })}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="pt-safe space-y-3 py-4">
      <Skeleton className="h-12" />
      <Skeleton className="h-24" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-52" />
    </div>
  );
}

