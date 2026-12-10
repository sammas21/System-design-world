"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { chaptersOfWorld, WORLDS, type Chapter } from "@/content";
import { chapterProgressOf, nextChapter, stateOf } from "@/client/progress";
import { useMe, type Me } from "@/client/queries";
import { Icon } from "@/components/ui/Icon";
import { cx, PageHeader, Stars } from "@/components/ui/primitives";
import { ACCENTS } from "./accent";

const XS = [50, 76, 58, 26, 44, 72]; // zig-zag x positions (%)
const STEP = 112; // px between nodes

export function WorldMap() {
  const { data: me } = useMe();
  const current = nextChapter(me);
  const currentRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [me?.chapters.length]);

  return (
    <div>
      <PageHeader title="Worlds" subtitle="Your system design journey" />
      <Legend />
      {WORLDS.map((w) => {
        const chapters = chaptersOfWorld(w.id);
        const a = ACCENTS[w.accent];
        const done = chapters.filter((c) => stateOf(c, me) === "completed").length;
        return (
          <section key={w.id} className="mb-6" aria-labelledby={`world-${w.id}`}>
            <div className="relative overflow-hidden rounded-3xl p-5 text-white shadow-xl" style={{ backgroundImage: `linear-gradient(135deg, ${a.from}, ${a.to})` }}>
              <Starfield />
              <p className="relative text-xs font-bold uppercase tracking-[0.2em] text-white/70">World {w.sequence}</p>
              <h2 id={`world-${w.id}`} className="relative mt-1 text-2xl font-black">{w.title}</h2>
              <p className="relative text-sm font-semibold text-white/85">{w.subtitle}</p>
              <p className="relative mt-2 text-xs leading-relaxed text-white/75">{w.description}</p>
              <p className="relative mt-3 text-xs font-bold">{done}/{chapters.length} chapters complete</p>
            </div>
            <div className="relative mx-auto max-w-sm" style={{ height: chapters.length * STEP + 24 }}>
              <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox={`0 0 100 ${chapters.length * STEP + 24}`} aria-hidden="true">
                <path d={pathFor(chapters.length)} fill="none" stroke={a.text} strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              </svg>
              {chapters.map((c, i) => (
                <Node key={c.id} chapter={c} index={i} me={me} accent={a} isCurrent={c.id === current.id} innerRef={c.id === current.id ? currentRef : undefined} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function pathFor(n: number) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const x = XS[i % XS.length];
    const y = i * STEP + 52;
    if (i === 0) d += `M ${x} ${y}`;
    else {
      const px = XS[(i - 1) % XS.length];
      const py = (i - 1) * STEP + 52;
      d += ` C ${px} ${py + STEP / 2}, ${x} ${y - STEP / 2}, ${x} ${y}`;
    }
  }
  return d;
}

function Node({ chapter, index, me, accent, isCurrent, innerRef }: { chapter: Chapter; index: number; me?: Me; accent: { from: string; to: string; text: string }; isCurrent: boolean; innerRef?: React.Ref<HTMLAnchorElement> }) {
  const state = stateOf(chapter, me);
  const stars = chapterProgressOf(me, chapter.id)?.stars ?? 0;
  const x = XS[index % XS.length];
  const locked = state === "locked" || state === "coming-soon";
  return (
    <motion.div className="absolute flex w-40 -translate-x-1/2 flex-col items-center text-center" style={{ left: `${x}%`, top: index * STEP + 16 }} initial={{ scale: 0.8, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }}>
      <Link
        ref={innerRef}
        href={`/chapters/${chapter.id}`}
        aria-label={`${chapter.title}, ${state.replace("-", " ")}`}
        className={cx(
          "relative grid h-[72px] w-[72px] place-items-center rounded-full border-4 text-2xl font-black transition active:scale-95",
          state === "completed" && "border-gold text-white",
          state === "unlocked" && "border-white/70 text-white",
          locked && "border-line bg-surface-2 text-faint",
          isCurrent && "pulse-ring",
        )}
        style={!locked ? { backgroundImage: `radial-gradient(circle at 35% 30%, ${accent.text}, ${accent.from} 55%, ${accent.to})`, boxShadow: `0 0 28px ${accent.from}88` } : undefined}
      >
        {state === "completed" ? <Icon name="check" size={30} /> : locked ? <Icon name="lock" size={24} /> : chapter.sequence}
        {isCurrent && <span className="absolute -top-3 rounded-full bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#2b2f7a] shadow">Next</span>}
      </Link>
      <div className="mt-1.5">
        {state === "completed" && <Stars count={stars} size={13} />}
        <p className={cx("line-clamp-2 text-xs font-bold leading-tight", locked && "text-faint")}>{chapter.title}</p>
        {state === "coming-soon" && <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Coming soon</p>}
      </div>
    </motion.div>
  );
}

function Legend() {
  return (
    <div className="mb-4 flex flex-wrap gap-3 text-[11px] font-semibold text-muted">
      <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full border-2 border-gold gradient-primary" /> Completed</span>
      <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full gradient-primary" /> Unlocked</span>
      <span className="flex items-center gap-1"><Icon name="lock" size={12} /> Locked</span>
    </div>
  );
}

function Starfield() {
  return (
    <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="absolute h-1 w-1 rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animation: `twinkle ${2 + (i % 3)}s ${i * 0.3}s infinite` }} />
      ))}
    </div>
  );
}
