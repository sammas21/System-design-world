"use client";
import Link from "next/link";
import { useState } from "react";
import { GAME_MODES, type GameMode } from "@/content/game-modes";
import { nextChapter } from "@/client/progress";
import { useMe } from "@/client/queries";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink, cx, PageHeader, Pill, Sheet } from "@/components/ui/primitives";

const DIFF_TONE = { Easy: "success", Medium: "primary", Hard: "gold", Expert: "danger" } as const;

export function PlayScreen() {
  const { data: me } = useMe();
  const next = nextChapter(me);
  const [info, setInfo] = useState<GameMode | null>(null);
  const hrefFor = (m: GameMode) => (m.id === "card-battle" ? `/play/battle/${next.id}` : m.href);

  return (
    <div>
      <PageHeader title="Play" subtitle="Pick a game. Every mode trains the same concepts." />

      <Link href="/play/daily" className="relative block overflow-hidden rounded-3xl p-5 text-white shadow-xl" style={{ backgroundImage: "linear-gradient(135deg,#f59e0b,#db2777 60%,#7c3aed)" }}>
        <div className="absolute -right-6 -top-6 text-8xl opacity-25">📅</div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Daily Challenge</p>
        <p className="mt-1 text-2xl font-black">{me?.daily.completed ? "Completed today ✓" : "5 cards · +30 XP"}</p>
        <p className="mt-1 text-sm text-white/85">{me?.daily.completed ? "Come back tomorrow for a new deck." : "Same deck for every player today."}</p>
      </Link>

      <div className="mt-5 grid gap-3">
        {GAME_MODES.map((m) => {
          const live = m.phase <= 2;
          const href = hrefFor(m);
          const body = (
            <>
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-surface-2 text-3xl">{m.icon}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold">{m.title}</p>
                  {!live && <Pill>Soon</Pill>}
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted">{m.description}</p>
                <div className="mt-2 flex gap-2">
                  <Pill tone={DIFF_TONE[m.difficulty]}>{m.difficulty}</Pill>
                  {m.id === "card-battle" && <Pill tone="primary">Next: {next.title}</Pill>}
                  {m.id === "revision" && (me?.revision.due ?? 0) > 0 && <Pill tone="danger">{me!.revision.due} due</Pill>}
                </div>
              </div>
              <Icon name={live ? "chevron" : "lock"} className="text-faint" />
            </>
          );
          return live && href ? (
            <Link key={m.id} href={href} className="card flex items-center gap-3 p-4 active:scale-[0.99]">{body}</Link>
          ) : (
            <button key={m.id} onClick={() => setInfo(m)} className={cx("card flex items-center gap-3 p-4 text-left", "opacity-80")}>{body}</button>
          );
        })}
      </div>

      <Sheet open={!!info} onClose={() => setInfo(null)} title={info?.title}>
        {info && (
          <div className="space-y-3 text-sm">
            <p className="text-5xl">{info.icon}</p>
            <p className="text-muted">{info.description}</p>
            <p className="rounded-xl bg-surface-2 p-3 text-muted">
              Ships in <strong className="text-ink">Phase {info.phase}</strong> of the roadmap. It will reuse the same topics you’re mastering in Card Battle, so your progress counts toward it.
            </p>
            <ButtonLink href={`/play/battle/${next.id}`} full icon="bolt">Play Card Battle meanwhile</ButtonLink>
          </div>
        )}
      </Sheet>
    </div>
  );
}
